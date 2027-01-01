import test from 'node:test'
import assert from 'node:assert/strict'
import {transition} from '../api/duels.mjs'
test('partidas em instâncias distintas, concorrência e estado privado',async()=>{
 let row={version:0},writes=0
 const db={readLobby:async()=>row,writeLobby:async(v,value)=>{
  if(v!==row.version)throw Error('PATCH Firestore 409')
  row={version:v+1,value};writes++
 }}
 const call=(uid,action,data={})=>transition(db,uid,{session:uid.repeat(64),deck:0,action,...data})
 const a=await call('a','create')
 const b=await call('b','join',{code:a.code})
 const match=b.match
 assert.equal(b.invite,a.code)
 assert.equal(b.isHost,false)
 assert.equal(a.isHost,true)
 await assert.rejects(call('a','confirm',{match,changeDeck:true,deck:99999}))
 assert.equal((await call('a','status')).ready,false)
 await Promise.all(['a','b'].map(u=>call(u,'confirm',{match,changeDeck:true,deck:u==='a'?1:0})))
 const p=await call('a','status')
 assert.equal(p.deck,1)
 assert.equal(p.invite,undefined)
 assert.equal(p.battle.hand.length,3)
 assert.equal(p.battle.other.hand,undefined)
 const n=writes
 assert.equal(await call('a','status',{known:p.battle.version,match}),null)
 assert.equal(n,writes)
 await Promise.all(['a','b'].map(u=>call(u,'play',{move:'mulligan',indices:[],version:0,match})))
 assert.equal((await call('b','status')).battle.version,2)
 await call('a','leave')
 const solo=await call('a','solo',{bot:0})
 assert.ok(solo.battle)
 assert.equal((await call('b','status')).phase,'idle')
})
