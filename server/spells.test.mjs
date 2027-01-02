import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startDuel as openDuel,view,command,prepareDeck} from './battle.mjs'
import {cast,choices} from './spells.mjs'
import {checkCastles,damage,sweep} from './castle.mjs'
import {effectiveStats} from './arena-engine.mjs'
// Existing tests exercise post-opening/legacy snapshots.
const startDuel=(a,b,board)=>openDuel(a,b,board,'legacy')
const registry=JSON.parse(readFileSync('src/battleCards.json'))
const id=key=>Object.keys(registry).find(k=>registry[k].effect===key)
function fixture(){
 const d=startDuel(0,1),s=d.state,p=s.players.player,q=s.players.enemy
 p.supplies=q.supplies=100
 const play=(move,from,to,mode)=>command(d,d.state.active,{version:d.version,move,from,to,mode})
 let n=0
 const unit=(life=6,extra={})=>({life,ready:true,card:{name:'Teste',kind:'creature',attack:4,defense:2,life,cost:2,instanceId:'unit'+n++,...extra}})
 const spell=key=>({...prepareDeck({[id(key)]:1})[0],instanceId:key+n++})
 function use(key,to=0,die=10){
  p.hand=[spell(key)]
  cast(s,'player',{move:'cast',from:0,to},()=>die)
 }
 const resolve=to=>cast(s,'player',{move:'resolve',to})
 return {s,p,q,d,play,unit,use,resolve,spell}
}
test('50 PV, sem limite de rodadas, destruição e empate',()=>{
 const {d,p,q,unit,play}=fixture()
 assert.equal(q.castle.life,50);assert.equal(d.state.maxRounds,null)
 p.field[0]=unit(5,{attack:7});q.castle.life=7
 play('siege',0)
 assert.equal(view(d,'player').result,'Vitória')
 d.state.players.player.castle.life=0
 checkCastles(d.state)
 assert.equal(view(d,'enemy').result,'Empate')
})
test('guarnição: Sentinela, Protetor, Vingador e ATIRADOR',()=>{
 for(const mode of ['Sentinela','Protetor','Vingador','ATIRADOR']){
  const {p,q,d,unit,play}=fixture()
  p.field[0]=unit(6,{traits:[mode]});q.field[10]=unit();q.guard=mode==='ATIRADOR'?'Vingador':mode
  if(mode==='Sentinela'){assert.throws(()=>play('siege',0));play('attack',0,10);continue}
  play('siege',0)
  assert.equal(d.state.players.enemy.castle.life,mode==='Protetor'?48:46)
  assert.equal(d.state.players.player.field[0].life,mode==='Vingador'?4:6)
 }
})
test('guarnecer, trocar modo e sair consomem ação',()=>{
 const {p,d,unit,play}=fixture()
 p.field[1]=unit()
 play('guardField',1,0,'Sentinela')
 assert.throws(()=>play('guardMode',10,0,'Protetor'))
 play('endTurn');play('endTurn');play('guardMode',10,0,'Vingador')
 assert.throws(()=>play('deploy',10,0))
 play('endTurn');play('endTurn');play('deploy',10,0)
 assert.equal(d.state.players.player.field[0].ready,false)
})
test('Domo protege até o próximo turno do lançador',()=>{
 const {p,q,d,unit,play,use}=fixture()
 use('dome');q.field[0]=unit();play('endTurn');play('siege',0)
 assert.equal(d.state.players.player.castle.life,50)
 play('endTurn');assert.ok(!d.state.players.player.castle.dome)
})
test('Barreira, Protetores e Escudo de Lâminas',()=>{
 const {p,s,d,unit,play,use}=fixture()
 p.field[0]=unit();p.field[1]=unit();p.field[5]=unit()
 use('barrier');use('protect');use('blades')
 assert.equal(effectiveStats(s,'player',0).defense,4)
 assert.equal(damage(s,'player',p.field[0],0),0)
 assert.equal(damage(s,'player',p.field[0],5),0)
 assert.equal(damage(s,'player',p.field[0],1),1)
 assert.ok(!p.field[5].shieldUntil)
 play('endTurn');play('endTurn')
 assert.ok(!d.state.players.player.field[1].shieldUntil)
 assert.equal(effectiveStats(d.state,'player',0).defense,4)
})
test('Forte e Santuário ativam na próxima rodada, aplicam bônus e respeitam dois espaços',()=>{
 const {p,q,d,play,unit,use,spell}=fixture()
 p.field[0]=unit();q.field[0]=unit(9,{alignment:'Sombra'})
 use('fort');use('sanctuary')
 assert.equal(effectiveStats(d.state,'player',0).defense,2)
 p.hand=[spell('fort')];assert.throws(()=>play('cast',0,0))
 play('endTurn');play('endTurn')
 assert.equal(effectiveStats(d.state,'player',0).defense,3)
 play('attack',0,0)
 assert.equal(d.state.players.enemy.field[0].life,2)
})
test('Raio, Tempestade e Castigo Divino separam dano de destruição',()=>{
 const {p,q,unit,use}=fixture()
 q.field[0]=unit();q.field[1]={...unit(),barrier:true};q.field[2]={...unit(),shadows:true}
 use('ray');assert.equal(q.field[0].life,4)
 use('storm');assert.deepEqual(q.field.slice(0,3).map(u=>u.life),[1,6,3])
 use('fort');p.field[0]={...unit(),barrier:true};use('judgment')
 assert.equal(p.buildings.length,0);assert.ok([...p.field,...q.field].every(u=>!u))
})
test('Magia Perfurante permanece e só o primeiro alvo retalia',()=>{
 const {p,q,unit,use,d,play}=fixture()
 p.field[0]=unit();q.field[0]=unit();q.field[5]=unit()
 use('pierce');play('attack',0,0)
 assert.equal(d.state.players.player.field[0].life,4)
 assert.ok(d.state.players.player.field[0].pierce)
 assert.equal(d.state.players.enemy.field[5].life,2)
})
test('Sono usa o orçamento de Vida, despertar gasta ação e a escolha é privada',()=>{
 const {s,d,q,use,unit,resolve,play}=fixture()
 q.field[0]=unit(3);q.field[1]=unit(4)
 use('sleep',0,6)
 assert.equal(view(d,'enemy').pending,undefined)
 assert.throws(()=>play('endTurn'));resolve(0);assert.equal(s.pending,undefined)
 play('endTurn');assert.equal(d.state.players.enemy.field[0].ready,false)
 play('wake',1,0)
 assert.ok(d.state.players.enemy.field[0].ready);assert.ok(!d.state.players.enemy.field[1].ready)
})
test('Explosão exige vizinhos ortogonais, Resgate limpa atordoamento',()=>{
 const {s,p,q,unit,use,play,d}=fixture()
 q.field[4]=unit();q.field[5]=unit()
 assert.equal(choices(s,'player','blast').length,0)
 q.field[9]=unit();use('blast')
 assert.ok(q.field[9].stun&&q.field[4].stun)
 p.field[0]={...unit(),stun:true}
 use('rescue');assert.ok(!p.field[0].stun)
 play('endTurn');assert.ok(!d.state.players.enemy.field[4].ready)
 play('endTurn');play('endTurn');assert.ok(d.state.players.enemy.field[4].ready)
})
test('Doppelganger respeita custo e libera ao morrer',()=>{
 const {s,p,q,unit,use}=fixture()
 q.field[0]=unit(5,{cost:7});assert.equal(choices(s,'player','copy').length,0)
 q.field[1]=unit();use('copy')
 assert.ok(q.field[1].captive);p.field[0].life=0;sweep(s);assert.ok(!q.field[1].captive)
 assert.equal(p.graveyard.at(-1).effect,'copy')
})
test('Animar os Mortos ocupa até dois espaços e cria Esqueletos 2/1/1',()=>{
 const {p,use,resolve}=fixture()
 use('dead');resolve(0)
 for(const u of p.field.slice(0,2))assert.deepEqual([u.card.attack,u.card.defense,u.life,u.ready],[2,1,1,false])
})
test('Absorver Conhecimento não revela a busca ao adversário',()=>{
 const {d,p,use,spell,resolve}=fixture()
 p.deck.push(spell('ray'));use('knowledge')
 assert.equal(view(d,'player').pending.choices.length,1);assert.ok(!view(d,'enemy').pending)
 resolve(0);assert.equal(p.deck[0].effect,'ray')
})
test('Interceder falha em 7, destrói em 8 e compra em 10',()=>{
 const {s,p,q,use,resolve,unit}=fixture()
 q.field[0]=unit()
 use('intercede',0,7);assert.ok(!s.pending)
 use('intercede',0,8);resolve(0);assert.equal(q.field[0],null)
 use('intercede');resolve(0);assert.equal(p.hand.length,1)
})
test('Calamidade indisponível e comando inválido sem gasto',()=>{
 assert.throws(()=>prepareDeck({[id('calamity')]:1}))
 const {d,p,spell,play}=fixture()
 p.hand=[spell('ray')]
 const before=structuredClone(d)
 assert.throws(()=>play('cast',0,0));assert.throws(()=>play('summon',0,1))
 assert.deepEqual(d,before)
})

