import test from 'node:test'
import assert from 'node:assert/strict'
import {service,experimental} from './progression.mjs'

function setup(){
 let tail=Promise.resolve()
 const data=new Map(),audit=[]
 const db={
  doc:key=>({key,get:async()=>({data:()=>data.get(key)})}),
  collection:()=>({add:r=>audit.push(r)}),
  runTransaction(fn){
   const run=tail.then(async()=>{
    const copy=structuredClone(data)
    const result=await fn({
     get:async({key})=>({exists:copy.has(key),data:()=>copy.get(key)}),
     create:({key},v)=>{assert(!copy.has(key));copy.set(key,v)},
     set:({key},v)=>copy.set(key,v)
    })
    copy.forEach((v,k)=>data.set(k,v))
    return result
   })
   tail=run.catch(()=>{})
   return run
  }
 }
 const deps={db,clock:()=>1,ownerUid:'owner',auth:{verifyIdToken:async uid=>({uid,email_verified:!!uid})}}
 const event={uid:'a',domain:'player',mode:'live',kind:'gameplay',final:true,eligible:true,faction:'f',season:'s'}
 const api=service({...deps,registry:{pvp:{version:1,enabled:true,xp:100,ranking:3,faction:5,season:4,resolve:async()=>event}},
 definitions:['missions','achievements','levels'].map(type=>({source:'pvp',type,id:'one',goal:2,enabled:true,cosmetic:'badge'}))})
 return {api,data,audit,event,off:service(deps)}
}
test('isolamento, escalada, auditoria e fontes bloqueadas',async()=>{
 const {api,audit,off}=setup()
 await assert.rejects(api.read(''))
 await assert.rejects(api.creator('admin'))
 await api.creator('owner')
 assert.deepEqual(audit.map(x=>x.allowed),[false,true])
 await assert.rejects(off.process('a','pvp','1'))
 await assert.rejects(api.process('b','pvp','1'))
 assert.equal(await api.read('b'),null)
})
test('replay, concorrência, recompensas únicas e eixos independentes',async()=>{
 const {api,data}=setup()
 const outcomes=await Promise.all(['1','1','2','3'].map(id=>api.process('a','pvp',id)))
 assert.equal(outcomes.filter(Boolean).length,3)
 const p=await api.read('a')
 assert.deepEqual([p.xp,p.ranking,p.faction.f,p.season.s,p.achievementPoints],[300,9,15,12,0])
 assert.deepEqual(p.cosmetics,['badge'])
 assert.equal([...data.keys()].filter(k=>k.includes('reward_claims')).length,3)
 assert.deepEqual(experimental(250),{level:3,progress:0,target:200})
})
test('sem XP administrativo, de teste ou de compra',async()=>{
 for(const patch of [{domain:'staff'},{mode:'sandbox'},{mode:'test'},{kind:'purchase'},{eligible:false},{final:false}]){
  const {api,data,event}=setup()
  Object.assign(event,patch)
  await assert.rejects(api.process('a','pvp','1'))
  assert.equal(data.size,0)
 }
})
