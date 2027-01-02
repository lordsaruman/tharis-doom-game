import {test,expect} from '@playwright/test'
import {decode,revision,quantities} from '../src/catalog'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('public/catalog/index.json','utf8'))
test('Acervo publicado e integridade',()=>{
 expect(decode(data).map(c=>c.id)).toEqual(data.cards.map((c:{id:string})=>c.id))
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
 await page.locator('.books button:nth-child(-n+12) img').evaluateAll(imgs=>Promise.all(imgs.map(i=>(i as HTMLImageElement).decode())))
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
 await strip.scrollIntoViewIfNeeded()
 await expect(tiles.first()).toBeInViewport({ratio:.99})
 if(info.project.name==='mobile')await page.screenshot({path:'captures/library-mobile-grid.png'})
 const center=await tiles.first().boundingBox()
 const large=await page.locator('.inspect-card img').boundingBox()
 expect(large!.width).toBeGreaterThan(2*center!.width)
 const lower=await tiles.nth(1).boundingBox()
 expect(lower!.x).toBeCloseTo(center!.x,0)
 expect(lower!.y).toBeGreaterThan(center!.y+center!.height)
 await expect(tiles.nth(info.project.name==='desktop'?11:5)).toBeInViewport({ratio:.99})
 expect(large!.width/large!.height).toBeCloseTo(388/772,2)
 if(info.project.name==='desktop'){
  expect(center!.width).toBeGreaterThan(110)
  expect((await tiles.nth(2).boundingBox())!.x-center!.x-center!.width).toBeLessThan(16)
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
 await expect(tiles.nth(2)).toBeFocused()
 await tiles.nth(2).press('ArrowDown')
 await expect(tiles.nth(3)).toBeFocused()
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
 const a={...data.cards[0],id:'a',type:'Criatura',alignment:'Luz',faction:'Thay'}
 const b={...a,id:'b'}
 const deck={name:'Teste',entries:{a:1}}
 const owned={a:1,b:1}
 expect(check(deck,b,[a,b],owned)).toBe('')
 expect(check(deck,{...b,battlePending:true},[a,b],owned)).toContain('indisponível')
 expect(check(deck,data.cards.find((c:{name:string})=>c.name==='Calamidade'),[a,b],owned)).toContain('Calamidade')
 expect(check(deck,a,[a,b],owned)).toContain('cópia')
 expect(check(deck,b,[b],owned)).toContain('Revise')
 expect(check(deck,{...b,alignment:'Sombra'},[a,b],owned)).toContain('Luz')
 expect(check(deck,{...b,faction:'Baator'},[a,b],owned)).toContain('facção')
})

test('Prévia, seleção fixa e ampliação da carta',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/')
 await page.getByText('Explorar demonstração').click()
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click()
 const tiles=page.locator('.books button')
 const name=async(i:number)=>(await tiles.nth(i).locator('img').getAttribute('alt'))!
 const title=page.locator('.facts h2')
 const side=page.locator('.inspect-card'),full=page.locator('.full-card')
 const desktop=info.project.name==='desktop'
 if(desktop){
  await tiles.nth(2).hover()
  await expect(title).toHaveText(await name(2))
  await expect(tiles.nth(2)).toHaveAttribute('aria-pressed','false')
 }
 await tiles.nth(1).click()
 if(desktop)await tiles.nth(4).hover()
 await expect(title).toHaveText(await name(1))
 await expect(tiles.nth(1)).toHaveAttribute('aria-pressed','true')
 await tiles.nth(2).click()
 await expect(title).toHaveText(await name(2))
 await expect(page.locator('.books button[aria-pressed=true]')).toHaveCount(1)
 const checkTilt=async(target:typeof side)=>{
  const img=target.locator('img')
  await target.hover({position:{x:12,y:15}})
  await expect.poll(()=>img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)).toBeGreaterThan(.02)
  await target.hover({position:{x:(await target.boundingBox())!.width-12,y:15}})
  await expect.poll(()=>img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)).toBeLessThan(-.02)
  await expect(img).toBeInViewport({ratio:.999})
  await page.mouse.move(2,2)
  await expect.poll(()=>img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).isIdentity)).toBe(true)
 }
 if(desktop)await checkTilt(side)
 await side.click()
 await expect(full).toBeVisible()
 await expect(full.locator('img')).toHaveAttribute('alt',await name(2))
 await expect(page.locator('.card-viewer')).toHaveCSS('height',page.viewportSize()!.height+'px')
 if(desktop)await checkTilt(full)
 await page.screenshot({path:'captures/library-full-'+info.project.name+'.png'})
 await page.keyboard.press('Escape')
 await expect(full).toBeHidden()
 await expect(side).toBeFocused()
 await expect(title).toHaveText(await name(2))
 await page.emulateMedia({reducedMotion:'reduce'})
 await side.click()
 await full.hover({position:{x:15,y:10}})
 await expect(full.locator('img')).toHaveCSS('transform','none')
 await page.locator('.exit-viewer').click()
 await expect(full).toBeHidden()
 await side.click()
 await page.mouse.click(4,4)
 await expect(full).toBeHidden()
 await expect(side).toBeVisible()
})

test('Biblioteca ocupa a janela e mantém controles livres',async({page},info)=>{
 await page.goto('/')
 await page.getByText('Explorar demonstração').click()
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click()
 await expect(page.locator('.inspect-card')).toBeVisible()
 const desktop=info.project.name==='desktop'
 const sizes=desktop?[[1857,880],[1366,768],[1024,768],[2560,1080]]:[[320,640],[390,844],[820,1100]]
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height})
  const result=await page.locator('.royal').evaluate(root=>{
   const rect=root.getBoundingClientRect()
   const overflow=Array.from(root.querySelectorAll('.rail,.tabs,.search,.facts,.inspect')).filter(el=>el.scrollWidth>el.clientWidth+1)
   const buttons=Array.from(root.querySelectorAll('.tabs button,.actions button'))
   const light=buttons.filter(el=>getComputedStyle(el).backgroundColor.match(/rgba?\((?:2[0-5]\d|1[5-9]\d),/))
   const blocked=Array.from(root.querySelectorAll('.corner-books')).some(el=>{
    const box=el.getBoundingClientRect()
    if(!box.width)return false
    const limit=box.top+box.height*.12
    return getComputedStyle(el).pointerEvents!=='none'||Array.from(root.querySelectorAll('.reset,.actions button,.notice,.scroll-gold')).some(item=>{
     const r=item.getBoundingClientRect()
     return r.bottom>limit&&r.right>box.left&&r.left<box.right
    })
   })
   return {width:Math.round(rect.width),overflow:overflow.length,light:light.length,blocked}
  })
  expect(result,String(width)).toEqual({width,overflow:0,light:0,blocked:false})
  if(width===1857)await page.screenshot({path:'captures/library-wide.png'})
 }
 const longest=decode(data).sort((a,b)=>(b.effect+b.flavor).length-(a.effect+a.flavor).length)[0]
 await page.getByLabel('Buscar carta').fill(longest.name)
 await expect(page.locator('.facts h2')).toHaveText(longest.name)
 await expect(page.locator('.rules')).toHaveText(longest.effect)
 const copy=page.locator('.facts .copy')
 await copy.evaluate(el=>{el.scrollTop=el.scrollHeight})
 await expect.poll(()=>copy.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(2)
})
