import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'

// Launch of the Firebase signup client (GAME-AUTH-002). Never revive older unlinked identities.
const registrationStart=1798604672000
export function playerStore(dir){
 mkdirSync(dir,{recursive:true,mode:0o700})
 const db=new DatabaseSync(join(dir,'players.sqlite'))
 db.exec("CREATE TABLE IF NOT EXISTS players(uid TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role='player'), activated INTEGER NOT NULL)")
 const insert=db.prepare("INSERT INTO players VALUES (?, 'player', ?) ON CONFLICT(uid) DO NOTHING")
 const find=db.prepare('SELECT uid AS legacyId,role FROM players WHERE uid=?')
 return {activate(uid){
  insert.run(uid,Date.now())
  return {...find.get(uid)}
 },close:()=>db.close()}
}

export async function activatePlayer(token,identity,store,request=fetch){
 const {claims,createdAt}=await identity.verifyAccount(token)
 const {uid,email_verified,firebase}=claims
 if(email_verified!==true||firebase?.sign_in_provider!=='password'||!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||
    !Number.isSafeInteger(createdAt)||createdAt<registrationStart)return null
 // Require an explicit missing document. A permission denial or transport error is not absence.
 const root='projects/tharis-doom-identity/databases/(default)/documents'
 const path=root+'/identityProfiles/'+uid
 const result=await request('https://firestore.googleapis.com/v1/'+root+':batchGet',{
  method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify({documents:[path],mask:{fieldPaths:['legacyId','role']}})})
 if(!result.ok)throw Error()
 const rows=await result.json()
 if(!Array.isArray(rows)||rows.length!==1||rows[0].missing!==path||rows[0].found)return null
 return store.activate(uid)
}

export function activationRoute(identity,store,origin){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  const deny=()=>{res.statusCode=403;res.end()}
  const token=/^Bearer ([\w.-]+)$/.exec(req.headers.authorization??'')?.[1]
  if(req.method!=='POST'||!token||req.headers.origin!==origin||req.headers['transfer-encoding']||Number(req.headers['content-length']??0)!==0)return deny()
  try{
   const player=await activatePlayer(token,identity,store)
   if(!player)return deny()
   res.setHeader('Content-Type','application/json')
   res.end(JSON.stringify(player))
  }catch{res.statusCode=503;res.end()}
 }
}
