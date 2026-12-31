import {getVercelOidcToken} from '@vercel/oidc'
import {IdentityPoolClient} from 'google-auth-library'
import {initializeApp} from 'firebase-admin/app'
import {randomUUID} from 'node:crypto'
import {getAuth} from 'firebase-admin/auth'
import {createHash} from 'node:crypto'

const projectId='tharis-doom-profile-beta'
const issuerProject='tharis-doom-identity'
const audience='//iam.googleapis.com/projects/823907235570/locations/global/workloadIdentityPools/profile-beta/providers/vercel-beta'
export function betaEnvironment(env){
 return env.VERCEL_ENV==='preview'&&['codex/profile-003','beta/consolidado'].includes(env.VERCEL_GIT_COMMIT_REF)&&
  env.PROFILE_IDENTITY_PROJECT===issuerProject&&env.PROFILE_N3==='1'&&
  /^[a-f0-9]{64}$/.test(env.PROFILE_OWNER_SHA256??'')&&
  !env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST
}
export function matchesOwner(uid,hash){
 return createHash('sha256').update('profile-v1:'+uid).digest('hex')===hash
}
export function betaDatabase(){
 const client=new IdentityPoolClient({
  type:'external_account',audience,subject_token_type:'urn:ietf:params:oauth:token-type:jwt',
  token_url:'https://sts.googleapis.com/v1/token',
  subject_token_supplier:{getSubjectToken:async()=>process.env.VERCEL_OIDC_TOKEN||await getVercelOidcToken()}
 })
 client.scopes=['https://www.googleapis.com/auth/datastore']
 const base='https://firestore.googleapis.com/v1/projects/'+projectId+'/databases/(default)/documents/'
 async function request(method,path,body){
  const {token}=await client.getAccessToken()
  if(!token)throw Error('OIDC unavailable')
  const response=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   redirect:'error',body:body&&JSON.stringify(body)})
  if(response.status===404&&method==='GET')return
  if(!response.ok)throw Error(method+' Firestore '+response.status)
  return response.json()
 }
 function decode(value){
  if(value.mapValue)return unpack(value.mapValue.fields)
  if(value.arrayValue)return (value.arrayValue.values??[]).map(decode)
  if(value.integerValue!=null)return Number(value.integerValue)
  return value.stringValue??value.booleanValue??null
 }
 function unpack(fields={}){
  return Object.fromEntries(Object.entries(fields).map(([key,v])=>[key,decode(v)]))
 }
 function doc(path){
  if(!/^(player_progression|admin_audit_log)\/[a-zA-Z0-9_-]{1,128}$/.test(path))throw Error('Invalid path')
  return {
   async get(){
    const result=await request('GET',path)
    return {data:()=>result?unpack(result.fields):undefined}
   },
   async create(entry){
    if(!path.startsWith('admin_audit_log/'))throw Error('Write denied')
    const fields={at:{timestampValue:new Date().toISOString()}}
    for(const key of ['action','uid','commit'])if(typeof entry[key]==='string')fields[key]={stringValue:entry[key]}
    if(typeof entry.allowed==='boolean')fields.allowed={booleanValue:entry.allowed}
    await request('POST','admin_audit_log?documentId='+path.split('/')[1],{fields})
   }
  }
 }
 function collection(name){
  if(name!=='admin_audit_log')throw Error('Collection denied')
  const next=()=>doc(name+'/'+randomUUID())
  return {doc:next,add:entry=>next().create(entry)}
 }
 // A single conditional write serializes a small, private preview lobby.
 const lobby='duel_preview/v1'
 async function readLobby(){
  const row=await request('GET',lobby)
  return {version:row?.updateTime,value:row?.fields?.payload?.bytesValue}
 }
 async function writeLobby(version,value){
  const condition=version?'updateTime='+encodeURIComponent(version):'exists=false'
  await request('PATCH',lobby+'?currentDocument.'+condition,{fields:{payload:{bytesValue:value}}})
 }
 return {doc,collection,readLobby,writeLobby}
}

// The shared project receives only the signed-in user's own token. No IAM grant there.
export function sessionIdentity(admin,apiKey,request=fetch){
 async function verifyAccount(token){
   const claims=await admin.verifyIdToken(token)
   if(!claims.email_verified||!Number.isSafeInteger(claims.auth_time))throw Error()
   const result=await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})
   })
   if(!result.ok)throw Error()
   const user=(await result.json()).users?.[0]
   if(!user||user.localId!==claims.uid||user.disabled||user.emailVerified!==true||
     !Number.isSafeInteger(Number(user.validSince))||claims.auth_time<Number(user.validSince))throw Error()
   return {claims,createdAt:Number(user.createdAt)}
 }
 return {
  verifyAccount,
  async verifyIdToken(token){return (await verifyAccount(token)).claims},
  verifySession:token=>admin.verifyIdToken(token),
  async profile(uid,token){
   const url='https://firestore.googleapis.com/v1/projects/'+issuerProject+'/databases/(default)/documents/identityProfiles/'+encodeURIComponent(uid)
   const result=await request(url+'?mask.fieldPaths=legacyId&mask.fieldPaths=role',{
    redirect:'error',headers:{Authorization:'Bearer '+token}})
   if(!result.ok)throw Error()
   const {fields}=await result.json()
   return {legacyId:fields?.legacyId?.stringValue,role:fields?.role?.stringValue}
  }
 }
}
export function productionIdentity(config){
 if(config.projectId!==issuerProject||config.mode!=='firebase'||!config.apiKey)throw Error()
 const app=initializeApp({projectId:issuerProject},'profile-token-verification')
 return sessionIdentity(getAuth(app),config.apiKey)
}
