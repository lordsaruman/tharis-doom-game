import {getVercelOidcToken} from '@vercel/oidc'
import {IdentityPoolClient,GoogleAuth} from 'google-auth-library'
import {initializeApp} from 'firebase-admin/app'
import {getFirestore} from 'firebase-admin/firestore'
import {getAuth} from 'firebase-admin/auth'
import {createHash} from 'node:crypto'

const projectId='tharis-doom-profile-beta'
const issuerProject='tharis-doom-identity'
const audience='//iam.googleapis.com/projects/823907235570/locations/global/workloadIdentityPools/profile-beta/providers/vercel-beta'
export function betaEnvironment(env){
 return env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='codex/profile-003'&&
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
 const db=getFirestore(initializeApp({projectId},'profile-isolated'))
 db.settings({auth:new GoogleAuth({projectId,authClient:client}),preferRest:true})
 return db
}

// The shared project receives only the signed-in user's own token. No IAM grant there.
export function sessionIdentity(admin,apiKey,request=fetch){
 return {
  async verifyIdToken(token){
   const claims=await admin.verifyIdToken(token)
   if(!claims.email_verified||!Number.isSafeInteger(claims.auth_time))throw Error()
   const result=await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})
   })
   if(!result.ok)throw Error()
   const user=(await result.json()).users?.[0]
   if(!user||user.localId!==claims.uid||user.disabled||user.emailVerified!==true||
     !Number.isSafeInteger(Number(user.validSince))||claims.auth_time<Number(user.validSince))throw Error()
   return claims
  },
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
