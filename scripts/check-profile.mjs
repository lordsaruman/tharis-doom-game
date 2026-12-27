import {betaEnvironment,betaDatabase,productionIdentity} from '../server/beta.mjs'
import {readFileSync} from 'node:fs'
if(process.env.VERCEL_ENV==='preview'&&process.env.PROFILE_N3==='1'&&process.env.VERCEL_GIT_COMMIT_REF==='codex/profile-003'){
 if(!betaEnvironment(process.env))throw Error('PROFILE-003 incomplete Preview configuration')
 const config=JSON.parse(readFileSync('public/identity.json','utf8'))
 if(!config.playerProgressionV1)throw Error('PROFILE-003 inactive')
 productionIdentity(config)
 const db=betaDatabase()
 try{
  const ref=db.collection('admin_audit_log').doc()
  await ref.create({action:'preview.check',at:new Date(),commit:process.env.VERCEL_GIT_COMMIT_SHA})
  const read=await ref.get()
  if(read.data()?.action!=='preview.check')throw Error()
  console.log('PROFILE-003 isolated audit create/read OK')
 }catch(e){
  console.error('PROFILE-003 audit unavailable',e.code,String(e.message).split('\n')[0].slice(0,100).replace(/[A-Za-z0-9_-]{30,}/g,'...'))
  process.exitCode=1
 }finally{await db.terminate()}
}
