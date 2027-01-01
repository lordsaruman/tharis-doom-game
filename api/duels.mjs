import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {serialize,deserialize} from 'node:v8'
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {productionIdentity,betaDatabase,betaEnvironment} from '../server/beta.mjs'
import {createLobby} from '../server/lobby.mjs'

let auth,db
const starts=['queue','create','join','solo']
export async function transition(store,uid,body){
 const key=createHash('sha256').update(uid+':'+body.session).digest('hex')
 for(let i=0;i<4;i++){
  const row=await store.readLobby()
  const snapshot=row.value?deserialize(inflateRawSync(Buffer.from(row.value,'base64'))):{players:new Map(),sequence:0}
  const before=snapshot.players.get(key)
  const seen=before?.seen,version=before?.duel?.version,count=snapshot.players.size
  if(starts.includes(body.action)&&[...snapshot.players.values()].some(p=>p.uid===uid&&Date.now()-p.seen<45000))throw Error('busy')
  const result=createLobby(Date.now,true,'V6',snapshot)(key,body)
  const after=snapshot.players.get(key)
  if(after)after.uid=uid
  if(body.action!=='status'||count!==snapshot.players.size||seen!==after?.seen||version!==after?.duel?.version){
   const data=deflateRawSync(serialize(snapshot))
   if(data.length>850000)throw Error('capacity')
   try{await store.writeLobby(row.version,data.toString('base64'))}
   catch(e){
    if(/Firestore (409|412|400)$/.test(e.message)&&i<3)continue
    throw e
   }
  }
  if(body.action==='status'&&result.battle&&body.known===result.battle.version&&body.match===result.match)return null
  return result
 }
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const error=(n,msg)=>res.status(n).json({error:msg})
 if(!betaEnvironment(process.env)||process.env.VERCEL_GIT_COMMIT_REF!=='beta/consolidado')return error(403,'Beta indisponível.')
 if(req.method!=='POST')return error(405,'Use POST.')
 const token=req.headers.authorization?.match(/^Bearer ([\w.-]+)$/)?.[1]
 if(!token)return error(401,'Entre novamente.')
 const body=req.body
 if(!body||typeof body!=='object'||JSON.stringify(body).length>16384||!/^[a-f0-9]{64}$/.test(body.session)||!['status','leave','play','confirm',...starts].includes(body.action))return error(400,'Pedido inválido.')
 let user
 try{
  auth??=productionIdentity(JSON.parse(readFileSync('public/identity.json','utf8')))
  user=await auth.verifySession(token)
  if(user.email_verified!==true||user.firebase?.sign_in_provider!=='password')throw Error()
  if(starts.includes(body.action)||(body.action==='confirm'&&body.changeDeck)){
   await auth.verifyIdToken(token)
   const profile=await auth.profile(user.uid,token)
   if(profile.legacyId!==user.uid||!['player','collaborator','admin'].includes(profile.role))throw Error()
  }
 }catch{return error(401,'Confirme a sessão do jogador.')}
 try{
  db??=betaDatabase()
  const result=await transition(db,user.uid,body)
  if(!result)return res.status(204).end()
  return res.status(200).json(result)
 }catch(e){
  if(/Firestore|OIDC|token|fetch|credentials/i.test(e.message))return error(503,'Serviço de partidas indisponível.')
  return error(409,e.message==='busy'?'Encerre a partida anterior ou aguarde 45 segundos.':'Confira a jogada, a sala e o baralho.')
 }
}
