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
  const n=await page.locator('.fpack strong').first().innerText()
  expect(names.delete(n)).toBeTruthy()
  await expect(page.locator('.samples')).toHaveText('Cartas de '+n)
  await expect(page.locator('.sampleList button').first()).toContainText(cards.find((c:any)=>c.faction===n).name)
  if(!i)await page.screenshot({path:'captures/shop-'+info.project.name+'.png'})
  await page.locator('.nextPack').click()
 }
 await page.locator('.prevPack').click()
 await page.locator('.fpack').nth(1).click()
 await expect(page.locator('.fpack').nth(1)).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'Loja'})).toBeHidden()
})

