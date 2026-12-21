import { createRemoteJWKSet, jwtVerify, compactDecrypt } from 'jose'
import { randomBytes } from 'node:crypto'
export function challenge(policy,privateKey) {
  const {team,owner,project,projectId,deployment,origin,slot}=Object.freeze({...policy})
  if(!['primary','fallback'].includes(slot)||!/^team_[a-zA-Z0-9]+$/.test(team)||
    !/^prj_[a-zA-Z0-9]+$/.test(projectId)||!/^dpl_[a-zA-Z0-9]+$/.test(deployment)||
    !/^[a-z0-9-]+$/.test(owner)||!/^[a-z0-9-]+$/.test(project)||
    !/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)) throw Error('Invalid policy')
  const nonce=randomBytes(32).toString('hex'), start=Date.now()
  const issuer='https://oidc.vercel.com/'+owner
  const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks'),{timeoutDuration:6000})
  let consumed=false
  async function accept(sealed){
    if(consumed||Date.now()-start>45000) throw Error('Consumed or expired')
    consumed=true
    if(typeof sealed!=='string'||sealed.length>16384)throw Error('Invalid envelope')
    const {plaintext}=await compactDecrypt(sealed,privateKey,{keyManagementAlgorithms:['RSA-OAEP-256'],contentEncryptionAlgorithms:['A256GCM']})
    const audience='urn:als:preview-worker:'+nonce
    const {payload:p}=await jwtVerify(new TextDecoder().decode(plaintext),keys,{
      issuer,audience,algorithms:['RS256'],clockTolerance:5,maxTokenAge:'60s',requiredClaims:['exp','iat','sub'],
      subject:'owner:'+owner+':project:'+project+':environment:preview'
    })
    if(p.aud!==audience||p.owner_id!==team||p.project_id!==projectId||p.deployment_id!==deployment||
      p.environment!=='preview'||Date.now()-start>45000) throw Error('Untrusted worker')
    return Object.freeze({slot,origin,deployment,authenticated:true,dispatch:false})
  }
  return {nonce,accept}
}
