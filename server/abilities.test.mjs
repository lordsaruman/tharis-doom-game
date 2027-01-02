import test from 'node:test'
import assert from 'node:assert/strict'
import {startDuel,command,view,prepareDeck} from './battle.mjs'
import {sweep} from './castle.mjs'
import {abilities} from './abilities.mjs'
import {readFileSync} from 'node:fs'
const catalog=JSON.parse(readFileSync('public/catalog/index.json')).cards
// The legacy scenarios use fixture numbers, independent of central sort order.
const cards=[
 "0554255e-1462-42ff-94a1-221dc1363088",
 "05b81775-efe6-4404-81fe-12c8372e553e",
 "06d64390-a1aa-48e4-b987-c5bfb9098d6b",
 "10ab45ba-0e0b-4c99-af1d-e8f83328d1d7",
 "1b6cdf54-9f85-462a-a68d-c138bbf792ee",
 "2068d85d-8689-42d8-bd41-c5c658f3640b",
 "296b5ff1-90f7-4d68-8dbe-734b6fc07120",
 "2c97c92c-b7d8-467c-b9da-d982631b4e5e",
 "33f0668a-0dfd-46ab-9c71-1c405899b32f",
 "3b37517e-0b42-4540-bc5a-6a0983935e41",
 "3fd323b9-17b7-47c5-a40e-b90b235caf9b",
 "40649796-4b5d-4af4-990a-1a6fec3169bc",
 "441dda81-c897-4946-bb40-d5d842d22fa0",
 "45352fae-a572-4dc7-a6d2-9644cc5e53a8",
 "527f909c-49cd-4d6a-9148-4a6752258cd4",
 "5b6dd351-5e31-44c0-9e18-a169e7176528",
 "5c5340c5-04e3-4464-ada2-d018f8d018e6",
 "6e0ff03b-5421-496c-9abf-9dc977c4f88f",
 "6f383de4-2d33-4811-a40a-35bbe86acff0",
 "6ff27b36-69b7-4657-89f5-e7727852eaa0",
 "7c789abd-7b71-48df-a710-1cc54463e97c",
 "7e6e9be9-d422-4178-b44e-5df90255a925",
 "7ea07f62-5809-4884-997f-a9eba877c8fe",
 "846cf5e7-1166-44b6-affa-0f699f2b50ba",
 "8810c19b-d54c-4fc7-9537-2dbcbea456bf",
 "8dd97476-7e30-4adf-9885-c20fa5a4b057",
 "93627fc2-0d3c-43c8-89c8-6ba3876451a4",
 "9dc1c51b-312d-43ae-be0f-08e2742a200a",
 "a6c10c0e-3051-4677-bb3d-15250b866082",
 "ad4cf786-5247-4113-a4e8-526126074db9",
 "bd0dba43-a030-4a11-aa34-261c2e442cbd",
 "c2d0a00f-5080-45c2-9803-707b4514c4d1",
 "d00e296c-4cd3-4f56-8c26-9c29c6999479",
 "d5649f43-96c8-4b50-b3e8-b689827ab027",
 "e5b30dae-50e0-4e54-89b6-ad568dc1eca4",
 "e97abc0a-e6c9-45fa-8e9f-ee4855a32cd5",
 "ebf6ddbc-6c92-4840-b3c9-bf1a4d9f4798",
 "f066979a-dc1f-490c-adff-d8ca2c06edb8",
 "f1257bdf-69bb-4f7a-8a9e-91084d8b70be",
 "f72b3c30-a788-47fd-9aa8-650945432db2",
 "fd0c2129-9030-4be4-9cf7-0e0bdaec79a3",
 "436d10f7-7ee0-4682-a189-c6a85b11eabc",
 "64edc561-f576-48f2-a3b3-ece5afc46793",
 "9e30e713-dfea-448a-99ca-9b8ad13cc7da",
 "5d9e3170-b95f-4814-8aef-a1babdf7c139",
 "b78c6e4d-7283-49d0-a34b-d73cad958a90",
 "379ee92c-e964-4212-9b82-38275df26d8c",
 "064fff87-ac93-427a-a11a-ca7720479ca7",
 "e3e91160-c0c9-4f08-bbcb-cbe81fa8b35f",
 "94b6a78c-fa03-4856-99b7-dd2a8c79d077",
 "96f05211-6fe9-4e6d-a51b-f0c9a9dd92c5",
 "100b5e5b-81d4-4b4d-8ba6-82ee84664432",
 "3d936f66-7456-4fb8-a192-e7b6af2e39fa",
 "8b87769d-9a09-49fc-b2f6-2e94e318a827",
 "4471925f-c68b-458c-9ea0-1691cabf0a24",
 "f389bf85-278a-40bf-ab32-5726324024b4",
 "522d7604-e2ed-49c6-acfc-a82c3b9ee765",
 "b79958ff-bcde-4552-bac8-b17b40d50f0e",
 "b85557a6-308d-44e4-b321-90f124137685",
 "290b1f55-e1b1-404c-a736-963d8f12efa1",
 "c3e12508-c961-4ffe-a761-37bc6e684bad",
 "75de4792-84d9-46e6-a95a-33c00f5138e2",
 "3a6cfac2-b935-4065-ae41-bda765e63bb2",
 "6001eb4e-ddbc-40c4-9678-e8819a533e27",
 "fb9ab327-aeb7-4f61-b9b1-daa159e7d2b7",
 "8b691de2-8fd5-4e18-a1c8-d646b4cd8179",
 "fb5ea68e-abe7-469c-87d3-c434f191414d",
 "51efa782-5379-430c-9b27-dcf794f7a5bc",
 "796b661b-64a3-4804-bc10-b328319f8ff3",
 "c508b572-ca61-4889-9fec-9ccfaf1b6135",
 "3c008d78-0097-4d26-b45d-8e32f54f4bb3",
 "67fe243c-b1e8-4165-9ba6-c9765a21611b"
].map(id=>catalog.find(c=>c.id===id))
function unit(name,life=3){
 const id=cards.find(c=>c.name===name).id
 return {life,ready:true,card:{...prepareDeck({[id]:1})[0],life:10,instanceId:name}}
}
function setup(name){
 const d=startDuel(0,1,undefined,'legacy'),p=d.state.players.player
 p.supplies=100
 p.hand=[unit(name).card]
 const act=(move,to)=>command(d,'player',{version:d.version,move,from:0,to})
 return {d,p,q:d.state.players.enemy,act}
}
test('IDs únicos e marcadores vinculados ao texto',()=>{
 assert.equal(new Set(catalog.map(c=>c.id)).size,catalog.length)
 for(const [id,rule] of Object.entries(abilities)){
  const c=cards.find(c=>c.id===id)
  assert.ok(c.effect)
  if(rule.marker)assert.ok(c.trait.includes(rule.marker))
 }
 assert.ok(unit('Arco da Fé').card.traits.includes('ATIRADOR'))
 assert.equal(abilities[unit('Arco da Fé').card.id],undefined)
})
test('Purificação escolhe só uma condição e não gera outro disparo',()=>{
 const {d,p,act}=setup('Acólito de Helm')
 p.field[1]={...unit('Arco da Fé'),stun:true,sleep:true,ready:false}
 act('summon',0)
 assert.equal(view(d,'player').pending.choices.length,2)
 assert.throws(()=>act('resolve',2))
 act('resolve',0)
 const u=d.state.players.player.field[1]
 assert.ok(u.sleep&&!u.stun&&!u.ready)
 assert.ok(!d.state.pending)
 assert.throws(()=>act('resolve',0))
})
test('CURAR usa os 3 pontos do Capelão uma vez',()=>{
 const {d,p,act}=setup('Capelão dos Purificadores')
 p.field[1]=unit('Arco da Fé')
 act('summon',0)
 act('resolve',1)
 assert.equal(d.state.players.player.field[1].life,6)
})
test('FERIR aplica 2 uma vez e exclui sombras',()=>{
 const {d,q,act}=setup('Arcanista da Fé')
 q.field[0]={...unit('Arco da Fé'),shadows:true}
 q.field[1]=unit('Escudo da Fé')
 act('summon',0)
 act('resolve',0)
 assert.equal(d.state.players.enemy.field[1].life,1)
 assert.equal(d.state.players.enemy.field[0].life,3)
})
test('sem condição negativa, Purificação não bloqueia o turno',()=>{
 const {d,act}=setup('Acólito de Helm')
 act('summon',0)
 assert.ok(!d.state.pending)
})
test('Abnegação compra por morte e Elyndra uma vez por rodada',()=>{
 const {d,p}=setup('Arco da Fé')
 p.field[0]=unit('Elyndra, Oráculo de Nienma')
 p.field[1]=unit('Acólita da Abnegação',0)
 p.field[2]=unit('Escudo da Fé',0)
 sweep(d.state)
 sweep(d.state)
 assert.equal(p.hand.length,3)
})
test('Paladino cura 2 no início do próprio turno',()=>{
 const {d,p,act}=setup('Arco da Fé')
 p.field[0]=unit('Paladino da Redenção')
 act('endTurn')
 command(d,'enemy',{version:d.version,move:'endTurn'})
 assert.equal(d.state.players.player.field[0].life,5)
})

