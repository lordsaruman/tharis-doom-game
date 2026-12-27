import assert from 'node:assert/strict'
import {simulate,memory,a,b} from './progression-fixture.mjs'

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
