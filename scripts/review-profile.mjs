// Manual Vercel Preview validation only. Never imported by the browser or API.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {betaDatabase,betaEnvironment,matchesOwner} from '../server/beta.mjs'
import {profileApi} from '../server/firebase.mjs'
import {sources} from '../server/progression.mjs'

assert.ok(betaEnvironment(process.env))
const db=betaDatabase()
const run=randomUUID()
const isOwner=uid=>matchesOwner(uid,process.env.PROFILE_OWNER_SHA256)
assert.ok(Object.values(sources).every(s=>!s.enabled))
for(const role of ['player','collaborator','admin']){
 const uid='simulated-'+role+'-'+run
 assert.equal(isOwner(uid),false)
 const auth={
  async verifyIdToken(token,revoked){
   assert.equal(token,'simulation')
   assert.equal(revoked,true)
   return {uid,email_verified:true,firebase:{sign_in_provider:'password'}}
  },
  async profile(id){
   assert.equal(id,uid)
   return {legacyId:id,role}
  }
 }
 // Capture the audit reference without listing or reading any real user's logs.
 const refs=[]
 const store={
  doc(path){
   assert.equal(path,'player_progression/'+uid)
   return db.doc(path)
  },
  collection(name){
   assert.equal(name,'admin_audit_log')
   return {async add(entry){
    assert.equal(entry.uid,uid)
    assert.equal(entry.allowed,false)
    assert.equal(entry.action,'creator.read')
    const ref=db.collection(name).doc()
    await ref.create({...entry,commit:process.env.VERCEL_GIT_COMMIT_SHA})
    refs.push(ref)
   }}
  }
 }
 const api=profileApi({db:store,auth,isOwner})
 const result=await api('simulation','profile')
 assert.deepEqual(result,{creatorAvailable:false,xpEnabled:false,progress:null})
 await assert.rejects(api('simulation','creator'),{status:403})
 assert.equal(refs.length,1)
 const audit=(await refs[0].get()).data()
 assert.equal(audit.uid,uid)
 assert.equal(audit.allowed,false)
 assert.equal(audit.action,'creator.read')
 assert.equal(audit.commit,process.env.VERCEL_GIT_COMMIT_SHA)
 assert.equal((await api('simulation','profile')).progress,null)
 console.log('PROFILE-003 SIMULATION',role,'creatorAvailable=false status=403 audit=false XP=off')
}
