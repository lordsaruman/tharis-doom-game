import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {activatePlayer,playerStore,activationRoute} from './local-players.mjs'

const uid='fixture'
const claims={uid,email_verified:true,firebase:{sign_in_provider:'password'},role:'admin'}
const identity={verifyAccount:async()=>({claims,createdAt:Date.now()})}
const missing=async(url,init)=>({ok:true,json:async()=>[{missing:JSON.parse(init.body).documents[0]}]})
test('persistent player only, simultaneous and repeat activation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tharis-fixture-'))
 const store=playerStore(dir)
 const activate=()=>activatePlayer('fixture',identity,store,missing)
 const expected={legacyId:uid,role:'player'}
 assert.deepEqual(await Promise.all([activate(),activate()]),[expected,expected])
 store.close()
 const next=playerStore(dir)
 assert.deepEqual(next.activate(uid),expected)
 next.close()
})
test('unverified, anonymous, old, existing or unreadable cannot provision',async()=>{
 const store={activate:()=>assert.fail()}
 for(const patch of [{claims:{...claims,email_verified:false}},{claims:{...claims,firebase:{sign_in_provider:'anonymous'}}},{createdAt:1}]){
  const auth={verifyAccount:async()=>({...await identity.verifyAccount(),...patch})}
  assert.equal(await activatePlayer('fixture',auth,store,missing),null)
 }
 for(const row of [{found:{fields:{role:'admin'}}},{missing:'other'}]){
  assert.equal(await activatePlayer('fixture',identity,store,async()=>({ok:true,json:async()=>[row]})),null)
 }
 await assert.rejects(activatePlayer('fixture',identity,store,async()=>({ok:false})),/^Error$/)
})
test('client cannot supply role or uid',async()=>{
 const res={setHeader(){},end(){}}
 await activationRoute(identity,{},'local')({method:'POST',headers:{origin:'local',authorization:'Bearer fixture','content-length':'16'}},res)
 assert.equal(res.statusCode,403)
})
