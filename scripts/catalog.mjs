// Run in a clean checkout. Only public fields and rendered canvases leave this process.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {withRenderer} from './forge-render.mjs'
import {gallery} from './sync-library.mjs'
const [manager,library]=process.argv.slice(2)
const revision='8193fd2d9826737f0a4f31dfc5d71b71f8b9f5ff'
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{maxBuffer:32e6})
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
assert(git(library,'rev-parse','HEAD').toString().trim()===revision&&!git(library,'status','--porcelain').length,'Library checkout')
const read=p=>readFileSync(library+'/'+p)
const sha=b=>createHash('sha256').update(b).digest('hex')
const index=JSON.parse(read('catalogo.json'))
assert(index.format==='tharis-library-catalog'&&index.version===1,'catalog')
const cards=[],seen=new Set()
await withRenderer(manager,async render=>{
 mkdirSync('public/catalog',{recursive:true})
 for(const row of index.cards){
  if(row.status!=='approved')continue
  const id=row.id
  assert(/^[\w-]+$/.test(id)&&!seen.has(id)&&row.path==='cartas/'+id+'.tharis.json','ID')
  seen.add(id)
  const raw=read(row.path),draft=JSON.parse(raw),c=draft.libraryCard
  assert(draft.format==='tharis-forge-card'&&draft.version===1&&draft.id===id&&draft.data.libraryCardId===id&&c.id===id&&(!c.approvalStatus||c.approvalStatus==='approved'),id)
  let output=await gallery(c,read)
  if(!output){
  assert(/^artes\/[a-f0-9]{64}\.(jpg|png)$/.test(c.imageAsset),id)
  const art=read(c.imageAsset)
  assert(sha(art)===c.imageAsset.slice(6,70),id)
  const image='data:image/'+(c.imageAsset.endsWith('jpg')?'jpeg':'png')+';base64,'+art.toString('base64')
  output=await render(c,image)
  }
  const {png,asset}=output
  writeFileSync('public/catalog/'+asset+'.png',png)
  const card={id,asset,version:sha(raw)}
  for(const key of ['name','type','trait','rarity','faction','cost','effect','flavor','alignment','life','power','defense']){
   const v=c[key]
   card[key]=typeof v==='number'||typeof v==='string'&&v!=='null'?String(v):''
  }
  const collection=c.collectionName??draft.data?.['Coleção']
   if(typeof collection==='string'&&collection.trim())card.collectionName=collection.trim().normalize('NFC')
  if(c.type==='Magias'&&c.quickMagic===true)card.quickMagic=true
  if(c.deckFocus)card.deckFocus=c.deckFocus
  cards.push(card)
 }
 writeFileSync('public/catalog/index.json',JSON.stringify({revision,cards}))
 console.log(revision,cards.length)
})
