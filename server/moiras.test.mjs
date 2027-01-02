import test from 'node:test'
import assert from 'node:assert/strict'
import {startDuel,command,view,prepareDeck} from './battle.mjs'
import {sweep} from './castle.mjs'

function setup(id,n=4){
 const d=startDuel(0,1,'V6','legacy')
 const p=d.state.players.player
 d.state.log=[];d.state.sequence=0
 p.supplies=30
 p.hand=prepareDeck({[id]:1})
 p.deck=p.deck.slice(0,n).map((c,i)=>({...c,name:'Segredo'+i}))
 const act=(move,to=0)=>command(d,'player',{move,mode:'Sentinela',from:0,to,version:d.version})
 return {d,act}
}
const novice='436d10f7-7ee0-4682-a189-c6a85b11eabc'
const oracle='5d9e3170-b95f-4814-8aef-a1babdf7c139'
const acolyte='fb5ea68e-abe7-469c-87d3-c434f191414d'
for(const move of ['summon','guardHand'])test('Presságio privado sem compra: '+move,()=>{
 const {d,act}=setup(novice)
 act(move)
 const v=view(d,'player')
 assert.equal(v.pressage.name,'Segredo0')
 assert.equal(view(d,'enemy').pressage,undefined)
 assert.match(v.last,/Segredo0/)
 assert.match(v.events.at(-1).text,/Segredo0/)
 assert.equal(v.self.remaining,4)
 assert.doesNotMatch(JSON.stringify(view(d,'enemy')),/Segredo/)
})
for(const n of [0,1,2,3,4])test('Oráculo com '+n+' cartas, ordem privada e sem duplicação',()=>{
 const {d,act}=setup(oracle,n)
 act('summon')
 const v=view(d,'player')
 assert.equal(view(d,'enemy').pending,undefined)
 if(n){
  assert.deepEqual(v.pending.oracle.cards,d.state.players.player.deck.slice(0,3).map(({name,fieldImage})=>({name,fieldImage})))
  assert.deepEqual(v.pending.oracle.orders.at(-1),Array.from({length:Math.min(n,3)},(_,i)=>Math.min(n,3)-1-i))
 }
 assert.equal(v.pending?.choices.length??0,[0,1,2,6,6][n])
 assert.doesNotMatch(JSON.stringify(view(d,'enemy')),/Segredo/)
 if(!n)return
 assert.throws(()=>act('resolve',6))
 assert.throws(()=>act('endTurn'))
 act('resolve',v.pending.choices.length-1)
 assert.deepEqual(d.state.players.player.deck.map(c=>c.name),Array.from({length:n},(_,i)=>'Segredo'+(i<3?Math.min(n,3)-1-i:i)))
 assert.ok(!view(d,'player').pending)
 assert.doesNotMatch(JSON.stringify(view(d,'enemy')),/Segredo/)
})
for(const mode of ['normal','cheia','vazio'])test('Abnegação: '+mode,()=>{
 const {d,act}=setup(acolyte,mode==='vazio'?0:4)
 act('summon')
 const p=d.state.players.player
 if(mode==='cheia')p.hand=Array(10).fill(p.deck[0])
 p.field[0].life=0
 sweep(d.state);sweep(d.state)
 assert.equal(p.hand.length,mode==='normal'?1:mode==='cheia'?10:0)
 if(mode==='normal')assert.equal(p.hand[0].name,'Segredo0')
 assert.equal(d.state.log.filter(e=>e.origin==='Abnegação').length,1)
 assert.doesNotMatch(JSON.stringify(view(d,'enemy')),/Segredo/)
})

test('Acólita: ataque e retaliação fatais antes da compra, nas duas perspectivas',async()=>{
 const {attack}=await import('./arena-engine.mjs')
 const {d,act}=setup(acolyte)
 act('summon')
 const {player,enemy}=d.state.players
 const unit=player.field[0]
 unit.ready=true
 unit.life=1
 enemy.field[0]=structuredClone(unit)
 enemy.field[0].card.defense=5
 attack(d.state,'player',0,0)
 for(const side of ['player','enemy']){
  const events=view(d,side).events
  const hits=events.filter(e=>e.type==='DAMAGE')
  assert.deepEqual(hits.map(e=>[e.own,e.amount]),[[side==='enemy',1],[side==='player',1]])
  assert.equal(events.filter(e=>e.type==='DESTROYED').length,2)
  assert.ok(events.find(e=>e.type==='CARD_DRAWN').id>hits[1].id)
 }
 assert.equal(player.hand.length,1)
 assert.doesNotMatch(JSON.stringify(view(d,'enemy')),/Segredo/)
})
