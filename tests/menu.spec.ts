import {test,expect} from '@playwright/test'
test('menu, focus and artwork',async({page},info)=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('/')
 await expect(page.locator('nav button')).toHaveCount(8)
 await expect(page.locator('footer button')).toHaveCount(3)
 await expect.poll(()=>page.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0))).toBe(true)
 for(const n of ['Jogar','Campanha','Coleção','Baralhos','Loja','Ranking','Missões','Social','Pacotes','Recompensas','Biblioteca']){
  const b=page.getByRole('button',{name:n,exact:true})
  await b.focus()
  if(info.project.name==='mobile')await b.tap()
  else await b.press('Enter')
  await expect(page.getByRole('dialog',{name:n,exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(b).toBeFocused()
 }
 await expect(page.locator('.animated .flag')).toHaveCount(2)
 await page.evaluate(()=>scrollTo(0,0))
 const play=page.getByRole('button',{name:'Jogar'})
 await play.hover()
 await expect(play.locator('.hover')).toHaveCSS('opacity','1')
 await page.mouse.down()
 await expect(play.locator('.pressionado')).toHaveCSS('opacity','1')
 await page.mouse.up()
 await expect(play.locator('.selecionado')).toHaveCSS('opacity','1')
 await page.keyboard.press('Escape')
 await page.mouse.move(0,0)
 await play.evaluate(b=>b.blur())
 await expect(play.locator('.normal')).toHaveCSS('opacity','1')
 await page.screenshot({path:'captures/'+info.project.name+'.png',fullPage:true})
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('.animated .flag')).toHaveCount(0)
 for(let i=0;i<2;i++)await page.getByText('Simular progresso').click()
 await expect(page.getByText('Concluído')).toBeDisabled()
 for(const width of [320,390,768,1151,1440,1920]){
  await page.setViewportSize({width,height:900})
  expect(await page.evaluate(()=>{
   const boxes=[...document.querySelectorAll('header,.scene,nav,aside,footer')].map(e=>e.getBoundingClientRect())
   return document.documentElement.scrollWidth<=innerWidth&&boxes.every((a,i)=>boxes.slice(i+1).every(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1))
  }),String(width)).toBeTruthy()
 }
 expect(errors).toEqual([])
})


