import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chromium} from '@playwright/test'
// Read-only Forge snapshot; never crop the gallery render to imitate a field card.
const [library,pe]=process.argv.slice(2)
const root='public/field/'
const {cards}=JSON.parse(fs.readFileSync('public/catalog/index.json'))
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage()
 fs.mkdirSync(root,{recursive:true})
 const frame=execFileSync('git',['-C',pe,'cat-file','blob','220cecb94791827711470c81e34afc235cbe021b'])
 fs.writeFileSync(root+'frame.webp',frame)
 const map={}
 for(const {id,asset} of cards){
  const {libraryCard:c,data}=JSON.parse(fs.readFileSync(library+'/cartas/'+id+'.tharis.json'))
  if(!c.fieldImageAsset&&c.creationMode==='ready')continue
  const file=c.fieldImageAsset||c.imageAsset
  if(!/^artes\/[a-f0-9]{64}\.(png|webp|jpg|jpeg)$/.test(file)||c.id!==id)throw Error(id)
  let bytes=fs.readFileSync(library+'/'+file)
  if(createHash('sha256').update(bytes).digest('hex')!==file.slice(6,70))throw Error(id)
  if(!c.fieldImageAsset){
   // Forja renderFieldImage defaults and approval dimensions.
   const output=await page.evaluate(async ({src,unit,settings})=>{
    const img=new Image();img.src=src;await img.decode()
    const canvas=document.createElement('canvas'),w=canvas.width=unit?320:480,h=canvas.height=unit?637:480
    const {zoom=100,x=0,y=0}=settings||{}
    const scale=Math.max(w/img.width,h/img.height)*zoom/100
    const a=img.width*scale,b=img.height*scale
    canvas.getContext('2d').drawImage(img,(w-a)*(x+100)/200,(h-b)*(y+100)/200,a,b)
    return canvas.toDataURL('image/webp',.86).split(',')[1]
   },{src:'data:image/png;base64,'+bytes.toString('base64'),unit:c.type==='Criatura',settings:data.fieldAppearance})
   bytes=Buffer.from(output,'base64')
  }
  const name=createHash('sha256').update(bytes).digest('hex')+'.'+(c.fieldImageAsset?file.split('.').pop():'webp')
  fs.writeFileSync(root+name,bytes)
  map[asset]=name
 }
 fs.writeFileSync('src/fieldAssets.json',JSON.stringify(map,null,2)+'\n')
 console.log(Object.keys(map).length)
}finally{await browser.close()}
