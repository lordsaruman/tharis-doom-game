import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
const forge='ce1084510468f11044c26690d11cc06e8dafe23c'
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{maxBuffer:32e6})
const sha=b=>createHash('sha256').update(b).digest('hex')
// The two opaque frames cover the original flag. Paint below the cost orb, over the frame.
export function pennant(ctx,c,w,h,layer='all'){
 const tower=['Construção','Construcao'].includes(c.type)
 if(!tower&&!['Magia','Magias'].includes(c.type))return originalFlag(ctx,c,w,h,layer)
 if(layer==='background')return
 const items=flagInsignias(c)
 if(!items.length)return
 const x=w*(tower?.92:.943),top=h*(tower?.087:.058)
 const half=w*(tower?.046:.044),size=.073*w,step=.082*w
 const base=top+step*items.length+w*.008
 ctx.save()
 ctx.shadowColor='transparent'
 ctx.beginPath()
 // Leave the upper seam unstroked and follow the lower rim of the cost orb.
 const cx=w*(tower?.928:.949),cy=h*(tower?.044:.026)
 const rx=w*(tower?.069:.060),ry=h*(tower?.041:.030)
 const rim=px=>cy+ry*Math.sqrt(1-((px-cx)/rx)**2)
 ctx.moveTo(x+half,rim(x+half))
 ctx.lineTo(x+half,base)
 ctx.lineTo(x,base+.029*w)
 ctx.lineTo(x-half,base)
 ctx.lineTo(x-half,rim(x-half))
 ctx.strokeStyle='#e3b65f'
 ctx.lineWidth=w*.004
 ctx.stroke()
 ctx.ellipse(cx,cy,rx,ry,0,Math.acos((x-half-cx)/rx),Math.acos((x+half-cx)/rx),true)
 ctx.closePath()
 ctx.fillStyle='#15131b'
 ctx.fill()
 items.forEach((img,i)=>ctx.drawImage(img,x-size/2,top+w*.009+i*step,size,size))
 ctx.restore()
}
export async function withRenderer(manager,work){
const browser=await chromium.launch({channel:process.env.CI?undefined:'chrome'})
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 const files=new Map()
 const pins={
  "INSIGNIA LUZ.png": "defa157798591d0d8496189690aedc92ac7757fd1383aea4bfeba343c20f4aaf",
  "INSIGNIA NEUTRO.png": "a41c952537eb13f291bba4a1b54875b0c698bfd64d3e6301f925e5f97d32117c",
  "INSIGNIA SOMBRAS.png": "35db3a2d71ac2cb25c863e2337f9fbb78891db25b1eef6fc20338cdf5a7e0812",
  "assets/insignias/INSIGNIA-BAATOR.jfif.jpg": "21745da477d55656399e955605325cee0dbe2be3ebc1164f7f1180affde206d4",
  "assets/insignias/INSIGNIA-BALDURS.jpg": "2f15f5adf198936b71e9f1b94eefe78639794ff0c652f0c2aad1928cea479724",
  "assets/insignias/INSIGNIA-CARAS-GALADHON.jpg": "367379d27e101f6e532514d58233b2c764bd088978e0e48d3a876ed82c78f36f",
  "assets/insignias/INSIGNIA-CONSTRUÇAO.jpg": "c10d81081231ac4a0ebd3760577a424494ad9d491e45777a35dcb2bd7faa903f",
  "assets/insignias/INSIGNIA-KALASSIRIA.jpg": "c40f7e0ccdd466a0ad875608efe84d2942f47523bfe11f85fffe20391d442ec1",
  "assets/insignias/INSIGNIA-MAGIA.jpg": "9d2f231c048ecd9b164074254e9cbed996cfe6e9bd9cbdc95ac14585098a06d4",
  "assets/insignias/INSIGNIA-MOIRAS.jpg": "8a54dac3e57bd19dcadecea50ba9d55c1f7f6f026aafaeee87609608505c2ebd",
  "assets/insignias/INSIGNIA-MONTE-CELESTIA.jpg": "cf2a885d59054ae63bddbbfb337b7964f484f3b1ffe333198df6be0a1483638a",
  "assets/insignias/INSIGNIA-THAY.jpg": "11a4ccb35308bc72dd91f0bdf89b5ec8d74916cb16934f5272e897ec2714f96f",
  "assets/insignias/INSIGNIA-YALUGOTH.jpg": "2d82d259ddbcd27d8975d288b7698e378624f48c034162fdc7092b610d28a7eb"
}
 for(const [path,digest] of Object.entries(pins)){
  const data=git(manager,"show",forge+":"+path)
  if(sha(data)!==digest)throw Error(path)
  files.set(path,data)
 }
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url())
  const path=decodeURIComponent(url.pathname).replace(/^.*?\/(assets\/molduras\/)/,'/$1').slice(1)
  if(!files.has(path)&&!/^(index\.html|Molde Magias\.png|assets\/molduras\/[\w./-]+)$/.test(path)||path.includes('..'))return route.abort()
  if(!files.has(path))files.set(path,git(manager,'show',forge+':'+path))
  return route.fulfill({body:path==='index.html'?files.get(path).toString().replace('function drawInsigniaFlag(',pennant.toString().replace('function pennant(', 'function drawInsigniaFlag(')+';function originalFlag(').replace('function drawCard(canvas,c){','Object.assign(window,{drawCard,flagInsignias,INSIGNIA_FILES,INSIGNIA_DRAW_IMAGES,alignmentInsignias,magicFrame,constructionFrame,creatureFrame}); function drawCard(canvas,c){'):files.get(path),headers:{'access-control-allow-origin':'*'},contentType:path==='index.html'?'text/html; charset=utf-8':'image/'+path.split('.').pop()})
 })
 page.on('pageerror',e=>console.log(e.message.slice(0,100)))
 await page.goto('http://forge.invalid/index.html')

 await page.waitForFunction(()=>typeof drawCard==='function'&&magicFrame.naturalWidth&&constructionFrame.naturalWidth&&creatureFrame.naturalWidth&&
  Object.values(alignmentInsignias).every(img=>img.naturalWidth)&&
  Object.keys(INSIGNIA_FILES).every(k=>INSIGNIA_DRAW_IMAGES[k]?.naturalWidth))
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
   const count=[card.type,card.alignment,card.faction].filter(v=>v&&v!=='null').length-Number(card.type==='Criatura')
   if(flagInsignias(card).length!==count)throw Error('Insígnias incompletas em '+card.name)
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
