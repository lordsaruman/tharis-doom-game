import {betaEnvironment,betaDatabase,productionIdentity} from '../server/beta.mjs'
import {readFileSync} from 'node:fs'
if(process.env.VERCEL_ENV==='preview'&&process.env.PROFILE_N3==='1'&&['codex/profile-003','beta/consolidado'].includes(process.env.VERCEL_GIT_COMMIT_REF)){
 if(!betaEnvironment(process.env))throw Error('PROFILE-003 incomplete Preview configuration')
 const config=JSON.parse(readFileSync('public/identity.json','utf8'))
 if(!config.playerProgressionV1)throw Error('PROFILE-003 inactive')
 productionIdentity(config)
 const db=betaDatabase()
 try{
  if(process.env.VERCEL_GIT_COMMIT_REF==='beta/consolidado'){
   const row=await db.readLobby()
   if(!row.version){
    const {serialize}=await import('node:v8')
    const {deflateRawSync}=await import('node:zlib')
    const initial=deflateRawSync(serialize({players:new Map(),sequence:0})).toString('base64')
    await db.writeLobby(null,initial)
    if((await db.readLobby()).value!==initial)throw Error('Lobby verification failed')
   }
   console.log('Hosted lobby storage OK')
  }
  const ref=db.collection('admin_audit_log').doc()
  await ref.create({action:'preview.check',at:new Date(),commit:process.env.VERCEL_GIT_COMMIT_SHA})
  const read=await ref.get()
  if(read.data()?.action!=='preview.check')throw Error()
  console.log('PROFILE-003 isolated audit create/read OK')
 }catch(e){
  console.error('PROFILE-003 audit unavailable',e.code,String(e.message).split('\n')[0].slice(0,100).replace(/[A-Za-z0-9_-]{30,}/g,'...'))
  process.exitCode=1
 }
}
