import {initializeApp,applicationDefault} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore,FieldValue} from 'firebase-admin/firestore'
import {service} from './progression.mjs'

const roles=new Set(['player','collaborator','admin'])
const denied=()=>Object.assign(new Error('Denied'),{status:403})
const publicKeys=['uid','xp','ranking','matches','wins','faction','season','achievements','missions','cosmetics','history']

// The identity database is read-only here. All audit writes use the isolated database.
export function profileApi({auth,identityDb,db,ownerUid}){
 const verified={
  async verifyIdToken(token){
   let user
   try{ user=await auth.verifyIdToken(token,true) }
   catch{ throw denied() }
   if(!/^[A-Za-z0-9_-]{1,128}$/.test(user?.uid??'')||user.email_verified!==true||
      !user.firebase?.sign_in_provider||user.firebase.sign_in_provider==='anonymous')throw denied()
   const p=(await identityDb.doc('identityProfiles/'+user.uid).get()).data()
   if(!p||p.legacyId!==user.uid||!roles.has(p.role))throw denied()
   return user
  }
 }
 const engine=service({auth:verified,db,ownerUid,clock:()=>FieldValue.serverTimestamp()})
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
export function preview(env){
 return env.VERCEL_ENV==='preview'&&env.PROFILE_N3==='1'&&
  /^[a-z][a-z0-9-]{4,29}$/.test(env.PROFILE_IDENTITY_PROJECT??'')&&
  !env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST
}
export function runtime(){
 if(!preview(process.env))return null
 if(!handler){
  const app=initializeApp({projectId:process.env.PROFILE_IDENTITY_PROJECT,credential:applicationDefault()},'profile-v1')
  handler=profileApi({auth:getAuth(app),identityDb:getFirestore(app),
   db:getFirestore(app,'profile-preview'),ownerUid:process.env.PROFILE_OWNER_UID})
 }
 return handler
}
