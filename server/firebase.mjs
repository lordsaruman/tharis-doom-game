import {readFileSync} from 'node:fs'
import {betaDatabase,betaEnvironment,matchesOwner,productionIdentity} from './beta.mjs'
import {FieldValue} from 'firebase-admin/firestore'
import {service} from './progression.mjs'

const roles=new Set(['player','collaborator','admin'])
const denied=()=>Object.assign(new Error('Denied'),{status:403})
const publicKeys=['uid','xp','ranking','matches','wins','faction','season','achievements','missions','cosmetics','history']

// The identity database is read-only here. All audit writes use the isolated database.
export function profileApi({auth,identityDb,db,ownerUid,isOwner}){
 const verified={
  async verifyIdToken(token){
   let user
   try{ user=await auth.verifyIdToken(token,true) }
   catch{ throw denied() }
   if(!/^[A-Za-z0-9_-]{1,128}$/.test(user?.uid??'')||user.email_verified!==true||
      !user.firebase?.sign_in_provider||user.firebase.sign_in_provider==='anonymous')throw denied()
   const p=auth.profile?await auth.profile(user.uid,token):(await identityDb.doc('identityProfiles/'+user.uid).get()).data()
   if(!p||p.legacyId!==user.uid||!roles.has(p.role))throw denied()
   return user
  }
 }
 const engine=service({auth:verified,db,ownerUid,isOwner,clock:()=>FieldValue.serverTimestamp()})
 return async (token,action)=>{
  if(action==='creator'){
   const sources=await engine.creator(token)
   return {sources,xpEnabled:false}
  }
  if(action!=='profile')throw denied()
  const {data,creatorAvailable}=await engine.read(token,true)
  return {creatorAvailable,xpEnabled:false,
   progress:data?Object.fromEntries(publicKeys.filter(k=>Object.hasOwn(data,k)).map(k=>[k,data[k]])):null}
 }
}

let handler
export const preview=betaEnvironment
export function runtime(){
 if(!preview(process.env))return null
 if(!handler){
  const config=JSON.parse(readFileSync('public/identity.json','utf8'))
  handler=profileApi({auth:productionIdentity(config),db:betaDatabase(),
   isOwner:uid=>matchesOwner(uid,process.env.PROFILE_OWNER_SHA256)})
 }
 return handler
}
