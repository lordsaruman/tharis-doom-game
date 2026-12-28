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

 // Publish only counters and cosmetics, never the simulated user IDs or auth.
 return [{},first,second,third,p].map(snapshot)
}
function snapshot(row){return {
  xp:row.xp??0,ranking:row.ranking??0,faction:{Vermelha:row.faction?.red??0},
  season:{'Temporada de teste':row.season?.s1??0},
  missions:{goal:row.missions?.goal??0},achievements:{goal:row.achievements?.goal??0},
  cosmetics:row.cosmetics??[],points:row.achievementPoints??0
 }
}

export async function matchFrames(){
 const frames={'':snapshot({})}
 for(let i=2;i<32;i++){
  const key=i.toString(2).slice(1)
  const registry={},definitions=[]
  for(const source of ['pvp','pve']){
   registry[source]={enabled:true,version:1,xp:100,faction:5,season:4,ranking:source==='pvp'?3:0,achievementPoints:2,
    resolve:async()=>({uid:a,mode:'live',domain:'player',kind:'gameplay',final:true,eligible:true,faction:'red',season:'s1'})}
   for(const [type,goal,cosmetic] of [['missions',2,'banner'],['achievements',3,'badge'],['levels',3,'frame']])
    definitions.push({type,source,enabled:true,id:'goal',goal,cosmetic})
  }
  const engine=service({auth,db:memory(),clock:()=>1,registry,definitions})
  for(const [n,bit] of [...key].entries()){
   const send=()=>engine.process(a,bit==='1'?'pvp':'pve','match-'+n)
   assert.equal(await send(),true)
   assert.equal(await send(),false)
  }
  const row=frames[key]=snapshot(await engine.read(a))
  assert.equal(row.ranking,(key.split('1').length-1)*3)
  assert.equal(row.xp,key.length*100)
  assert.deepEqual(row.cosmetics,['banner','badge','frame'].slice(0,[0,0,1,3,3][key.length]))
 }
 assertOff()
 console.log('PROFILE-003 PASS 30 PvP/PvE sequences and replays')
 return frames
}
export {simulate,memory,a,b}
