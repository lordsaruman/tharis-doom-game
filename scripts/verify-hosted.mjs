import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {reader} from '../api/catalog.mjs'
const snapshot=JSON.parse(readFileSync('public/catalog/index.json'))
test('Catálogo inicial, atualização, revogação e falha de integridade',async t=>{
 t.mock.timers.enable({apis:['Date'],now:1000})
 let head=snapshot.revision
 const png=Buffer.concat([readFileSync('public/catalog/'+snapshot.cards[0].asset+'.png'),Buffer.from('test')])
 const asset=createHash('sha256').update(png).digest('hex')
 const id=snapshot.cards[0].id
 const row={id,status:'approved',path:'cartas/'+id+'.tharis.json'}
 const c={id,name:'Atualizada',renderVersion:'td-card-v1',galleryImageAsset:'artes/'+asset+'.png'}
 const load=reader(async url=>{
  if(url.includes('api.github.com'))return JSON.stringify({object:{sha:head}})
  if(url.endsWith('catalogo.json'))return JSON.stringify({format:'tharis-library-catalog',version:1,cards:[row]})
  if(url.endsWith(row.path))return Buffer.from(JSON.stringify({format:'tharis-forge-card',version:1,id,data:{libraryCardId:id},libraryCard:c}))
  return png
 })
 assert.equal((await load()).cards.length,snapshot.cards.length)
 head='b'.repeat(40)
 t.mock.timers.tick(120000)
 const updated=await load()
 assert.equal(updated.cards[0].sourceRevision,head)
 assert.equal(updated.cards[0].name,c.name)
 assert.equal(updated.cards[0].battlePending,true)
 head='c'.repeat(40)
 t.mock.timers.tick(120000)
 c.galleryImageAsset='artes/'+'0'.repeat(64)+'.png'
 await assert.rejects(load())
 row.status='revoked'
 assert.equal((await load()).cards.length,0)
})
