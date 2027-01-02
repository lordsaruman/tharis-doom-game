// Run against the pinned clean checkouts. The publication adapter only writes to memory.
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [manager,library]=process.argv.slice(2)
if(!manager||!library)throw Error('node scripts/verify-forge.mjs <manager> <library>')
const {publishVerified}=await import(pathToFileURL(join(manager,'library-integration','session.mjs')))
const {hydrateAssets}=await import(pathToFileURL(join(manager,'library-integration','assets.mjs')))
import {project} from '../scripts/sync-library.mjs'
import {withRenderer} from '../scripts/forge-render.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>fs.readFileSync(join(library,p)),base=JSON.parse(fs.readFileSync('public/catalog/index.json'))
const writes=new Map(),files=p=>writes.get(p)??read(p)
const adapter={snapshot:()=>({catalog:JSON.parse(files('catalogo.json')),head:base.revision}),
commit:({files})=>{for(const f of files)writes.set(f.path,f.content?Buffer.from(f.content):Buffer.from(f.base64,'base64'));return 'a'.repeat(40)},
readPublished:id=>JSON.parse(files('cartas/'+id+'.tharis.json')),readAsset:files}
await withRenderer(manager,async render=>{
const blank={id:'fixture',name:'Sem arte',type:'Criatura',rarity:'Bronze',creatureFrame:'approved-v1'}
const {png}=await render(blank,'')
const galleryImage='data:image/png;base64,'+png.toString('base64')
await publishVerified(adapter,{data:{libraryCardId:blank.id}},{...blank,galleryImage,renderVersion:'td-card-v1'},{approved:true})
const check=await project('b'.repeat(40),base,files,()=>assert.fail('redraw'),(_,b)=>assert(b.equals(png)))
assert.equal(check.cards.length,base.cards.length+1)
writes.clear()
for(const card of base.cards){
 const draft=await hydrateAssets(JSON.parse(read('cartas/'+card.id+'.tharis.json')),read)
 const c=draft.libraryCard
 const {png,asset}=await render(c,c.image)
 assert.equal(asset,card.asset)
 if(['Raio de Gelo','Forte Radiante','Acólita da Abnegação','Sono'].includes(card.name)){
 const galleryImage='data:image/png;base64,'+png.toString('base64')
 const out=await publishVerified(adapter,draft,{...c,galleryImage,renderVersion:'td-card-v1'},{approved:true})
 assert.equal(out.card.galleryImage,galleryImage)
 console.log(card.name,out.card.renderVersion)
 }
}
})
let saved=0
const result=await project('a'.repeat(40),base,files,()=>assert.fail('redraw'),(hash,png)=>{saved++;assert(fs.readFileSync('public/catalog/'+hash+'.png').equals(png))})
assert.equal(saved,4);assert.equal(result.cards.length,base.cards.length);console.log('PASS',saved)
