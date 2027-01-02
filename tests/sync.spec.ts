import {test,expect} from '@playwright/test'
import {project} from '../scripts/sync-library.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const initial=JSON.parse(readFileSync('public/catalog/index.json','utf8'))
const png=readFileSync('public/catalog/'+initial.cards[0].asset+'.png')
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex')
function fixture(){
 const id='editor'
 const row={id,path:'cartas/'+id+'.tharis.json',status:'approved'}
 const index={format:'tharis-library-catalog',version:1,cards:[row]}
 const card={id,name:'Inicial',collectionName:' Aurora ',imageAsset:'artes/'+digest(png)+'.png',secret:'private'}
 const envelope={format:'tharis-forge-card',version:1,id,data:{libraryCardId:id},libraryCard:card}
 let paints=0
 const run=(previous=initial)=>project('f'.repeat(40),previous,async(path:string)=>{
  if(path.startsWith('artes/'))return png
  return Buffer.from(JSON.stringify(path==='catalogo.json'?index:envelope))
 },async work=>work(async()=>{paints++;return {png,asset:digest(png)}}),()=>{})
 return {run,index,row,card,paints:()=>paints}
}
test('Inclusão, edição, reutilização e revogação pela Forja',async()=>{
 const f=fixture()
 const a=await f.run()
 expect(a.cards).toHaveLength(1)
 expect(a.cards[0].collectionName).toBe('Aurora')

 expect(a.cards[0].name).toBe('Inicial')
 expect(JSON.stringify(a)).not.toContain('private')
 await f.run(a)
 expect(f.paints()).toBe(1)
 f.card.name='Atualizada'
 f.card.collectionName=''
 const b=await f.run(a)
 expect(b.cards[0].collectionName).toBeUndefined()
 expect(b.cards[0].name).toBe('Atualizada')
 expect(b.cards[0].version).not.toBe(a.cards[0].version)
 f.row.status='revoked'
 expect((await f.run(b)).cards).toHaveLength(0)
})
test('Publicação inconsistente não substitui o acervo',async()=>{
 const f=fixture()
 f.index.cards.push(f.row)
 await expect(f.run()).rejects.toThrow()
 f.index.cards.pop()
 f.card.imageAsset='artes/'+'0'.repeat(64)+'.png'
 await expect(f.run()).rejects.toThrow()
 expect(f.paints()).toBe(0)
})
test('Biblioteca aberta acompanha novas revisões',async({page})=>{
 let manifest=initial
 await page.route('**/catalog/index.json',r=>r.fulfill({json:manifest}))
 await page.goto('/')
 await page.getByText('Explorar demonstração').click()
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click()
 await expect(page.locator('.books button')).toHaveCount(initial.cards.length)
 manifest={revision:'a'.repeat(40),cards:[{...initial.cards[0],name:'Edição publicada',version:'1'.repeat(64)}]}
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await expect(page.locator('.facts h2')).toHaveText('Edição publicada')
 manifest={revision:'b'.repeat(40),cards:[]}
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await expect(page.locator('.books button')).toHaveCount(0)
})

test('Beta protegida envia a sessão apenas ao catálogo local',async({page,baseURL})=>{
 await page.context().addCookies([{name:'preview_session',value:'fixture',url:baseURL!}])
 let session=false
 await page.route('**/catalog/index.json',async r=>{
  session=(await r.request().allHeaders()).cookie?.includes('preview_session=fixture')??false
  await r.fulfill({json:initial})
 })
 await page.goto('/')
 await page.getByText('Explorar demonstração').click()
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click()
 await expect(page.locator('.books button')).toHaveCount(initial.cards.length)
 expect(session).toBe(true)
})
