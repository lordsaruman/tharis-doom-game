import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initializeApp,deleteApp} from 'firebase-admin/app'
import {getFirestore} from 'firebase-admin/firestore'
import {profileApi,preview} from './firebase.mjs'
import {service} from './progression.mjs'
import endpoint from '../api/profile.mjs'

test('Preview exige configuração explícita e recusa produção',async()=>{
 const env={PROFILE_N3:'1',PROFILE_IDENTITY_PROJECT:'tharis-doom-identity',VERCEL_GIT_COMMIT_REF:'codex/profile-003',PROFILE_OWNER_SHA256:'a'.repeat(64),VERCEL_ENV:'preview'}
 assert.equal(preview(env),true)
 assert.equal(preview({...env,VERCEL_GIT_COMMIT_REF:'main'}),false)
 assert.equal(preview({...env,VERCEL_ENV:'production'}),false)
 assert.equal(preview({...env,PROFILE_N3:'0'}),false)
 const res={setHeader(){},status(code){this.code=code;return this},end(){return this.code}}
 const req={method:'POST',headers:{authorization:'Bearer fixture'},body:{action:'profile'}}
 assert.equal(await endpoint({...req,headers:{}},res),401)
 assert.equal(await endpoint({...req,method:'GET'},res),405)
 for(const body of [{action:'process'},{action:'creator',uid:'owner'},{action:'profile',xp:100}]){
  assert.equal(await endpoint({...req,body},res),400)
 }
})

test('Firestore local: titular, staff, dono, auditoria e projeções',{
 skip:!process.env.FIRESTORE_EMULATOR_HOST
},async t=>{
 assert.match(process.env.FIRESTORE_EMULATOR_HOST,/^127\.0\.0\.1:\d+$/)
 const app=initializeApp({projectId:'demo-profile'},'profile-test')
 const identityDb=getFirestore(app),db=getFirestore(app,'profile-preview')
 t.after(async()=>{await Promise.all([db.terminate(),identityDb.terminate()]);await deleteApp(app)})
 const auth={async verifyIdToken(uid,revocation){
  assert.equal(revocation,true)
  if(uid==='revoked')throw Error()
  return {uid,email_verified:uid!=='unverified',firebase:{sign_in_provider:'password'}}
 }}
 const api=profileApi({auth,identityDb,db,ownerUid:'owner'})
 for(const uid of ['player','admin','collaborator','owner','wrong']){
  const role=uid==='owner'||uid==='wrong'?'admin':uid
  await identityDb.doc('identityProfiles/'+uid).set({role,legacyId:uid==='wrong'?'player':uid,xp:9999})
 }
 for(const uid of ['wrong','unverified','revoked','missing'])await assert.rejects(api(uid,'profile'),{status:403})
 await db.doc('player_progression/player').set({uid:'player',xp:0,privateStaff:'ignored'})
 assert.deepEqual((await api('player','profile')).progress,{uid:'player',xp:0})
 for(const uid of ['player','collaborator','admin']){
  assert.equal((await api(uid,'profile')).creatorAvailable,false)
  await assert.rejects(api(uid,'creator'),{status:403})
 }
 assert.deepEqual(await api('owner','profile'),{creatorAvailable:true,progress:null,xpEnabled:false})
 const panel=await api('owner','creator')
 assert.equal(panel.sources.length,12)
 assert.ok(panel.sources.every(s=>s.enabled===false))
 const audit=(await db.collection('admin_audit_log').get()).docs.map(d=>d.data())
 assert.equal(audit.length,4)
 assert.deepEqual(audit.filter(a=>a.allowed).map(a=>a.uid),['owner'])
 assert.ok(audit.every(a=>a.at))
 assert.equal((await identityDb.collection('admin_audit_log').get()).size,0)
 assert.equal((await db.collection('player_progression').get()).size,1)
 // Emulator-only adapter. No experience, rewards or public event endpoint.
 const fixture=service({auth,db,clock:()=>1,registry:{tutorial:{
  enabled:true,version:1,xp:0,resolve:async()=>({domain:'player',kind:'gameplay',uid:'player',eligible:true,mode:'live',final:true})
 }}})
 const submit=()=>fixture.process('player','tutorial','fixture')
 const results=await Promise.all([submit(),submit()])
 assert.equal(results.filter(Boolean).length,1)
 assert.equal((await db.collection('player_progression/player/xp_events').get()).size,1)
 assert.equal((await api('player','profile')).progress.xp,0)
 const client=await fetch('http://'+process.env.FIRESTORE_EMULATOR_HOST+'/v1/projects/demo-profile/databases/(default)/documents/identityProfiles/player')
 assert.equal(client.status,403)
 await db.doc('player_progression/admin').set({uid:'player',xp:500})
 await assert.rejects(api('admin','profile'))
})
import {matchesOwner,sessionIdentity,betaDatabase} from './beta.mjs'
import {createHash} from 'node:crypto'
test('UID confirmado e vínculo próprio sem credencial administrativa de identidade',async()=>{
 const hash=createHash('sha256').update('profile-v1:owner').digest('hex')
 assert.ok(matchesOwner('owner',hash))
 assert.equal(matchesOwner('admin',hash),false)
 const account={localId:'owner',emailVerified:true,validSince:'5'}
 const auth=sessionIdentity({verifyIdToken:async()=>({uid:'owner',email_verified:true,auth_time:6})},'fixture',async(url,options)=>{
  if(url.includes('accounts:lookup'))return Response.json({users:[account]})
  assert.match(url,/identityProfiles\/owner\?mask/)
  assert.equal(options.headers.Authorization,'Bearer test')
  return Response.json({fields:{legacyId:{stringValue:'owner'},role:{stringValue:'player'}}})
 })
 assert.equal((await auth.verifyIdToken('test')).uid,'owner')
 assert.equal((await auth.profile('owner','test')).role,'player')
 account.validSince='7'
 await assert.rejects(auth.verifyIdToken('test'))
 account.validSince='1'
 account.disabled=true
 await assert.rejects(auth.verifyIdToken('test'))
})