import {silence,purifyOne} from './abilities.mjs'
import {effectiveStats,canTargetOfficial,attack} from './arena-engine.mjs'
const at=i=>unit(cards[i].name)
for(const id of [50,61])test(cards[id].name+' mantém silêncio até purificar',()=>{
 const {d,q,act}=setup(cards[id].name)
 q.field[1]=at(52)
 act('summon',0)
 act('resolve',0)
 for(let i=0;i<4;i++)command(d,d.state.active,{version:d.version,move:'endTurn'})
 const u=d.state.players.enemy.field[1]
 assert.ok(u.silenced)
 assert.equal(u.life,3)
 purifyOne(u,{key:'silenced'})
 assert.ok(!u.silenced)
 act('endTurn')
 assert.equal(d.state.players.enemy.field[1].life,5)
})
test('GENERAL externo e construção continuam, item e aura própria param',()=>{
 const {p,d}=setup(cards[50].name)
 const u=p.field[0]=at(62)
 const other=p.field[1]=at(14)
 p.buildings.push({card:{effect:'fort'},activeRound:0})
 u.modifiers=[{sourceType:'item',attack:4}]
 const stats=i=>effectiveStats(d.state,'player',i)
 silence(u)
 assert.equal(stats(0).attack,u.card.attack+2)
 assert.equal(stats(0).defense,u.card.defense+3)
 assert.equal(stats(1).attack,other.card.attack)
 purifyOne(u,{key:'silenced'})
 assert.equal(stats(1).attack,other.card.attack+1)
 assert.equal(stats(0).attack,u.card.attack+6)
})
test('Acólito remove silêncio sem conceder ação e restaura barreira',()=>{
 const {p,d,act}=setup(cards[67].name)
 const u=p.field[1]=at(63)
 u.magicBarrier=true
 u.ready=false
 silence(u)
 assert.ok(!u.magicBarrier)
 act('summon',0)
 act('resolve',0)
 const v=d.state.players.player.field[1]
 assert.ok(v.magicBarrier&&!v.silenced&&!v.ready)
})
for(const id of [23,38])test(cards[id].name+' devolve a criatura após morte',()=>{
 const {d,q,act}=setup(cards[id].name)
 q.field[1]=at(56)
 q.field[1].card.cost=3
 act('summon',0)
 act('resolve',0)
 assert.ok(!d.state.players.enemy.field[1])
 d.state.players.player.field[0].life=0
 sweep(d.state)
 assert.ok(d.state.players.enemy.field[1])
})
test('Oráculo reordena sem revelar a escolha',()=>{
 const {d,p,act}=setup(cards[44].name)
 const top=p.deck.slice(0,3)
 act('summon',0)
 assert.equal(view(d,'player').pending.choices.length,6)
 assert.ok(!view(d,'enemy').pending)
 act('resolve',5)
 assert.deepEqual(d.state.players.player.deck.slice(0,3),top.reverse())
})
for(const id of [19,31,49])test(cards[id].name+' resolve entrada',()=>{
 const {d,q,act}=setup(cards[id].name)
 q.field[1]=at(56)
 q.field[1].life=10
 act('summon',0)
 act('resolve',0)
 if(id===49){
  act('endTurn')
  command(d,'enemy',{version:d.version,move:'endTurn'})
 }
 const u=d.state.players.enemy.field[1]
 if(id===19)assert.ok(u.stun)
 else assert.equal(u.life,id===31?3:6)
})
test('Morthymer fica vulnerável sob silêncio',()=>{
 const {q,d}=setup(cards[19].name)
 q.field[1]=at(54)
 assert.ok(!canTargetOfficial(d.state,'player',0,1))
 silence(q.field[1])
 assert.ok(canTargetOfficial(d.state,'player',0,1))
})
for(const id of [3,9,64,29])test('Combate '+cards[id].name,()=>{
 const {p,q,d}=setup(cards[19].name)
 p.field[0]=at(id===29?56:id)
 p.field[0].card.attack=id===29?4:10
 q.field[0]=at(id===29?29:66)
 attack(d.state,'player',0,0)
 if(id===3)assert.equal(p.field.filter(Boolean).length,2)
 else if(id===29)assert.equal(q.field[0].life,2)
 else assert.equal(q.banished.length,1)
})