import {enterField} from './castle.mjs'
test('Escudo Divino restaura a barreira e Barreira Mágica é consumida primeiro',()=>{
 const {p,q,unit,use,play,d}=fixture()
 q.field[0]=enterField({...unit().card,traits:['ESCUDO DIVINO','BARREIRA MAGICA']},'enemy')
 use('ray')
 assert.ok(q.field[0].barrier&&!q.field[0].magicBarrier)
 use('ray')
 assert.ok(!q.field[0].barrier)
 p.supplies=1
 play('endTurn')
 assert.ok(d.state.players.enemy.field[0].barrier)
})
test('Demolição envia a construção ao cemitério de seu dono',()=>{
 const {q,spell,use,resolve}=fixture()
 const card=spell('fort')
 q.buildings.push({card,activeRound:1})
 use('intercede',0,8)
 resolve(0)
 assert.equal(q.graveyard.at(-1),card)
})

test('V6 sincroniza oito casas livres e preserva o tabuleiro de controle',()=>{
 const d=startDuel(0,1,'V6')
 const slots=[0,1,3,4,5,6,8,9]
 for(const side of ['player','enemy']){
  const {board}=view(d,side)
  assert.deepEqual(board.slots,slots)
  assert.equal(board.quick,2)
  assert.deepEqual(choices(d.state,side,'dead').map(o=>o.i),slots)
 }
 assert.equal(view(startDuel(0,1,'classic'),'player').board.slots.length,10)
 assert.throws(()=>startDuel(0,1,'V7'))
})
test('V6 impede invasão do centro por invocação, movimento, saída, cópia e fichas',()=>{
 const d=startDuel(0,1,'V6'),s=d.state,p=s.players.player,q=s.players.enemy
 const {unit}=fixture()
 p.supplies=10
 p.hand=[unit().card]
 p.field[0]=unit()
 p.field[10]=unit()
 q.field[0]=unit()
 for(const to of [2,7])for(const move of ['summon','move','deploy','swap']){
  assert.throws(()=>command(d,'player',{move,version:0,from:0,to}))
  assert.equal(d.version,0)
 }
 assert.equal(choices(s,'player','copy').length,7)
 for(const i of p.board.slots)p.field[i]=unit()
 for(const effect of ['dead','second','copy'])assert.deepEqual(choices(s,'player',effect),[])
})
test('V6 mantém a coluna de proteção e a distância através do centro',()=>{
 const d=startDuel(0,1,'V6'),s=d.state,q=s.players.enemy
 const {unit}=fixture()
 for(const i of [1,3,8])q.field[i]=unit()
 assert.deepEqual(choices(s,'player','blast').map(o=>[o.i,o.j]),[[3,8]])
 assert.equal(view(d,'player').other.field[8].target,false)
 q.field[3]=null
 assert.equal(view(d,'player').other.field[8].target,true)
})

