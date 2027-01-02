import test from 'node:test'
import assert from 'node:assert/strict'
import {startDuel,command,view} from './battle.mjs'
import {hurtCastle,checkCastles} from './castle.mjs'
import {settle} from './uxb.mjs'
const send=(d,side,move,extra={})=>command(d,side,{version:d.version,move,...extra})
function open(board='V6'){
 const d=startDuel(0,1,board)
 for(const side of ['player','enemy'])send(d,side,'mulligan',{indices:[],version:0})
 return d
}
for(const board of ['V6','classic'])for(let n=0;n<=3;n++)test(board+' · trocar '+n,()=>{
 const d=startDuel(0,1,board)
 const before=d.state.players.enemy
 assert.equal(before.hand.length,3)
 assert.equal(view(d,'player').turn,false)
 const ids=p=>[...p.hand,...p.deck].map(c=>c.instanceId).sort()
 const indices=Array.from({length:n},(_,i)=>i)
 send(d,'enemy','mulligan',{indices})
 const after=d.state.players.enemy
 assert.deepEqual(ids(before),ids(after))
 for(const i of indices)assert.ok(!after.hand.some(c=>c.instanceId===before.hand[i].instanceId))
 assert.ok(!view(d,'player').events.some(e=>e.text.includes('trocas')))
 assert.equal(view(d,'player').other.hand,undefined)
 assert.throws(()=>send(d,'enemy','mulligan',{indices:[]}))
 send(d,'player','mulligan',{indices:[],version:0})
 assert.equal(view(d,'player').turn,true)
 assert.equal(view(d,'enemy').hand.length,3)
 const snapshot=view(d,'enemy')
 assert.deepEqual(view(structuredClone(d),'enemy'),snapshot)
 assert.equal(snapshot.events.filter(e=>e.type==='MATCH_STARTED').length,1)
})
test('troca inválida, instâncias distintas de uma carta e treino curto',()=>{
 const c=open().state.players.player.hand[0]
 const d=startDuel(Array(4).fill(c),[c])
 const swap=indices=>send(d,'player','mulligan',{indices})
 for(const bad of [[0,0],[-1],[1.5],[3],[0,1]])assert.throws(()=>swap(bad))
 swap([0])
 assert.equal(d.state.players.player.hand[0].instanceId,'player:3')
 assert.equal(view(d,'enemy').opening.limit,0)
})
test('runas no turno rival, dano múltiplo, cura e prevenção',()=>{
 const {state:s}=open(),p=s.players.enemy
 p.castle.dome=true
 hurtCastle(s,'enemy',35)
 assert.equal(p.hand.length,3)
 delete p.castle.dome
 hurtCastle(s,'enemy',20)
 assert.equal(p.hand.length,5)
 p.castle.life=50
 hurtCastle(s,'enemy',40)
 assert.equal(p.hand.length,7)
 assert.equal(s.log.filter(e=>e.type==='RUNE_BROKEN').length,4)
})
test('mão cheia, deck vazio e golpe letal não dão compras indevidas',()=>{
 for(const reason of ['full','empty','lethal']){
  const {state:s}=open(),p=s.players.enemy
  if(reason==='empty')p.deck=[]
  if(reason==='full')p.hand.push(...p.deck.splice(0,7))
  const n=p.hand.length
  hurtCastle(s,'enemy',reason==='lethal'?50:10)
  assert.equal(p.hand.length,n)
  if(reason==='lethal'){
   checkCastles(s);settle(s)
   assert.equal(s.result.winner,'player')
   assert.ok(!s.log.some(e=>e.type==='RUNE_BROKEN'))
  }else{
   assert.equal(p.castle.runes[0].broken,true)
   assert.equal(s.log.at(-1).type,'CARD_DRAW_BLOCKED')
  }
 }
})
test('versão anterior permanece sem mulligan e sem runas',()=>{
 const d=startDuel(0,1,'classic','legacy')
 assert.equal(view(d,'player').hand.length,6)
 assert.equal(d.state.players.player.castle.runes,undefined)
})

import {practiceAction} from './practice-ai.mjs'
for(const board of ['classic','V6'])test('PvE · '+board+' · política do PE usa os mesmos comandos e encerra',()=>{
 const d=startDuel(0,1,board)
 const act=side=>command(d,side,practiceAction(view(d,side)))
 act('enemy')
 assert.equal(practiceAction(view(d,'enemy')),null)
 act('player')
 while(!d.state.result){
  assert.ok(d.version<500)
  act(d.absorption?.side??d.state.response?.priority??d.state.pending?.side??d.state.active)
 }
 assert.equal(d.state.phase,'finished')
 const log=view(d,'player').events
 assert.equal(new Set(log.map(e=>e.id)).size,log.length)
 assert.equal(log.at(-1).type,'MATCH_ENDED')
 assert.ok(log.some(e=>e.type==='ATTACK_RESOLVED'))
 assert.ok(log.some(e=>e.type==='RUNE_BROKEN'))
})
test('CBT-003 revalida alvos e registra cancelamento sem expor as mãos',()=>{
 const d=open(),{player:p,enemy:q}=d.state.players
 function put(p){const card=p.hand.shift();p.field[0]={card,life:1,ready:true}}
 put(p);put(q)
 q.quick[0]={kind:'spell',cost:0,quickMagic:true,effect:'ray',name:'Raio de teste'}
 assert.ok(!JSON.stringify(view(d,'player')).includes('Raio de teste'))
 send(d,'player','attack',{from:0,to:0})
 send(d,'enemy','activate',{from:0,to:0})
 assert.ok(!d.state.response)
 const log=view(d,'player').events
 assert.ok(log.some(e=>e.type==='ATTACK_CANCELLED'))
 assert.equal(log.filter(e=>e.type==='QUICK_RESOLVED').length,1)
 assert.ok(!log.some(e=>e.privateText))
})
test('CBT-002 encerra após a ação e empata condições mistas',()=>{
 const d=open(),{player:p,enemy:q}=d.state.players
 p.deck=[];p.hand=[];p.buildings=[{usable:false}]
 q.castle.life=0
 settle(d.state)
 assert.equal(d.state.result.winner,null)
 assert.throws(()=>send(d,'player','endTurn'))
})

test('prévia de ataque e magia preserva o estado e usa dano efetivo',()=>{
 const d=open(),{player:p,enemy:q}=d.state.players
 p.field[0]={card:{...p.hand.shift(),attack:5},life:4,ready:true}
 q.field[0]={card:{...q.hand.shift(),defense:2,traits:[]},life:3,ready:false}
 p.field[0].card.traits=[]
 p.hand.push({kind:'spell',effect:'ray',name:'Raio',cost:2})
 const before=structuredClone(d)
 const v=view(d,'player')
 assert.match(v.forecasts[0][0].join(' '),/3 → 0 PV · queda/)
 assert.match(v.hand.at(-1).choices[0],/3 → 1 PV/)
 assert.equal(view(d,'enemy').forecasts,undefined)
 assert.deepEqual(d,before)
})