test('Noviça mostra o topo apenas ao dono',()=>{
 const {d,p,act}=setup(cards[41].name)
 d.state.log=[];d.state.sequence=0
 const name=p.deck[0].name
 act('summon',0)
 assert.ok(view(d,'player').events.some(e=>e.text==='Topo · '+name))
 assert.ok(!view(d,'enemy').events.some(e=>e.text==='Topo · '+name))
})
test('Silêncio impede compra por morte',()=>{
 const {d,p}=setup(cards[41].name)
 p.field[1]=at(66)
 silence(p.field[1])
 p.field[1].life=0
 sweep(d.state)
 assert.equal(p.hand.length,1)
})

import {nextTrigger} from './abilities.mjs'
test('INVESTIDA permite agir na entrada e respeita silêncio',()=>{
 const {d,act}=setup(cards[21].name)
 act('summon',0)
 const u=d.state.players.player.field[0]
 assert.ok(u.ready)
 silence(u)
 assert.ok(!u.ready)
 purifyOne(u,{key:'silenced'})
 assert.ok(u.ready)
})
test('Devorar limita custo e destrói sem consumir barreira',()=>{
 const {d,p,q,act}=setup(cards[21].name)
 p.field[0]=at(28)
 q.field[0]=at(56)
 q.field[0].card.cost=3
 q.field[0].barrier=true
 q.field[1]=at(55)
 q.field[1].card.cost=4
 act('endTurn')
 command(d,'enemy',{version:d.version,move:'endTurn'})
 assert.ok(!view(d,'player').pending.choices.some(label=>label.includes(cards[55].name)))
 act('resolve',0)
 assert.equal(d.state.players.enemy.field[0],null)
})
test('Hierofante cura 2 uma vez por turno por outra entrada',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.field[1]=at(51)
 p.hand.push(at(55).card)
 act('summon',0)
 act('resolve',1)
 assert.equal(d.state.players.player.field[1].life,5)
 act('summon',2)
 assert.ok(!d.state.pending)
})
test('Tecelã cura uma vez por duas mortes simultâneas',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.field[0]=at(48)
 p.field[1]=at(55)
 p.field[2]=at(58)
 p.field[1].life=p.field[2].life=0
 sweep(d.state)
 nextTrigger(d.state)
 act('resolve',0)
 assert.equal(p.field[0].life,3)
 assert.equal(d.state.players.player.field[0].life,5)
 assert.ok(!d.state.pending)
})
test('Sacerdotisa permite escolha do dono fora do turno',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(56)
 p.field[0].life=6
 q.field[0]=at(46)
 q.field[0].life=0
 sweep(d.state)
 nextTrigger(d.state)
 assert.ok(!view(d,'player').pending)
 assert.throws(()=>act('resolve',0))
 command(d,'enemy',{version:d.version,move:'resolve',to:0})
 assert.equal(d.state.players.player.field[0].life,3)
 assert.equal(d.state.active,'player')
})
test('Shiera retorna à mão só na primeira destruição',()=>{
 const {d,p}=setup(cards[56].name)
 p.field[0]=at(4)
 p.field[0].life=0
 sweep(d.state)
 assert.ok(p.hand.at(-1).returnUsed)
 p.field[0]={card:p.hand.pop(),life:0}
 sweep(d.state)
 assert.equal(p.graveyard.at(-1).id,cards[4].id)
})
test('Vorrus bloqueia apenas o próximo turno inimigo',()=>{
 const {d,q,act}=setup(cards[56].name)
 q.field[0]=at(10)
 q.field[0].life=0
 sweep(d.state)
 const cycle=()=>{act('endTurn');command(d,'enemy',{version:d.version,move:'endTurn'})}
 cycle()
 assert.throws(()=>act('summon',0),/bloqueadas/)
 cycle()
 assert.ok(!d.state.players.player.blockPlay)
})

