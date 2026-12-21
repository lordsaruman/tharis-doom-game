import {test,expect} from '@playwright/test'
import {decode,revision,quantities} from '../src/catalog'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('public/catalog/index.json','utf8'))
test('Acervo publicado e integridade',()=>{
 expect(decode(data)).toHaveLength(72)
 expect(()=>decode({revision,cards:[data.cards[0],data.cards[0]]})).toThrow()
 expect(quantities([{card_id:'x',quantity:-1}])).toBeUndefined()
 expect(quantities([{card_id:'x',quantity:2}])?.x).toBe(2)
})
test('Biblioteca Real',async({page},info)=>{
 await page.goto('/')
 await page.getByText('Explorar demonstração').click()
 const enter=()=>page.getByRole('button',{name:'Biblioteca',exact:true}).click()
 await enter()
 const tiles=page.locator('.books button')
 await expect(tiles).toHaveCount(data.cards.length)
 await page.locator('.books button:nth-child(-n+3) img').evaluateAll(imgs=>Promise.all(imgs.map(i=>(i as HTMLImageElement).decode())))
 expect(await page.locator('.library').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true)
 const geometry=await tiles.first().locator('img').evaluate(e=>e.clientWidth/e.clientHeight)
 expect(geometry).toBeCloseTo(388/772,1)
 await page.screenshot({path:'captures/library-'+info.project.name+'.png'})
 if(info.project.name==='desktop'){
  await page.setViewportSize({width:1672,height:941})
  await expect(page.locator('.royal')).toHaveCSS('width','1672px')
  await page.screenshot({path:'captures/library-matrix.png'})
 }else{
  await page.locator('.rail summary').click()
 }
 await page.getByLabel('Custo mínimo').fill('10')
 await expect(tiles.first()).toBeVisible()
 await page.getByText('Limpar Filtros').click()
 await expect(tiles).toHaveCount(data.cards.length)
 await page.getByRole('button',{name:'Lista',exact:true}).click()
 await expect(page.locator('.listing button')).toHaveCount(data.cards.length)
 await page.getByRole('button',{name:'Grade',exact:true}).click()
 const strip=page.locator('.books')
 await expect(page.locator('.pages')).toHaveCount(0)
 const center=await tiles.first().boundingBox()
 const large=await page.locator('.folio img').boundingBox()
 expect(large!.width).toBeGreaterThan(center!.width)
 expect(large!.width/large!.height).toBeCloseTo(388/772,2)
 if(info.project.name==='desktop'){
  expect(center!.width).toBeGreaterThan(230)
  expect((await tiles.nth(1).boundingBox())!.x-center!.x-center!.width).toBeLessThan(16)
  await strip.hover()
  await page.mouse.wheel(0,240)
  await expect.poll(()=>strip.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0)
 }
 await page.getByRole('slider',{name:'Rolar acervo'}).press('End')
 await expect(tiles.last()).toBeInViewport()
 await tiles.last().click()
 await expect(page.locator('.inspect h2')).toHaveText((await tiles.last().locator('img').getAttribute('alt'))!)
 await strip.press('Home')
 await expect(tiles.first()).toBeFocused()
 await tiles.first().press('ArrowRight')
 await expect(tiles.nth(1)).toBeFocused()
 await strip.press('End')
 await expect(tiles.last()).toBeFocused()
 await page.getByLabel('Buscar carta').fill('sono')
 await expect(strip).toHaveJSProperty('scrollLeft',0)
 await expect(page.locator('.inspect h2')).toHaveText('Sono')
 await expect(page.getByText('Adquirir · sem oferta')).toBeDisabled()
 await page.getByText('Voltar ao menu').click()
 await expect(page.locator('.royal')).toHaveCount(0)
 await page.route('**/catalog/index.json',r=>r.abort())
 await enter()
 await expect(page.locator('.royal [role=status]')).toContainText('cache')
 await page.route('**/catalog/index.json',r=>r.fulfill({json:{revision,cards:[]}}))
 await page.getByText('Atualizar',{exact:true}).click()
 await expect(tiles).toHaveCount(0)
})
import {check} from '../src/decks'
test('Propriedade, revogação, facção e alinhamento',()=>{
 const a={...data.cards[0],id:'a',alignment:'Luz',faction:'Thay'}
 const b={...a,id:'b'}
 const deck={name:'Teste',entries:{a:1}}
 const owned={a:1,b:1}
 expect(check(deck,b,[a,b],owned)).toBe('')
 expect(check(deck,a,[a,b],owned)).toContain('cópia')
 expect(check(deck,b,[b],owned)).toContain('Revise')
 expect(check(deck,{...b,alignment:'Sombra'},[a,b],owned)).toContain('Luz')
 expect(check(deck,{...b,faction:'Baator'},[a,b],owned)).toContain('facção')
})
