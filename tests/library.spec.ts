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
 await expect(tiles).toHaveCount(8)
 await page.locator('.books img').evaluateAll(imgs=>Promise.all(imgs.map(i=>(i as HTMLImageElement).decode())))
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
 await expect(tiles).toHaveCount(8)
 await page.getByRole('button',{name:'Lista',exact:true}).click()
 await expect(page.locator('.listing button')).toHaveCount(8)
 await page.getByRole('button',{name:'Grade',exact:true}).click()
 await page.getByRole('button',{name:'Próxima',exact:true}).click()
 await expect(page.locator('.pages')).toContainText('2 / 9')
 await page.locator('.pages button').filter({hasText:/^1$/}).click()
 await expect(page.locator('.pages [aria-current]')).toHaveText('1')
 await page.getByLabel('Buscar carta').fill('sono')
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