import {siege} from './castle.mjs'
for(const id of [3,54])test('Cerco · '+cards[id].name,()=>{
 const {p,d}=setup(cards[56].name)
 p.field[0]=at(id)
 siege(d.state,'player',0,effectiveStats)
 if(id===3)assert.equal(p.field.filter(Boolean).length,2)
 else assert.ok(p.field[0].revealed)
})

for(const protector of [65,52])test('Absorção · '+cards[protector].name,()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(56)
 p.field[0].card.attack=3
 q.field[0]=at(55)
 q.field[1]=at(protector)
 q.field[1].life=9
 act('attack',0)
 assert.ok(d.absorption)
 assert.equal(view(d,'enemy').pending.choices.length,2)
 assert.throws(()=>act('resolve',0))
 command(d,'enemy',{version:d.version,move:'resolve',to:0})
 assert.equal(d.state.players.enemy.field[0].life,3)
 assert.equal(d.state.players.enemy.field[1].life,6)
 assert.ok(!d.absorption)
})
test('Paladino ignora dano não letal',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(56)
 p.field[0].card.attack=1
 q.field[0]=at(55)
 q.field[1]=at(52)
 act('attack',0)
 assert.ok(!d.absorption)
})
test('Meredith · prazo vencido recusa e morte destrói inimigos',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(56)
 p.field[0].card.attack=1
 q.field[0]=at(55)
 q.field[1]=at(65)
 act('attack',0)
 d.absorption.until=0
 command(d,'enemy',{version:d.version,move:'resolve',to:0})
 assert.equal(d.state.players.enemy.field[0].life,2)
 d.state.players.enemy.field[1].life=0
 sweep(d.state)
 assert.ok(!d.state.players.player.field[0])
})
test('Morthymer evolui no terceiro turno próprio',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.field[0]=at(54)
 for(let i=1;i<=3;i++){
  act('endTurn')
  command(d,'enemy',{version:d.version,move:'endTurn'})
  assert.equal(d.state.players.player.field[0].card.id,cards[i===3?28:54].id)
 }
})

