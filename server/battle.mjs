import {readFileSync} from 'node:fs'
import {randomInt} from 'node:crypto'
import {lockReason} from '../src/forgeRules.js'
import * as engine from './arena-engine.mjs'

import {castleExposed,siege,canAct,healCastle,hurtCastle,rival,checkCastles} from './castle.mjs'
import {guard} from './guard.mjs'
import {cast,choices,awaken} from './spells.mjs'
import {prepare,declare,respond,skipUnavailable,responseView,supported} from './responses.mjs'
import {UXB,emit,settle,visibleLog} from './uxb.mjs'
import {attacks,spellLabel} from './forecast.mjs'
const NOVICE='436d10f7-7ee0-4682-a189-c6a85b11eabc'
const ORACLE='5d9e3170-b95f-4814-8aef-a1babdf7c139'
const ELYNDRA='8b87769d-9a09-49fc-b2f6-2e94e318a827'
const registry=JSON.parse(readFileSync('src/battleCards.json','utf8'))
// Test fixtures only. The server selects stats from the bundled catalog.
const catalog=JSON.parse(readFileSync('public/catalog/index.json','utf8')).cards
const all=catalog
 .filter(c=>(c.type==='Criatura'||registry[c.id]&&registry[c.id].effect!=='calamity')&&/^[a-f0-9]{64}$/.test(c.asset))
 .map(c=>({id:c.id,name:registry[c.id]?.title??c.name,effect:registry[c.id]?.effect,
  description:c.effect,kind:c.type==='Criatura'?'creature':c.type==='Construção'?'building':'spell',
  quickMagic:c.type==='Magias'&&c.quickMagic===true,traits:(c.trait||'').split(',').map(t=>t.trim().toUpperCase()),alignment:c.alignment,fieldImage:c.asset,attack:+c.power,defense:+c.defense,life:+c.life,cost:+c.cost}))
 .sort((a,b)=>a.cost-b.cost)

const pool=all.filter(c=>c.kind==='creature')
export function prepareDeck(entries){
 if(!entries||Array.isArray(entries)||typeof entries!=='object')throw Error('Baralho inválido.')
 const selected=[],cards=[]
 for(const [id,n] of Object.entries(entries)){
  const card=all.find(c=>c.id===id)
  const original=catalog.find(c=>c.id===id)
  if(!card)throw Error((original?.name??'Carta desconhecida')+' indisponível para partidas.')
  if(!Number.isSafeInteger(n)||n<=0||n+cards.length>500)throw Error('Quantidade inválida de cartas.')
  const reason=lockReason(selected,original)
  if(reason)throw Error(reason)
  if(card.quickMagic&&!supported.has(card.effect))throw Error('Magia rápida sem resolução implementada.')
  selected.push(original)
  for(let i=0;i<n;i++)cards.push(card)
 }
 if(!cards.length)throw Error('Escolha pelo menos uma carta.')
 return cards
}

