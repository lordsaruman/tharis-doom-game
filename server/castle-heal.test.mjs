import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareDeck,startDuel,command,view} from './battle.mjs'
import {practiceAction} from './practice-ai.mjs'
import {hurtCastle,healCastle} from './castle.mjs'
const id='8b87769d-9a09-49fc-b2f6-2e94e318a827'
function duel(){
 const deck=prepareDeck({[id]:12}),d=startDuel(deck,deck,'V6')
 for(const side of ['player','enemy'])command(d,side,{move:'mulligan',indices:[],version:d.version})
 for(let n=0;n<20&&d.state.players.player.supplies<9;n++)
  command(d,d.state.active,{move:'endTurn',version:d.version})
 return d
}
for(const solo of [false,true])test('Elyndra · '+(solo?'PvE':'PvP'),()=>{
 const d=duel(),play=(side,move)=>command(d,side,{...move,version:d.version})
 play('player',{move:'summon',from:0,to:0})
 assert.equal(view(d,'enemy').self.castle.life,40)
 play('player',{move:'endTurn'})
 const before=view(d,'enemy')
 const move=solo?practiceAction(before):{move:'summon',from:0,to:0}
 assert.equal(move.move,'summon')
 play('enemy',move)
 for(const side of ['enemy','player']){
  const v=view(d,side)
  assert.equal(v.self.castle.life,side==='enemy'?50:40)
  assert.equal(v.self.castle.runes.filter(r=>r.broken).length,1)
  const healing=v.events.filter(e=>e.type==='CASTLE_HEALED')
  assert.equal(healing.length,1)
  assert.equal(healing[0].amount,10)
  assert.equal(healing[0].own,side==='enemy')
 }
})
test('Cura parcial, Domo e castelo destruído',()=>{
 const d=duel(),s=d.state
 hurtCastle(s,'player',3)
 s.players.enemy.castle.dome=true
 command(d,'player',{move:'guardHand',mode:'Sentinela',from:0,version:d.version})
 assert.equal(s.players.player.castle.life,47)
 assert.equal(view(d,'player').self.castle.life,50)
 assert.equal(view(d,'player').other.castle.life,50)
 assert.equal(view(d,'player').events.at(-1).amount,3)
 hurtCastle(d.state,'player',50)
 assert.equal(healCastle(d.state,'player',10),0)
})