import {tokenTemplates} from './abilities.mjs'
test('Althea invoca Zephiros com INVESTIDA na posição escolhida',()=>{
 const {d,act}=setup(cards[35].name)
 act('summon',0)
 act('resolve',1)
 const u=d.state.players.player.field[2]
 assert.equal(u.card.name,'Zephiros')
 assert.ok(u.ready)
 assert.deepEqual([u.card.attack,u.card.defense,u.life],[2,1,2])
})
for(const id of [8,4])test('Entrada · '+cards[id].name,()=>{
 const {d,q,act}=setup(cards[id].name)
 q.field[0]=at(56)
 act('summon',0)
 act('resolve',0)
 assert.ok(d.state.players.enemy.field[0][id===8?'silenced':'stun'])
})
test('Jocasta protege as aliadas e a si mesma',()=>{
 const {d,p,act}=setup(cards[32].name)
 p.field[1]=at(56)
 act('summon',0)
 assert.ok(d.state.players.player.field.slice(0,2).every(u=>u.barrier))
})
test('Naga atinge dois alvos distintos sem repetir o primário',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(37)
 for(const i of [0,1,2]){q.field[i]=at(55+i);q.field[i].life=10}
 act('attack',0)
 act('resolve',0)
 act('resolve',0)
 assert.deepEqual(d.state.players.enemy.field.slice(0,3).map(u=>u.life),[7,7,7])
})
test('Liorah recupera uma carta própria banida',()=>{
 const {d,p,act}=setup(cards[16].name)
 p.banished=[at(56).card]
 act('summon',0)
 act('resolve',0)
 assert.equal(d.state.players.player.hand.at(-1).id,cards[56].id)
})
test('Garaelle reduz duas unidades inimigas distintas',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.field[0]=at(34)
 p.field[0].life=0
 q.field[0]=at(55)
 q.field[1]=at(56)
 sweep(d.state)
 nextTrigger(d.state)
 act('resolve',0)
 act('resolve',0)
 assert.ok(d.state.players.enemy.field.slice(0,2).every(u=>u.modifiers[0].attack===-2))
})

