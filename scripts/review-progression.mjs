import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {service,experimental,sources} from '../server/progression.mjs'

// Never pass the live Beta adapter to the simulation.
function memory(){
 const data=new Map()
 let queue=Promise.resolve()
 const doc=key=>({key,get:async()=>({data:()=>structuredClone(data.get(key))})})
 return {doc,runTransaction(fn){
  const job=queue.then(async()=>{
   const writes=new Map()
   const result=await fn({
    get:async({key})=>({exists:data.has(key),data:()=>structuredClone(data.get(key))}),
    create({key},value){assert(!data.has(key)&&!writes.has(key));writes.set(key,value)},
    set({key},value){writes.set(key,value)}
   })
   for(const [key,value] of writes)data.set(key,structuredClone(value))
   return result
  })
  queue=job.catch(()=>{})
  return job
 }}
}

const prefix='sim-'+randomUUID()
const a=prefix+'-a',b=prefix+'-b'
const auth={async verifyIdToken(uid,check){
 assert.ok(check&&[a,b].includes(uid))
 return {uid,email_verified:true,firebase:{sign_in_provider:'password'}}
}}
const assertOff=()=>assert.ok(Object.values(sources).length===12&&Object.values(sources).every(s=>!s.enabled))
async function simulate(db){
 const deps={auth,db,clock:()=>1}
 const off=service(deps)
 assertOff()
 for(const id of Object.keys(sources))await assert.rejects(off.process(a,id,'off'))
 assert.equal(await off.read(a),null)
 const event={uid:a,mode:'live',domain:'player',kind:'gameplay',final:true,eligible:true,faction:'red',season:'s1'}
 const changes={purchase:{kind:'purchase'},staff:{domain:'staff'},sandbox:{mode:'sandbox'},test:{mode:'test'},unfinished:{final:false},invalid:{eligible:false},other:{uid:b}}
 const rule={enabled:true,version:1,xp:100,faction:5,season:4,ranking:3,achievementPoints:2,
  resolve:async(_,id)=>({...event,...changes[id]})}
 const definitions=['missions','achievements','levels'].map((type,i)=>({
  type,source:'pvp',enabled:true,id:'goal',goal:[2,3,3][i],cosmetic:['banner','badge','frame'][i]
 }))
 const engine=service({...deps,registry:{pvp:rule},definitions})
 const send=id=>engine.process(a,'pvp',id)
 const read=async path=>(await db.doc('player_progression/'+a+'/'+path).get()).data()
 for(const id of Object.keys(changes)){
  await assert.rejects(send(id))
  assert.equal(await read('xp_events/pvp.'+id),undefined)
 }
 await assert.rejects(engine.process(b,'pvp','one'))
 assert.equal(await engine.read(b),null)
 assert.equal(await engine.read(a),null)
 const broken=service({...deps,registry:{pvp:rule},definitions:[{...definitions[0],goal:1,cosmetic:'invalid/path'}]})
 await assert.rejects(broken.process(a,'pvp','rollback'))
 assert.equal(await read('xp_events/pvp.rollback'),undefined)
 assert.equal(await engine.read(a),null)
 console.log('PROFILE-003 PASS 12 disabled, eligibility, isolation, rollback')
 for(const [xp,level,progress] of [[0,1,0],[99,1,99],[100,2,0],[249,2,149],[250,3,0],[450,4,0]])
  assert.deepEqual(experimental(xp),{level,progress,target:100+50*(level-1)})
 const race=await Promise.all([send('one'),send('one'),send('one')])
 assert.equal(race.filter(Boolean).length,1)
 const first=await engine.read(a)
 assert.equal(first.xp,100)
 assert.equal(first.missions.goal,1)
 assert.equal(first.achievements.goal,1)
 assert.equal(first.cosmetics,undefined)
 assert.equal(await send('two'),true)
 const second=await engine.read(a)
 assert.deepEqual(second.cosmetics,['banner'])
 assert.equal(second.achievements.goal,2)
 assert.equal(await send('three'),true)
 const third=await engine.read(a)
 assert.equal(third.achievements.goal,3)
 assert.equal(third.levels.goal,3)
 assert.deepEqual(third.cosmetics,['banner','badge','frame'])
 assert.equal(await send('three'),false)
 assert.equal(await send('four'),true)
 const p=await engine.read(a)
 assert.deepEqual([p.xp,p.faction.red,p.season.s1,p.ranking,p.achievementPoints],[400,20,16,12,8])
 assert.deepEqual(p.cosmetics,third.cosmetics)
 assert.equal(p.missions.goal,2)
 assert.equal(p.achievements.goal,3)
 for(const d of definitions){
  const claim=await read('reward_claims/'+d.type+'.goal')
  assert.deepEqual(claim,{id:d.type==='missions'?'two':'three',source:'pvp',cosmetic:d.cosmetic})
 }
 for(const id of ['one','two','three','four']){
  const log=await read('xp_events/pvp.'+id)
  assert.equal(log.uid,a)
  assert.equal(log.xp,100)
 }
 assert.equal(await engine.process(b,'pvp','other'),true)
 assert.equal((await engine.read(b)).xp,100)
 assert.deepEqual(await engine.read(a),p)
 assertOff()
 console.log('PROFILE-003 PASS curve, concurrent replay, 4 events, axes, mission, achievement, level, 3 unique cosmetics, two accounts')
}

if(process.argv.includes('--emulator')){
 assert.match(process.env.FIRESTORE_EMULATOR_HOST??'',/^127\.0\.0\.1:\d+$/)
 assert.ok(!process.env.VERCEL)
 const {initializeApp,deleteApp}=await import('firebase-admin/app')
 const {getFirestore}=await import('firebase-admin/firestore')
 const app=initializeApp({projectId:'demo-profile'})
 const db=getFirestore(app)
 try{await simulate(db)}finally{await db.terminate();await deleteApp(app)}
}else{
 await simulate(memory())
 if(process.env.VERCEL){
  const {betaEnvironment,betaDatabase}=await import('../server/beta.mjs')
  assert.ok(betaEnvironment(process.env))
  const beta=betaDatabase()
  for(const uid of [a,b])assert.equal((await beta.doc('player_progression/'+uid).get()).data(),undefined)
  const audit=beta.collection('admin_audit_log').doc()
  const commit=process.env.VERCEL_GIT_COMMIT_SHA
  await audit.create({action:'simulation.progression.pass',commit})
  const saved=(await audit.get()).data()
  assert.equal(saved.action,'simulation.progression.pass')
  assert.equal(saved.commit,commit)
  console.log('PROFILE-003 PASS Beta audit verified, both simulated profiles absent, real XP disabled')
 }
}
