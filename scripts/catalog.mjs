// Run in a clean checkout. Only public fields and rendered canvases leave this process.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from '@playwright/test'
const [manager,library]=process.argv.slice(2)
const forge='ce1084510468f11044c26690d11cc06e8dafe23c'
const revision='074ca18d389751c74b87a2ada202710c1e616940'
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{maxBuffer:32e6})
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
assert(git(library,'rev-parse','HEAD').toString().trim()===revision&&!git(library,'status','--porcelain').length,'Library checkout')
const read=p=>readFileSync(library+'/'+p)
const sha=b=>createHash('sha256').update(b).digest('hex')
const index=JSON.parse(read('catalogo.json'))
assert(index.format==='tharis-library-catalog'&&index.version===1,'catalog')
const cards=[],seen=new Set()
const browser=await chromium.launch({channel:process.env.CI?undefined:'chrome'})
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 const files=new Map()
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url())
  const path=decodeURIComponent(url.pathname).replace(/^.*?\/(assets\/molduras\/)/,'/$1').slice(1)
  if(!/^(index\.html|Molde Magias\.png|assets\/molduras\/[\w./-]+)$/.test(path)||path.includes('..'))return route.abort()
  if(!files.has(path))files.set(path,git(manager,'show',forge+':'+path))
  return route.fulfill({body:path==='index.html'?files.get(path).toString().replace('function drawCard(canvas,c){','Object.assign(window,{drawCard,magicFrame,constructionFrame,creatureFrame}); function drawCard(canvas,c){'):files.get(path),headers:{'access-control-allow-origin':'*'},contentType:path==='index.html'?'text/html; charset=utf-8':'image/'+path.split('.').pop()})
 })
 page.on('pageerror',e=>console.log(e.message.slice(0,100)))
 await page.goto('http://forge.invalid/index.html')

 await page.waitForFunction(()=>typeof drawCard==='function'&&magicFrame.naturalWidth&&constructionFrame.naturalWidth&&creatureFrame.naturalWidth)
 mkdirSync('public/catalog',{recursive:true})
 for(const row of index.cards){
  if(row.status!=='approved')continue
  const id=row.id
  assert(/^[\w-]+$/.test(id)&&!seen.has(id)&&row.path==='cartas/'+id+'.tharis.json','ID')
  seen.add(id)
  const raw=read(row.path),draft=JSON.parse(raw),c=draft.libraryCard
  assert(draft.format==='tharis-forge-card'&&draft.version===1&&draft.id===id&&draft.data.libraryCardId===id&&c.id===id&&(!c.approvalStatus||c.approvalStatus==='approved'),id)
  assert(/^artes\/[a-f0-9]{64}\.(jpg|png)$/.test(c.imageAsset),id)
  const art=read(c.imageAsset)
  assert(sha(art)===c.imageAsset.slice(6,70),id)
  const image='data:image/'+(c.imageAsset.endsWith('jpg')?'jpeg':'png')+';base64,'+art.toString('base64')
  const output=await page.evaluate(async card=>{
   const canvas=document.createElement('canvas')
   canvas.width=388;canvas.height=772
   const ctx=canvas.getContext('2d'),original=ctx.drawImage
   let painted=false
   ctx.drawImage=function(img,...rest){
    original.call(this,img,...rest)
    if(img.src===card.image)painted=true
   }
   drawCard(canvas,card)
   for(let i=0;i<120&&!painted;i++)await new Promise(resolve=>setTimeout(resolve,25))
   if(!painted)throw Error(card.name)
   return canvas.toDataURL('image/png')
  },{...c,image})
  const png=Buffer.from(output.split(',')[1],'base64'),asset=sha(png)
  writeFileSync('public/catalog/'+asset+'.png',png)
  const card={id,asset,version:sha(raw)}
  for(const key of ['name','type','rarity','faction','cost','effect','flavor','alignment','life','power','defense']){
   const v=c[key]
   card[key]=typeof v==='number'||typeof v==='string'&&v!=='null'?String(v):''
  }
  cards.push(card)
 }
 writeFileSync('public/catalog/index.json',JSON.stringify({revision,cards}))
 console.log(revision,cards.length)
}finally{await browser.close()}