function responseFixture(){
 const d=startDuel(0,1,'V6'),{unit,spell}=fixture()
 const {player:p,enemy:q}=d.state.players
 p.field[0]=unit(2);q.field[0]=unit(7)
 const quick=effect=>({...spell(effect),quickMagic:true})
 const play=(side,move,from,to)=>command(d,side,{move,from,to,version:d.version})
 return {d,p,q,quick,play}
}
test('preparação gratuita e secreta, sem pausa sem saldo, mantém preparada',()=>{
 const {d,p,q,quick,play}=responseFixture()
 p.hand=[quick('barrier')];p.supplies=0
 assert.throws(()=>play('player','cast',0,0))
 play('player','prepare',0,1)
 assert.deepEqual(view(d,'enemy').other.quick,[null,{hidden:true}])
 play('player','attack',0,0)
 assert.throws(()=>play('player','passResponse'))
 assert.ok(!d.state.response)
 assert.throws(()=>play('player','activate',1,0))
 assert.ok(d.state.players.player.quick[1])

 assert.equal(d.state.players.enemy.field[0].life,3)
})
test('FIFO, resolução automática após última ativação, alvo invalidado sem reembolso e ataque cancelado',()=>{
 const {d,p,q,quick,play}=responseFixture()
 p.quick[1]=quick('barrier');q.quick[0]=quick('ray')
 p.supplies=q.supplies=5
 play('player','siege',0)
 play('enemy','activate',0,0)
 play('player','activate',1,0)
 assert.ok(!d.state.response)
 assert.equal(d.state.players.player.field[0],null)
 assert.equal(d.state.players.player.supplies,2)
 assert.equal(d.state.players.enemy.castle.life,50)
 assert.match(d.last,/sem alvo.*cancelado/)
})
test('perda do alvo primário consome a ação, sem redirecionar',()=>{
 const {d,p,q,quick,play}=responseFixture()
 p.quick[0]=quick('ray');p.supplies=3;q.field[0].life=1
 play('player','attack',0,0)
 assert.equal(d.state.response.priority,'player')
 play('player','activate',0,0)
 assert.equal(d.state.players.player.field[0].ready,false)
 assert.equal(d.state.players.enemy.castle.life,50)
 assert.ok(!d.state.response)
})

