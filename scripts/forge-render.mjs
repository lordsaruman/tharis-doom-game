import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
const forge='ce1084510468f11044c26690d11cc06e8dafe23c'
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{maxBuffer:32e6})
const sha=b=>createHash('sha256').update(b).digest('hex')
export async function withRenderer(manager,work){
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
 return await work(async(c,image)=>{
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
  return {png,asset}
 })
}finally{await browser.close()}
}
