import { getVercelOidcToken } from '@vercel/oidc'
import { CompactEncrypt, importSPKI } from 'jose'
import { timingSafeEqual, createHash } from 'node:crypto'

// Authentication only. No data-plane credentials or dispatch authority.
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const e=process.env
  if(req.method!=='POST'||req.url!=='/api/internal/runtime21-cleanup'||req.headers.host!==e.VERCEL_URL||
    e.VERCEL_ENV!=='preview'||e.VERCEL_TARGET_ENV!=='preview'||!e.VERCEL_DEPLOYMENT_ID||
    Object.keys(e).some(k=>k!=='ALS_WORKER_TRIGGER'&&/^(ALS_(WORKER|PRODUCER|RUNTIME)_|CF_REALTIME_|SUPABASE_|DATABASE_URL|POSTGRES_URL)/.test(k)))
    return res.status(403).end()
  const expected=Buffer.from(e.IDENTITY_TRIGGER_HASH||'', 'hex')
  const auth=req.headers.authorization||''
  if(!/^Bearer [A-Za-z0-9_-]{43}$/.test(auth)||expected.length!==32||
     !timingSafeEqual(createHash('sha256').update(auth.slice(7)).digest(),expected))
    return res.status(401).end()
  const nonce=req.headers['x-als-challenge']
  if(typeof nonce!=='string'||!/^[0-9a-f]{64}$/.test(nonce)) return res.status(400).end()
  try {
    const pub=await importSPKI(Buffer.from(e.IDENTITY_VERIFIER_SPKI,'base64').toString(),'RSA-OAEP-256')
    const jwt=await getVercelOidcToken({audience:'urn:als:preview-worker:'+nonce,skipCache:true,signal:AbortSignal.timeout(7000)})
    const sealed=await new CompactEncrypt(new TextEncoder().encode(jwt))
      .setProtectedHeader({alg:'RSA-OAEP-256',enc:'A256GCM'}).encrypt(pub)
    return res.status(200).json({sealed})
  } catch { return res.status(503).end() }
}
