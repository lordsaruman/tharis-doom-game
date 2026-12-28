import {readFileSync} from 'node:fs'
import {randomInt} from 'node:crypto'
import {lockReason} from '../src/forgeRules.js'
import * as engine from './arena-engine.mjs'

// Test fixtures only. The server selects stats from the bundled catalog.
const catalog=JSON.parse(readFileSync('public/catalog/index.json','utf8')).cards
const pool=catalog
 .filter(c=>c.type==='Criatura'&&/^[a-f0-9]{64}$/.test(c.asset))
 .map(c=>({id:c.id,name:c.name,fieldImage:c.asset,attack:+c.power,defense:+c.defense,life:+c.life,cost:+c.cost}))
 .sort((a,b)=>a.cost-b.cost)

export function prepareDeck(entries){
 if(!entries||Array.isArray(entries)||typeof entries!=='object')throw Error('Baralho inválido.')
 const selected=[],cards=[]
 for(const [id,n] of Object.entries(entries)){
  const card=pool.find(c=>c.id===id)
  const original=catalog.find(c=>c.id===id)
  if(!card||!Number.isSafeInteger(n)||n<=0||n+cards.length>500)throw Error('Use apenas criaturas disponíveis no catálogo de teste.')
  const reason=lockReason(selected,original)
  if(reason)throw Error(reason)
  selected.push(original)
  for(let i=0;i<n;i++)cards.push(card)
 }
 if(!cards.length)throw Error('Escolha pelo menos uma criatura.')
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

export function startDuel(a,b){
 const state=engine.createState({playerDeck:sampleDeck(a),enemyDeck:sampleDeck(b),firstPlayer:'player',maxRounds:15})
 engine.startMatch(state)
 return {state,version:0,last:'Duelo iniciado'}
}

export function command(duel,side,{version,move,from,to}){
 const s=duel.state
 if(version!==duel.version||s.active!==side||s.phase!=='playing')throw Error('Atualize a partida e aguarde seu turno.')
 const labels=new Map([['summon','Invocação'],['move','Movimento'],['swap','Troca'],['attack','Ataque'],['endTurn','Fim do turno']])
 if(!labels.has(move))throw Error('Comando desconhecido.')
 const next=structuredClone(s)
 let events
 try{
  events=move==='attack'?engine.attack(next,side,from,to):engine[move](next,side,from,to)
 }catch{throw Error('Ação indisponível. Confira o alvo, o turno e os suprimentos.')}
 duel.state=next
 duel.version++
 const damage=events.filter(e=>e.type==='creature.damaged').map(e=>e.damage)
 duel.last=labels.get(move)+(damage.length?' · Dano e revide '+damage.join(' / '):'')
}

export function view({state:s,version,last},side){
 const opposing=side==='player'?'enemy':'player'
 function publicSide(id){
  const p=s.players[id]
  return {supplies:p.supplies,remaining:p.deck.length,count:p.hand.length,fallen:p.graveyard.length,
   field:p.field.map((u,i)=>u&&({...engine.effectiveStats(s,id,i),life:u.life,ready:u.ready,
    target:id===opposing&&engine.canTargetOfficial(s,side,0,i)}))}
 }
 return {version,last,turn:s.phase==='playing'&&s.active===side,round:s.round,
  result:s.result?(s.result.winner===null?'Empate':s.result.winner===side?'Vitória':'Derrota'):null,
  self:publicSide(side),other:publicSide(opposing),hand:s.players[side].hand.map(c=>({...c,cost:engine.effectiveCost(s,side,c)}))}
}