function sampleDeck(index){
 const deck=Array.isArray(index)?index.slice():pool.filter((_,i)=>i%2===index)
 for(let i=deck.length-1;i>0;i--){
  const j=randomInt(i+1)
  ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return deck
}

export function startDuel(a,b,boardVersion='classic',rulesVersion=UXB){
 const state=engine.createState({rulesVersion,boardVersion,playerDeck:sampleDeck(a),enemyDeck:sampleDeck(b),firstPlayer:'player',maxRounds:null,castleLife:50})
 engine.startMatch(state)
 return {state,version:0,last:state.phase==='mulligan'?'Escolha a mão inicial':'Duelo iniciado'}
}

export function command(duel,side,request){
 const {version,move,from,to}=request
 const s=duel.state
 if(s.phase==='mulligan'){
  // Confirmations commute. Only the other side can have advanced the opening version.
  if(move!=='mulligan'||(version!==0&&version!==duel.version)||!['player','enemy'].includes(side))throw Error('Confirme sua mão inicial.')
  const next=structuredClone(s)
  engine.mulligan(next,side,request.indices,randomInt)
  settle(next)
  duel.state=next
  duel.version++
  duel.last=next.phase==='playing'?'Duelo iniciado':'Mão confirmada'
  return
 }
 if(version!==duel.version||(s.response?.priority??s.active)!==side||s.phase!=='playing')throw Error('Atualize a partida e aguarde seu turno.')
 if(s.pending&&move!=='resolve')throw Error('Conclua o efeito antes de continuar.')
 const next=structuredClone(s)
 delete next.pressage
 let last
 try{
  if(next.response)last=respond(next,side,request)
  else if(move==='prepare')last=prepare(next,side,request)
  else if((move==='attack'||move==='siege')&&next.players[side].board.version==='V6')last=declare(next,side,request)
  else if(move==='cast'||move==='resolve')last=cast(next,side,request)
  else if(move==='wake')last=awaken(next,side,from,to)
  else if(['guardHand','guardField','guardMode','deploy'].includes(move))last=guard(next,side,request)
  else if(move==='siege'){
   const [{damage,counter}]=siege(next,side,from,engine.effectiveStats)
   last='Castelo −'+damage+(counter?' · Revide '+counter:'')
  }else{
   const labels=new Map([['summon','Invocação'],['move','Movimento'],['swap','Troca'],['attack','Ataque'],['endTurn','Fim do turno']])
   if(!labels.has(move))throw Error()
   const events=engine[move](next,side,from,to)
   const values=events.filter(e=>e.type==='creature.damaged').map(e=>e.damage)
   last=labels.get(move)+(values.length?' · Dano e revide '+values.join(' / '):'')
  }
  if(next.response)last=skipUnavailable(next,last)
 }catch{throw Error('Ação indisponível. Confira o alvo, o turno e os suprimentos.')}
 if(move==='summon'||move==='guardHand'){
  const card=s.players[side].hand[from]
  emit(next,'SUMMON',side,last+' · '+card.name,{slot:move==='guardHand'?10:to,image:card.fieldImage})
  const deck=next.players[side].deck
  if(card.id===NOVICE){
   const text=deck.length?'Presságio · Topo: '+deck[0].name:'Presságio · Grimório vazio'
   next.pressage={side,text}
   emit(next,'ACTION',side,'Consultou o topo do grimório',{},text)
  }
  if(card.id===ORACLE){
   if(deck.length)next.pending={effect:'order',card}
   else last='Oráculo · Grimório vazio'
  }
  if(card.id===ELYNDRA){
   const damage=hurtCastle(next,rival(side),10)
   const restored=healCastle(next,side,10)
   last='Reescrever o Destino · Dano '+damage+' · Cura '+restored
   checkCastles(next)
  }
 }else if(['move','swap','guardField','deploy'].includes(move)){
  const origin=move==='deploy'?10:from
  const card=s.players[side].field[origin].card
  emit(next,'MOVE',side,last+' · '+card.name,{from:origin,slot:move==='guardField'?10:to,image:card.fieldImage})
 }else if(['prepare','guardMode','wake','resolve'].includes(move))emit(next,'ACTION',side,last)
 settle(next)
 duel.state=next
 duel.version++
 duel.last=last
}

export function view({state:s,version,last},side){
 const opposing=side==='player'?'enemy':'player'
 const turn=s.phase==='playing'&&s.active===side
 function publicSide(id){
  const p=s.players[id]
  return {quick:p.quick.map(card=>!card?null:id!==side?{hidden:true}:{
    name:card.name,fieldImage:card.fieldImage,cost:engine.effectiveCost(s,side,card),
    choices:s.response?.priority===side?labels(card.effect):[]}),
   supplies:p.supplies,remaining:p.deck.length,count:p.hand.length,fallen:p.graveyard.length,
   castle:{...p.castle,target:castleExposed(p)},guard:p.field[10]?p.guard:null,
   buildings:p.buildings.map(b=>({name:b.card.name,slot:b.slot,fieldImage:b.card.fieldImage,active:b.activeRound<=s.round})),
   field:p.field.map((u,i)=>u&&({...engine.effectiveStats(s,id,i),
    base:{attack:u.card.attack,defense:u.card.defense,life:u.card.life},maxLife:engine.effectiveStats(s,id,i).life,
    modifiers:(u.modifiers??[]).map(({attack,defense,life})=>({attack,defense,life})),life:u.life,ready:canAct(u),
    states:[u.shadows&&'Sombras',i>=5&&i<10&&p.field[i-5]&&'Protegido',u.magicBarrier&&'Barreira mágica',(u.barrier||u.shieldUntil)&&'Barreira',u.stun&&'Atordoada',u.sleep&&'Sono',u.captive&&'Presa',u.pierce&&'Perfurante',u.original&&'Cópia'].filter(Boolean),
    target:id===opposing&&engine.canTargetOfficial(s,side,0,i)}))}
 }
 const labels=effect=>choices(s,side,effect).map(o=>spellLabel(s,side,effect,o))
 return {forecasts:turn&&!s.pending&&!s.response?attacks(s,side):undefined,rulesVersion:s.rulesVersion,events:visibleLog(s,side),
  opening:s.phase==='mulligan'?{confirmed:s.confirmed[side],other:s.confirmed[opposing],limit:Math.min(3,s.players[side].deck.length)}:undefined,
  response:responseView(s,side),board:s.players[side].board,version,last:s.pressage?.side===side?s.pressage.text:last,turn,round:s.round,
  pressage:s.pressage?.side===side?s.players[side].deck[0]:undefined,
  pending:turn&&s.pending?{title:s.pending.effect==='order'?'Oráculo · Escolha a ordem a partir do topo':s.pending.card.name,points:s.pending.points,choices:labels(s.pending.effect)}:undefined,
  reason:s.result?.reason,result:s.result?(s.result.winner===null?'Empate':s.result.winner===side?'Vitória':'Derrota'):null,
  self:publicSide(side),other:publicSide(opposing),hand:s.players[side].hand.map(c=>({...c,cost:engine.effectiveCost(s,side,c),
   choices:c.effect&&turn&&!s.pending&&!s.response?(c.quickMagic?[]:labels(c.effect)):undefined}))}
}
