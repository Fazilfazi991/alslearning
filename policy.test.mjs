import test from 'node:test'
import assert from 'node:assert/strict'
import {challenge} from './verify.mjs'
import handler from './api/identity.js'
const pin={team:'team_test',owner:'test',project:'test',projectId:'prj_test',deployment:'dpl_test',origin:'https://test.vercel.app',slot:'primary'}
test('reject invalid policy inputs',()=>{
 for(const [k,v] of Object.entries({...pin,origin:'https://test.vercel.app.bad'})){
   assert.throws(()=>challenge({...pin,[k]:k==='origin'?v:''},null))
 }
})
test('burn challenge on failure and deny replay',async()=>{
 const a=challenge(pin,null),b=challenge(pin,null)
 assert.notEqual(a.nonce,b.nonce)
 await assert.rejects(a.accept('malformed'))
 await assert.rejects(a.accept('malformed'),/Consumed/)
})
test('refuse non-preview or missing worker authorization',async()=>{
 Object.assign(process.env,{VERCEL_URL:'test.vercel.app',VERCEL_ENV:'preview',VERCEL_TARGET_ENV:'preview',VERCEL_DEPLOYMENT_ID:'dpl_test'})
 const req={headers:{host:'test.vercel.app'},method:'POST',url:'/api/internal/runtime21-cleanup'}
 const res={setHeader(){},status(status){return {end:()=>status}}}
 assert.equal(await handler(req,res),401)
 process.env.VERCEL_ENV='production'
 assert.equal(await handler(req,res),403)
})
