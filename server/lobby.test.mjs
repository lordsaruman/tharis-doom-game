import test from 'node:test'
import assert from 'node:assert/strict'
import {createLobby} from './lobby.mjs'

function fixture(){
 let time=0
 const transition=createLobby(()=>time)
 return {tick:n=>time+=n, act:(id,action='status',opts={})=>transition(id,{action,deck:1,...opts})}
}

test('fila FIFO, recusa, confirmação e isolamento',()=>{
 const {act}=fixture()
 const a=act('a','queue')
 const b=act('b','queue')
 act('c','queue')
 act('b','leave')
 assert.equal(act('c').opponent,a.alias)
 assert.throws(()=>act('a','confirm',b))
 const match=act('a').match
 act('a','confirm',{match})
 assert.equal(act('c').ready,false)
 assert.equal(act('c','confirm',{match}).phase,'confirmed')
 assert.equal(act('a').phase,'confirmed')
 assert.equal(act('a').opponent,act('c').alias)
 assert.equal(act('z').match,undefined)
 act('a','leave')
 assert.equal(act('c').phase,'idle')
})

test('sala comporta somente o anfitrião e um convidado',()=>{
 const {act}=fixture()
 assert.throws(()=>act('a','create',{deck:-1}))
 const {code}=act('a','create')
 assert.match(code,/^[A-Z2-9]{6}$/)
 assert.throws(()=>act('a','join',{code}))
 assert.throws(()=>act('b','join',{code:'000000'}))
 const joined=act('b','join',{code,deck:3})
 assert.equal(joined.code,undefined)
 assert.equal(joined.deck,3)
 assert.equal(act('a').deck,1)
 assert.throws(()=>act('c','join',{code}))
 act('b','leave')
 assert.equal(act('a').phase,'idle')
})

test('timeout devolve apenas quem confirmou à fila e expira presença',()=>{
 const {act,tick}=fixture()
 act('a','queue')
 const {match}=act('b','queue')
 act('b','confirm',{match})
 tick(30000)
 assert.equal(act('a').phase,'idle')
 assert.equal(act('b').phase,'queue')
 const {code}=act('c','create')
 tick(45000)
 assert.throws(()=>act('a','join',{code}))
 assert.equal(act('b').phase,'idle')
})
test('duelo completo com mãos privadas, turno, ataque e versão',()=>{
 const act=createLobby(Date.now,true)
 const call=(id,action='status',extra={})=>act(id,{action,deck:0,...extra})
 const {code}=call('a','create')
 const {match}=call('b','join',{code,deck:1})
 call('a','confirm',{match});call('b','confirm',{match})
 const game=id=>call(id).battle
 const play=(id,move,from,to)=>call(id,'play',{match,move,from,to,version:game(id).version})
 assert.equal(game('a').other.hand,undefined)
 assert.equal(game('a').self.deck,undefined)
 assert.equal(game('a').hand.length,3)
 assert.equal(game('b').hand.length,3)
 for(const id of ['a','b'])call(id,'play',{match,move:'mulligan',indices:[],version:0})
 assert.throws(()=>play('b','endTurn'))
 assert.throws(()=>call('a','play',{match,move:'endTurn',version:-1}))
 let hit=false
 while(!game('a').result){
  assert.ok(game('a').round<150)
  const id=game('a').turn?'a':'b',g=game(id)
  if(g.pending){play(id,'resolve',undefined,0);continue}
  if(!g.self.field[0]&&!g.self.blockPlay){
   const index=g.hand.findIndex(c=>c.cost<=g.self.supplies)
   if(index>=0)play(id,'summon',index,0)
  }else if(g.self.field[0].ready&&(hit||!g.other.field[0])&&g.other.castle.target){play(id,'siege',0)}else if(g.other.field[0]?.target&&g.self.field[0].ready){
   play(id,'attack',0,0)
   hit=true
  }
  if(game(id).response){
   play(id==='a'?'b':'a','passResponse')
   play(id,'passResponse')
  }
  for(let attempts=0;game('a').pending||game('b').pending;attempts++){
   assert.ok(attempts<40)
   play(game('a').pending?'a':'b','resolve',undefined,0)
  }
  if(!game(id).result)play(id,'endTurn')
 }
 assert.ok(hit)
 assert.ok([game('b').self,game('b').other].some(p=>p.castle.life===0))
 assert.throws(()=>play('a','endTurn'))
})
test('baralho personalizado usa somente cartas do catálogo e oculta a lista',()=>{
 const act=createLobby(Date.now,true)
 const entries={'05b81775-efe6-4404-81fe-12c8372e553e':2}
 assert.throws(()=>act('bad',{action:'create',deck:9999,entries:{inventada:1}}))
 assert.throws(()=>act('bad',{action:'create',deck:9999,entries:{}}))
 const {code}=act('a',{action:'create',deck:9999,entries})
 const {match}=act('b',{action:'join',code,deck:1,nickname:'Luna'})
 act('b',{action:'confirm',match})
 const a=act('a',{action:'confirm',match})
 assert.equal(a.battle.hand.length,2)
 assert.ok(a.battle.hand.every(c=>c.id===Object.keys(entries)[0]))
 assert.match(a.opponent,/Convidado Luna/)
 const b=act('b',{action:'status'})
 assert.equal(b.battle.other.count,2)
 assert.equal(b.battle.other.hand,undefined)
 assert.equal(b.entries,undefined)
})