test('sem rápidas, ataque e cerco resolvem no mesmo comando',()=>{
 for(const move of ['attack','siege']){
  const {d,play}=responseFixture()
  play('player',move,0,0)
  assert.ok(!d.state.response)
  const enemy=d.state.players.enemy
  if(move==='attack')assert.equal(enemy.field[0].life,3)
  else assert.ok(enemy.castle.life<50)
  assert.ok(!view(d,'player').events.some(e=>e.type==='RESPONSE_PASS'))
 }
})
test('defensor com resposta legal pode passar, atacante ainda pode responder',()=>{
 const {d,p,q,quick,play}=responseFixture()
 p.quick[0]=quick('barrier');q.quick[0]=quick('ray')
 p.supplies=q.supplies=5
 play('player','attack',0,0)
 assert.equal(d.state.response.priority,'enemy')
 play('enemy','passResponse')
 assert.equal(d.state.response.priority,'player')
 play('player','passResponse')
 assert.ok(!d.state.response)
})

test('rápida sem alvo não interrompe cerco e permanece preparada',()=>{
 const {d,p,q,quick,play}=responseFixture()
 q.field[0]=null
 p.quick[0]=quick('ray');p.supplies=5
 play('player','siege',0)
 assert.ok(!d.state.response)
 assert.ok(d.state.players.player.quick[0])
 assert.ok(d.state.players.enemy.castle.life<50)
})

test('Curar II custa 2, restaura quatro de Vida e respeita o máximo efetivo',()=>{
 const {p,q,unit,use,s}=fixture()
 p.field[0]=unit(10);p.field[0].life=2
 q.field[0]=unit(9)
 assert.equal(choices(s,'player','heal4').length,1)
 use('heal4')
 assert.equal(p.field[0].life,6)
 assert.equal(p.supplies,98)
 p.field[0].modifiers=[{life:-2}]
 use('heal4')
 assert.equal(p.field[0].life,8)
 assert.equal(q.field[0].life,9)
})
test('Luz do Sol purifica uma condição por aliado distinto e cobra uma única vez',()=>{
 const {s,p,q,unit,use,resolve}=fixture()
 p.field[0]={...unit(),stun:true,sleep:true,ready:false}
 p.field[1]={...unit(),modifiers:[{attack:-1},{defense:1}]}
 q.field[0]={...unit(),sleep:true}
 use('sun')
 assert.equal(p.field[0].stun,undefined)
 assert.ok(p.field[0].sleep&&!p.field[0].ready)
 const second=choices(s,'player',s.pending.effect)
 assert.deepEqual(second.map(x=>x.i),[1,undefined])
 assert.throws(()=>resolve(2))
 resolve(0)
 assert.deepEqual(p.field[1].modifiers,[{defense:1}])
 assert.equal(p.supplies,97)
 assert.equal(p.graveyard.length,1)
 assert.equal(s.pending,undefined)
 assert.ok(q.field[0].sleep)
})
test('Luz do Sol permite encerrar após o primeiro aliado e não consome sem alvo',()=>{
 const {s,p,unit,use,resolve}=fixture()
 assert.throws(()=>use('sun'))
 assert.equal(p.supplies,100)
 p.field[0]={...unit(),stun:true,spent:true,ready:false}
 p.field[1]={...unit(),sleep:true}
 use('sun')
 resolve(1)
 assert.equal(p.field[0].ready,false)
 assert.ok(p.field[1].sleep)
 use('sun')
 assert.equal(s.pending,undefined)
})
