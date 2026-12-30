import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
test('oito facções da loja',async({page},info)=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((b:HTMLButtonElement)=>b.click())
 await page.locator('nav button[aria-label="Loja"]').click()
 const cards=JSON.parse(readFileSync('public/catalog/index.json','utf8')).cards
 const names=new Set(cards.map((c:any)=>c.faction).filter(Boolean))
 expect(names.size).toBe(8)
 await expect(page.locator('.fpack:visible')).toHaveCount(info.project.name==='mobile'?2:6)
 for(let i=0;i<8;i++){
  const n=info.project.name==='desktop'?await page.locator('.tileArt').first().evaluate((img:HTMLImageElement)=>img.alt):await page.locator('.fpack strong').first().innerText()
  expect(names.delete(n)).toBeTruthy()
  if(info.project.name==='desktop'){
   await expect(page.locator('.shopOffer')).toHaveCount(4)
   await expect(page.locator('.sampleList')).toHaveCount(0)
   await page.locator('.tileArt').evaluateAll(images=>Promise.all(images.map(img=>(img as HTMLImageElement).decode())))
   await page.getByRole('button',{name:'Ver cartas de '+n,exact:true}).click()
   const modal=page.getByRole('dialog',{name:'Cartas de '+n})
   await expect(modal).toBeVisible()
   await expect(modal.locator('figcaption')).toHaveText(cards.filter((c:any)=>c.faction===n).map((c:any)=>c.name))
   if(n==='Monte Celéstia')await page.screenshot({path:'captures/shop-cards.png'})
   if(i%2)await page.keyboard.press('Escape')
   else await modal.getByRole('button',{name:'Fechar cartas'}).click()
   await expect(page.locator('.fpack').first()).toBeFocused()
  }else{
  await expect(page.locator('.samples')).toHaveText('Cartas de '+n)
  await expect(page.locator('.sampleList button').first()).toContainText(cards.find((c:any)=>c.faction===n).name)
  }
  if(!i)await page.screenshot({path:'captures/shop-'+info.project.name+'.png'})
  await page.locator('.nextPack').click()
 }
 await page.locator('.prevPack').click()
 await page.locator('.fpack').nth(1).click()
 await expect(page.locator('.fpack').nth(1)).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('Escape')
 if(info.project.name==='desktop')await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'Loja'})).toBeHidden()
})


test('perfil único e proporção do catálogo no desktop',async({page},info)=>{
 test.skip(info.project.name!=='desktop')
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).click()
 const profile=await page.locator('.profile').innerHTML()
 await page.locator('nav button[aria-label="Loja"]').click()
 await expect(page.locator('.profile')).toHaveCount(1)
 expect(await page.locator('dialog .profile').innerHTML()).toEqual(profile)
 for(const [width,height] of [[1366,768],[1920,1080],[1280,960]]){
  await page.setViewportSize({width,height})
  await expect(page.locator('dialog.shop')).toHaveCSS('height',height+'px')
  await expect(page.locator('dialog.shop')).toHaveCSS('width',width+'px')
  await expect(page.locator('.tileArt:visible')).toHaveCount(6)
 }
})

test('recursos compartilhados e molduras da loja desktop',async({page},info)=>{
 test.skip(info.project.name!=='desktop')
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).click()
 const bar=page.locator('.resources')
 const original=await bar.innerHTML()
 for(const i of [0,1]){
  await page.locator('nav button[aria-label="Loja"]').click()
  await expect(page.locator('dialog .resources')).toHaveCount(1)
  expect(await bar.innerHTML()).toEqual(original)
  await expect(bar.locator('button:visible')).toHaveCount(2)
  await bar.locator('button').nth(i).click()
  await expect(page.getByRole('dialog',{name:'Recursos'})).toBeVisible()
  await page.keyboard.press('Escape')
 }
 await page.locator('nav button[aria-label="Loja"]').click()
 await expect(page.locator('.shopOffer').first()).toBeVisible()
 for(const [width,height] of [[1366,768],[1440,900],[1920,1080]]){
  await page.setViewportSize({width,height})
  const offers=page.locator('.shopOffer img')
  await expect(offers).toHaveCount(4)
  expect(await offers.evaluateAll(async images=>Promise.all(images.map(async (node,i)=>{
   const img=node as HTMLImageElement
   await img.decode()
   const frame=img.parentElement!.getBoundingClientRect(), sheet=img.getBoundingClientRect()
   return img.naturalWidth===1024 && img.naturalHeight===1536 && frame.width>0 &&
    Math.abs(sheet.height/4-frame.height)<1 && Math.abs(sheet.top+i*frame.height-frame.top)<1
  })))).toEqual([true,true,true,true])
  const pack=page.locator('.fpack').first()
  const image=pack.locator('.tileArt')
  await image.evaluate(img=>(img as HTMLImageElement).decode())
  await expect(image).toHaveCSS('object-fit','contain')
  expect(await image.evaluate((img:HTMLImageElement)=>img.naturalWidth/img.naturalHeight)).toBeCloseTo(240/410,2)
  if(width===1920)await page.screenshot({path:'captures/shop-1920.png'})
 }
})
