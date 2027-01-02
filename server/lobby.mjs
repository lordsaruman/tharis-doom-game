import {practiceAction} from './practice-ai.mjs'
import {prepareDeck,startDuel,command,view} from './battle.mjs'
import {randomInt,randomUUID} from 'node:crypto'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const roomCode=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')

// Single process preview. Transitions are synchronous, including pairing and admission.
export function createLobby(now=Date.now,demo=false,boardVersion='V6',snapshot={players:new Map(),sequence:0}){
 const {players}=snapshot

 function remove(p,reason){
  players.delete(p.id)
  const other=players.get(p.peer)
  if(!other)return
  if(p.kind==='casual' && p.phase==='offer' && (reason!=='timeout'||other.ready)){
   Object.assign(other,{phase:'queue',peer:null,ready:false,match:null})
  }else players.delete(other.id)
 }

 function pair(a,b,time){
  a.side="player";b.side="enemy"
  const match=randomUUID()
  for(const [p,other] of [[a,b],[b,a]]){
   Object.assign(p,{phase:'offer',peer:other.id,match,ready:false,until:time+30000})
  }
 }
 function advance(time){
  for(const p of players.values()){
   if(time-p.seen>=45000)remove(p,'offline')
   else if(p.phase==='offer'&&time>=p.until)remove(p,'timeout')
  }
  let first
  for(const p of players.values()){
   if(p.phase!=='queue')continue
   if(first){pair(first,p,time);first=null}
   else first=p
  }
 }

 return (id,request)=>{
  const {action,deck,code,match}=request
  const time=now()
  advance(time)
  let p=players.get(id)
  if(action==='leave'){
   if(p)remove(p,'leave')
   advance(time)
   return {phase:'idle'}
  }
  if(action==='play'){
   if(!p?.duel||p.match!==match||p.phase!=='confirmed')throw Error('Partida indisponível.')
   command(p.duel,p.side,request)
  }else if(action==='confirm'){
   if(!p||p.match!==match||!match)throw Error('Encontro encerrado.')
   const other=players.get(p.peer)
   if(request.changeDeck&&p.kind==='private'&&p.phase==='offer'&&!p.ready){
    if(!Number.isSafeInteger(deck)||deck<0||deck>(demo&&!request.entries?1:9999))throw Error('Selecione um baralho.')
    p.cards=request.entries===undefined?undefined:prepareDeck(request.entries)
    p.deck=deck
   }
   p.ready=true
   if(other.ready){
    if(demo&&!p.duel){
     const first=p.side==='player'?p:other
     const second=first===p?other:p
     first.duel=second.duel=startDuel(first.cards??first.deck,second.cards??second.deck,boardVersion)
    }
    p.phase=other.phase='confirmed'
   }
  }else if(['queue','create','join','solo'].includes(action)){
   if(p)throw Error('Você já está em um encontro.')
   if(players.size>=500)throw Error('Salão lotado.')
   if(!Number.isSafeInteger(deck)||deck<0||deck>(demo&&!request.entries?1:9999))throw Error('Selecione um baralho.')
   const host=action==='join'&&[...players.values()].find(x=>x.phase==='room'&&x.code===code)
   if(action==='join'&&!host)throw Error('Sala inexistente, encerrada ou cheia.')
   const cards=request.entries===undefined?undefined:prepareDeck(request.entries)
   const alias=typeof request.nickname==='string'?request.nickname.trim().replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,18):''
   p={id,deck,cards,alias:(alias?'Convidado '+alias+' · ':'Duelista ')+(++snapshot.sequence),seen:time,kind:action==='queue'?'casual':'private',
    phase:action==='queue'?'queue':'room'}
   if(action==='create'){
    do{p.code=roomCode()}while([...players.values()].some(x=>x.code===p.code))
   }
   if(action==='solo'){
    if(!demo||![0,1].includes(request.bot))throw Error('Treino indisponível.')
    Object.assign(p,{kind:'solo',side:'player',phase:'confirmed',match:randomUUID(),
     duel:startDuel(cards??deck,request.bot,boardVersion),bot:request.bot,next:time})
   }
   players.set(id,p)
   if(host)pair(host,p,time)
   advance(time)
  }else if(action!=='status')throw Error('Ação inválida.')
  if(!p)return {phase:'idle'}
  if(action!=='status'||time-p.seen>=15000)p.seen=time
  if(action==='status'&&p.duel?.absorption?.until<=Date.now()){
   command(p.duel,p.duel.absorption.side,{version:p.duel.version,move:'resolve',to:1})
  }
  if(p.kind==='solo'&&time>=p.next&&(action==='status'||action==='solo')){
   const move=practiceAction(view(p.duel,'enemy'))
   if(move){
    command(p.duel,'enemy',move)
    p.next=time+550
   }
  }
  // The other browser polls every 3 s. Start its reaction window on delivery,
  // with a bounded grace period if the controller disconnects.
  const reaction=p.duel?.absorption
  if(reaction&&p.kind!=='solo'){
   if(reaction.side===p.side&&reaction.awaitingDelivery){
    reaction.until=Date.now()+3000
    reaction.awaitingDelivery=false
    p.duel.version++
   }else if(reaction.side!==p.side&&reaction.awaitingDelivery===undefined){
    reaction.awaitingDelivery=true
    reaction.until+=4000
   }else if(reaction.side===p.side)reaction.awaitingDelivery=false
  }
  const peer=players.get(p.peer)
  return {battle:p.duel?view(p.duel,p.side):undefined,phase:p.phase,kind:p.kind,deck:p.deck,alias:p.alias,
   ...(p.kind==='private'&&!p.duel?{invite:p.code??peer?.code,isHost:!!p.code,peerReady:!!peer?.ready}:{}),
   code:p.phase==='room'?p.code:undefined,opponent:p.kind==='solo'?['Arquimago de Tharis','Nimui'][p.bot]:peer?.alias,match:p.match,
   ready:p.ready,remaining:p.phase==='offer'?Math.ceil((p.until-time)/1000):undefined}
 }
}

export function lobbyMiddleware(demo=false,boardVersion='V6'){
 const transition=createLobby(Date.now,demo,boardVersion)
 const attempts=new Map()
 return async function lobby(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Content-Type','application/json')
  const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))}
  if(req.method!=='POST')return send(405,{error:'Use POST.'})
  if(!/^application\/json\b/i.test(req.headers['content-type']??'')||
   !['same-origin',undefined].includes(req.headers['sec-fetch-site'])||
   (req.headers.origin&&!['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin)))
   return send(403,{error:'Origem inválida.'})
  try{
   let raw=''
   for await(const bytes of req){
    raw+=bytes
    if(raw.length>16384)return send(413,{error:'Pedido muito grande.'})
   }
   const body=JSON.parse(raw)
   if(typeof body?.session!=='string'||!/^[a-f0-9]{64}$/.test(body.session))throw Error()
   if(['queue','create','join','solo'].includes(body.action)){
    const ip=req.socket.remoteAddress,time=Date.now()
    for(const [key,value] of attempts)if(value.until<=time)attempts.delete(key)
    const counter=attempts.get(ip)??{count:0,until:time+60000}
    attempts.set(ip,counter)
    if(++counter.count>60)return send(429,{error:'Muitas tentativas. Aguarde um minuto.'})
   }
   try{return send(200,transition(body.session,body))}
   catch(error){return send(409,{error:error.message})}
  }catch{return send(400,{error:'Pedido inválido.'})}
 }
}