test('Meredith absorve uma vez por turno e volta no turno próprio',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 for(const i of [0,1]){
  p.field[i]=at(56)
  p.field[i].card.attack=1
 }
 q.field[0]=at(55)
 q.field[1]=at(65)
 act('attack',0)
 command(d,'enemy',{version:d.version,move:'resolve',to:0})
 command(d,'player',{version:d.version,move:'attack',from:1,to:0})
 assert.ok(!d.absorption)
 assert.equal(d.state.players.enemy.field[0].life,2)
 act('endTurn')
 const enemy=d.state.players.enemy
 enemy.field[0].card.attack=1
 d.state.players.player.field[0].card.defense=1
 command(d,'enemy',{version:d.version,move:'attack',from:0,to:0})
 assert.ok(d.absorption)
})

// Items outside the central library are synthetic fixtures only.
function extra(name){
 const card=catalog.find(c=>c.name===name)
 if(card)return {...prepareDeck({[card.id]:1})[0],instanceId:'extra-'+name}
 const effect={'Exordium':'equip','Coluna de Chamas':'column','Altar de Sacrifício':'altar'}[name]
 assert.ok(effect)
 return {name,id:'fixture-'+effect,instanceId:'extra-'+name,cost:4,effect,kind:effect==='altar'?'building':effect==='equip'?'item':'spell'}
}
test('Invocações internas não expandem o catálogo colecionável',()=>{
 assert.equal(tokenTemplates.size,5)
 for(const c of tokenTemplates.values()){
  assert.throws(()=>prepareDeck({[c.id]:1}))
  assert.ok(readFileSync('public/catalog/'+c.fieldImage+'.png').length>0)
 }
})
for(const [id,name] of [[8,'Garrastral'],[14,'Capitão da Melodia'],[17,'Paladino'],[29,'Tentáculo']]){
 test('Duas invocações · '+name,()=>{
  const {d,act}=setup(cards[id].name)
  act('summon',1)
  act('resolve',0)
  act('resolve',0)
  assert.deepEqual(d.state.players.player.field.slice(0,3).map(u=>u.card.name),[name,cards[id].name,name])
  if(id===29){
   act('endTurn')
   command(d,'enemy',{version:d.version,move:'endTurn'})
   act('resolve',0)
   assert.equal(d.state.players.player.field[3].card.name,name)
  }
 })
}
test('Coluna de Chamas atinge frente e retaguarda',()=>{
 const {d,p,q,act}=setup(cards[56].name)
 p.hand=[extra('Coluna de Chamas')]
 q.field[0]=at(55);q.field[0].life=8
 q.field[5]=at(56);q.field[5].life=8
 act('cast',0)
 const field=d.state.players.enemy.field
 assert.deepEqual([field[0].life,field[5].life],[4,6])
})
test('Curar II respeita Vida máxima',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.hand=[extra('Curar II')]
 p.field[0]=at(55);p.field[0].life=8
 act('cast',0)
 assert.equal(d.state.players.player.field[0].life,10)
})
test('Luz do Sol purifica uma condição por aliado',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.hand=[extra('Luz do Sol')]
 p.field[0]={...at(55),silenced:true,stun:true}
 p.field[1]={...at(56),sleep:true}
 act('cast',0)
 act('resolve',0)
 const f=d.state.players.player.field
 assert.ok(f[0].stun&&!f[0].silenced&&!f[1].sleep)
})
test('Exordium equipado fica suspenso durante silêncio',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.hand=[extra('Exordium')]
 p.field[0]=at(55)
 const base=p.field[0].card
 act('cast',0)
 const stats=()=>effectiveStats(d.state,'player',0)
 const u=d.state.players.player.field[0]
 assert.equal(stats().attack,base.attack+2)
 assert.equal(stats().defense,base.defense+1)
 silence(u)
 assert.equal(stats().attack,base.attack)
 purifyOne(u,{key:'silenced'})
 assert.equal(stats().attack,base.attack+2)
 u.life=0;sweep(d.state)
 assert.ok(d.state.players.player.graveyard.some(c=>c.name==='Exordium'))
})
test('Altar ativa na rodada seguinte, limita ganho e substitui o de Zyvia',()=>{
 const {d,p,act}=setup(cards[56].name)
 p.hand=[extra('Altar de Sacrifício')]
 act('cast',0)
 const owner=d.state.players.player
 function kill(i){owner.field[0]=at(i);owner.field[0].life=0;sweep(d.state)}
 kill(55)
 assert.ok(!owner.souls)
 d.state.round++
 kill(55);kill(56)
 assert.equal(owner.souls,1)
 d.state.active='enemy'
 kill(1)
 assert.equal(owner.souls,6)
})
test('Ferreiro encontra Exordium no próprio baralho',()=>{
 const {d,p,act}=setup(cards[30].name)
 p.deck.push(extra('Exordium'))
 act('summon',0);act('resolve',0)
 assert.equal(d.state.players.player.hand.at(-1).name,'Exordium')
})

