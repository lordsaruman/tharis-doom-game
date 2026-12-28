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
