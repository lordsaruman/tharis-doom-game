import {createHash} from 'node:crypto'
import {readFileSync,existsSync,mkdirSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {withRenderer} from './forge-render.mjs'

const repo='lordsaruman/tharis-doom-library'
const ref='https://api.github.com/repos/'+repo+'/git/ref/heads/preview/library-v1'
const hash=b=>createHash('sha256').update(b).digest('hex')
const valid=ok=>{if(!ok)throw Error('Publicação inválida')}
const fields='name type trait rarity faction cost effect flavor alignment life power defense'.split(' ')
async function read(url){
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Library HTTP '+r.status)
 return Buffer.from(await r.arrayBuffer())
}
export async function gallery(c,get){
 if(c.renderVersion===undefined)return
 valid(c.renderVersion==='td-card-v1'&&/^artes\/[a-f0-9]{64}\.png$/.test(c.galleryImageAsset))
 const png=await get(c.galleryImageAsset),asset=hash(png)
 valid(asset===c.galleryImageAsset.slice(6,70)&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&png.readUInt32BE(16)===388&&png.readUInt32BE(20)===772)
 return {png,asset}
}
export async function project(revision,previous,get,render,save){
 valid(/^[a-f0-9]{40}$/.test(revision))
 const index=JSON.parse(await get('catalogo.json'))
 valid(index.format==='tharis-library-catalog'&&index.version===1&&Array.isArray(index.cards))
 const seen=new Set(),old=new Map(previous.cards.map(c=>[c.id,c]))
 const approved=index.cards.filter(row=>{
  valid(typeof row.id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(row.id)&&!seen.has(row.id)&&typeof row.status==='string')
  seen.add(row.id)
  if(row.status!=='approved')return false
  valid(row.path==='cartas/'+row.id+'.tharis.json')
  return true
 })
 const cards=[],changes=[]
 for(let i=0;i<approved.length;i+=5){
  const batch=approved.slice(i,i+5)
  const buffers=await Promise.all(batch.map(row=>get(row.path)))
  for(const [j,raw] of buffers.entries()){
   const id=batch[j].id,version=hash(raw),known=old.get(id)
   if(known&&(known.version===version||known.version===hash(raw.toString().replace(/\r?\n/g,'\r\n')))){cards.push(known);continue}
   const draft=JSON.parse(raw),c=draft.libraryCard
   valid(draft.format==='tharis-forge-card'&&draft.version===1&&draft.id===id&&draft.data?.libraryCardId===id&&c?.id===id)
   if(c.approvalStatus&&c.approvalStatus!=='approved')continue
   valid(typeof c.name==='string'&&c.name.trim()&&(c.renderVersion==='td-card-v1'||/^artes\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(c.imageAsset)))
   const card={id,version}
   if(c.type==='Magias'&&c.quickMagic===true)card.quickMagic=true
  if(c.deckFocus){
    const {x,y,zoom}=c.deckFocus
    if([x,y,zoom].every(Number.isFinite)&&x>=0&&x<=100&&y>=0&&y<=100&&zoom>=100&&zoom<=400)
     card.deckFocus={x,y,zoom}
   }
   for(const key of fields)card[key]=['string','number'].includes(typeof c[key])&&c[key]!=='null'?String(c[key]):''
   const collection=c.collectionName??draft.data?.['Coleção']
   if(typeof collection==='string'&&collection.trim())card.collectionName=collection.trim().normalize('NFC')
   cards.push(card)
   const published=await gallery(c,get)
   if(published){
    save(published.asset,published.png)
    card.asset=published.asset
   }else changes.push({card,c})
  }
 }
 if(changes.length)await render(async paint=>{
  for(const {card,c} of changes){
   const art=await get(c.imageAsset)
   valid(hash(art)===c.imageAsset.slice(6,70))
   const mime=c.imageAsset.split('.').pop().replace('jpg','jpeg')
   const {png,asset}=await paint(c,'data:image/'+mime+';base64,'+art.toString('base64'))
   valid(hash(png)===asset&&png.readUInt32BE(16)===388&&png.readUInt32BE(20)===772)
   save(asset,png)
   card.asset=asset
  }
 })
 return {revision,cards}
}

export function liveCatalog(root,source=read){
 const dir=join(root,'node_modules','.tharis-library-insignias-v3')
 const manifest=join(dir,'index.json')
 const bundled=JSON.parse(readFileSync(join(root,'public/catalog/index.json')))
 const image=asset=>join(dir,asset+'.png')
 let current=bundled,checking,lastCheck=0,problem=false
 try{
  const cached=JSON.parse(readFileSync(manifest))
  valid(/^[a-f0-9]{40}$/.test(cached.revision)&&cached.cards.every(c=>/^[a-f0-9]{64}$/.test(c.asset)&&
   (existsSync(image(c.asset))||existsSync(join(root,'public/catalog',c.asset+'.png')))))
  current=cached
 }catch{}
 async function update(){
  const head=JSON.parse(await source(ref)).object.sha
  valid(/^[a-f0-9]{40}$/.test(head))
  if(head!==current.revision){
   mkdirSync(dir,{recursive:true})
   const base='https://raw.githubusercontent.com/'+repo+'/'+head+'/'
   const next=head===bundled.revision?bundled:await project(head,current,p=>source(base+p),
    work=>withRenderer(join(root,'..'),work),(asset,png)=>writeFileSync(image(asset),png))
   writeFileSync(manifest+'.tmp',JSON.stringify(next))
   renameSync(manifest+'.tmp',manifest)
   current=next
  }
  problem=false
 }
 return async function middleware(req,res,next){
  const path=req.url.split('?')[0]
  if(req.method!=='GET')return next()
  const match=/^\/catalog\/([a-f0-9]{64})\.png$/.exec(path)
  if(match&&current.cards.some(c=>c.asset===match[1])&&existsSync(image(match[1]))){
   res.setHeader('Content-Type','image/png')
   return res.end(readFileSync(image(match[1])))
  }
  if(path!=='/catalog/index.json')return next()
  if(!checking&&Date.now()-lastCheck>=110000){
   lastCheck=Date.now()
   checking=update().catch(e=>{problem=true;console.warn('Library:',e.message)}).finally(()=>{checking=undefined})
  }
  if(checking)await Promise.race([checking,new Promise(resolve=>setTimeout(resolve,1500))])
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify({...current,stale:problem,pending:!!checking}))
 }
}