test('Beta V6 · todas as habilidades centrais entram em jogo e resolvem as escolhas disponíveis',()=>{
 for(const id of Object.keys(abilities)){
  const deck=prepareDeck({[id]:8})
  const d=startDuel(deck,0,'V6')
  for(const side of ['player','enemy'])command(d,side,{move:'mulligan',indices:[],version:0})
  const p=d.state.players.player
  p.supplies=50
  const name=p.hand[0].name
  d.state.players.enemy.field[0]=at(56)
  p.field[1]=at(55)
  command(d,'player',{move:'summon',from:0,to:0,version:d.version})
  for(let i=0;d.state.pending||d.absorption;i++){
   assert.ok(i<20,name)
   const side=d.absorption?.side??d.state.pending?.side??d.state.active
   const v=view(d,side)
   assert.ok(v.pending?.choices.length,name)
   assert.equal(view(d,side==='player'?'enemy':'player').pending,undefined,name)
   command(d,side,{move:'resolve',to:0,version:d.version})
  }
  assert.ok(d.state.players.player.field[0],name)
 }
})

import {createLobby} from './lobby.mjs'
test('Absorção PvP dá três segundos ao defensor após a primeira entrega, sem renovar no polling',t=>{
 t.mock.timers.enable({apis:['Date'],now:10000})
 const {d,p,q}=setup(cards[56].name)
 p.field[0]=at(56);p.field[0].card.attack=3
 q.field[0]=at(55);q.field[1]=at(65);q.field[1].life=9
 const players=new Map(['player','enemy'].map(side=>[side,{side,id:side,duel:d,phase:'confirmed',match:'m',kind:'private',seen:Date.now()}]))
 const call=createLobby(Date.now,true,'V6',{players,sequence:0})
 const attacker=call('player',{action:'play',move:'attack',from:0,to:0,version:0,match:'m'})
 assert.equal(attacker.battle.absorbUntil,undefined)
 t.mock.timers.tick(3200)
 const first=call('enemy',{action:'status'}).battle
 assert.equal(first.absorbUntil,Date.now()+3000)
 t.mock.timers.tick(1500)
 assert.equal(call('enemy',{action:'status'}).battle.absorbUntil,first.absorbUntil)
 call('enemy',{action:'play',move:'resolve',to:0,version:first.version,match:'m'})
 assert.equal(d.state.players.enemy.field[1].life,6)
})
