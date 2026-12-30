import {test,expect} from '@playwright/test'
test('menu, focus and artwork',async({page},info)=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 await expect(page.locator('nav button')).toHaveCount(8)
 await expect(page.locator('nav button').nth(2)).toHaveAccessibleName('Biblioteca')
 await expect(page.getByRole('button',{name:'Coleção',exact:true})).toHaveCount(0)
 await expect(page.locator('footer').getByRole('button',{name:'Biblioteca'})).toHaveCount(0)
 await expect(page.locator('footer button')).toHaveCount(2)
 await expect.poll(()=>page.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0))).toBe(true)
 for(const n of ['PvP','PvE','Biblioteca','Baralhos','Loja','Ranking','Missões','Social','Pacotes','Recompensas']){
  const b=page.getByRole('button',{name:n,exact:true})
  await b.focus()
  if(info.project.name==='mobile')await b.tap()
  else await b.press('Enter')
  await expect(page.getByRole('dialog',{name:n,exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(b).toBeFocused()
 }
 await expect(page.locator('.vista')).toBeVisible()
 await expect(page.locator('video')).toHaveCount(0)
 await page.getByRole('button',{name:'Animação'}).click()
 await expect(page.locator('.loop.playing')).toHaveCount(1)
 const video=page.locator('video').first()
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1)
 expect(await video.evaluate((v:HTMLVideoElement)=>{
  const c=document.createElement('canvas')
  const ctx=c.getContext('2d')!
  ctx.drawImage(v,0,0,32,32)
  const red=ctx.getImageData(0,0,32,32).data.filter((_,i)=>i%4===0)
  return [v.videoWidth,v.videoHeight,v.duration,v.loop,Math.max(...red)-Math.min(...red)>100]
 })).toEqual([892,742,6,false,true])
 await page.evaluate(()=>scrollTo(0,0))
 const play=page.getByRole('button',{name:'PvP'})
 await expect(page.locator('nav span')).toHaveCount(8)
 const plate=await play.locator('span').evaluate(el=>getComputedStyle(el).backgroundImage)
 expect(plate).toContain('navigation-v1.png')
 expect(await page.locator('nav span').evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n).backgroundPosition)).size)).toBe(8)
 const alpha=await page.evaluate(async()=>{
  const img=new Image()
  img.src='/navigation-v1.png'
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=img.width
  canvas.height=img.height
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(img,0,0)
  return [140,367,590,807,1025,1232,1435,1645].map(y=>
   [5,440,880].map(x=>ctx.getImageData(x,y,1,1).data[3]))
 })
 for(const [left,center,right] of alpha){
  expect(Math.max(left,right)).toBeLessThan(10)
  expect(center).toBeGreaterThan(245)
 }
 await play.hover()
 expect(await play.locator('span').evaluate(el=>getComputedStyle(el).backgroundImage)).toBe(plate)
 await expect(play.locator('span')).toHaveCSS('filter','brightness(1.25)')
 await page.mouse.down()
 await expect(play.locator('span')).toHaveCSS('filter','brightness(0.8)')
 await page.mouse.up()
 await expect(play.locator('span')).toHaveCSS('filter','brightness(1.18) saturate(1.35)')
 await page.keyboard.press('Escape')
 await page.mouse.move(0,0)
 await play.evaluate(b=>b.blur())
 await expect(play.locator('span')).toHaveCSS('filter','none')
 for(const field of await page.locator('.quest strong,.quest small,.events p,.events time b,.events time span,.loot .caption').all()){
  expect(await field.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),await field.textContent()||'').toBe(true)
 }
 await page.screenshot({path:'captures/'+info.project.name+'.png',fullPage:true})
 const toggle=page.getByRole('button',{name:'Animação'})
 await toggle.click()
 await expect(page.locator('.animated')).toHaveCount(0)
 await toggle.click()
 await expect(page.locator('.animated')).toHaveCount(1)
 for(const name of [/Perfil de/,/Ouro/,/Cristais/,/Amigos/,/Mensagens/,/Sessão/,/Participar/]){
  await page.getByRole('button',{name}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByText('Voltar ao menu').click()
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('video')).toHaveCount(0)
 for(let i=0;i<2;i++)await page.getByRole('button',{name:/Vitória no Campo/}).click()
 await expect(page.getByRole('button',{name:'Vitória no Campo 5/5'})).toBeDisabled()
 for(const width of [320,390,540,768,840,841,1024,1151,1440,1920]){
  await page.setViewportSize({width,height:900})
  expect(await page.evaluate(()=>{
   const boxes=[...document.querySelectorAll('header button,nav button,aside button,footer button')].map(e=>e.getBoundingClientRect()).filter(r=>r.width)
   return document.documentElement.scrollWidth<=innerWidth&&boxes.every((a,i)=>boxes.slice(i+1).every(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1))
  }),String(width)).toBeTruthy()
 }
 expect(errors).toEqual([])
})
test('panel data can change independently of artwork',async({page,request})=>{
 await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
 await page.clock.pauseAt(new Date('2026-01-01T01:00:00Z'))
 const data=await (await request.get('/panels.json')).json()
 data.labels.missions='Desafios'
 data.labels.events='Agenda'
 Object.assign(data.missions[0],{title:'Nova missão',description:'Objetivo de teste',rewards:[['Cristais',77]],goal:8})
 Object.assign(data.event,{title:'Novo evento',description:'Descrição de teste',action:'Entrar',rewards:[['Energia',45]],duration:2})
 await page.route('**/panels.json',route=>route.fulfill({json:data}))
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 await expect(page.getByRole('heading',{name:/Desafios/})).toBeVisible()
 await expect(page.getByRole('heading',{name:/Agenda/})).toBeVisible()
 await expect(page.getByText('Nova missão')).toBeVisible()
 await expect(page.getByText('Objetivo de teste')).toBeVisible()
 await expect(page.getByRole('button',{name:'Nova missão 3/8'})).toHaveAccessibleDescription(/77 Cristais/)
 await expect(page.locator('.missions .prizes').first()).toHaveText('77')
 await expect(page.getByText('Novo evento')).toBeVisible()
 await expect(page.getByText('Descrição de teste')).toBeVisible()
 await expect(page.getByRole('img',{name:'45 Energia'})).toBeVisible()
 await expect(page.getByRole('button',{name:'Entrar'})).toBeEnabled()
 await page.clock.fastForward(2100)
 await expect(page.getByRole('button',{name:'Encerrado'})).toBeDisabled()
 await expect(page.locator('video')).toHaveCount(0)
})
test('expanded reading keeps the live rewards and returns focus',async({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 for(const [title,content] of [['Missões','500 Ouro'],['Eventos','Cerco da Fortaleza']]){
  const trigger=page.getByRole('button',{name:'Ampliar '+title})
  await trigger.click()
  const modal=page.getByRole('dialog',{name:title})
  await expect(modal.getByText(content,{exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
 }
})

test('profile and resource artwork',async({page},info)=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 const profile=page.getByRole('button',{name:/Perfil de Guardião de Tharis/})
 await expect(profile).toBeVisible()
 await expect(profile.locator('.rank')).toHaveText('Veterano')
 await expect(profile.locator('.level')).toHaveText('24')
 const fraction=await profile.locator('.xp-track').evaluate(track=>
  track.firstElementChild!.getBoundingClientRect().width/track.getBoundingClientRect().width)
 expect(fraction).toBeCloseTo(.65,2)
 const resources=page.locator('.resources button:visible')
 await expect(resources).toHaveCount(info.project.name==='mobile'?4:2)
 for(const b of [profile,...await resources.all()]){
  await b.click()
  const modal=page.getByRole('dialog')
  await expect(modal).toContainText(b===profile?'Veterano':'Energia · 10')
  await page.keyboard.press('Escape')
  await expect(b).toBeFocused()
 }
 for(const width of [320,390,540,768,840,841,1024,1440,1920]){
  await page.setViewportSize({width,height:800})
  const clipped=await page.locator('.player-name,.rank,.xp-value,.level,.resources button:visible span').evaluateAll(fields=>
   fields.filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.textContent))
  expect(clipped,String(width)).toEqual([])
 }
})

test('shortcut illustrations and actions share a single target',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 const buttons=page.locator('footer button')
 await expect(buttons).toHaveCount(2)
 for(const b of await buttons.all()){
  const name=await b.getAttribute('aria-label')
  const sources=await b.locator('image').evaluateAll(images=>images.map(i=>i.getAttribute('href')))
  expect(sources.length).toBeGreaterThanOrEqual(4)
  expect(await page.evaluate(async urls=>Promise.all(urls.map(async src=>{
   const img=new Image()
   img.src=src!
   await img.decode()
   return img.naturalWidth>0
  })),sources)).not.toContain(false)
  await b.scrollIntoViewIfNeeded()
  const rect=(await b.boundingBox())!
  expect(rect.height).toBeGreaterThanOrEqual(44)
  for(const [x,y] of [[.22,.5],[.7,.66]]){
   const position={x:x*rect.width,y:y*rect.height}
   if(info.project.name==='mobile')await b.tap({position})
   else await b.click({position})
   await expect(page.getByRole('dialog',{name:name!,exact:true})).toBeVisible()
   await page.keyboard.press('Escape')
   await expect(b).toBeFocused()
  }
 }
})
test('scenery without UI',async({page},info)=>{
 const prefix=info.project.name==='desktop'?'':'mobile-'
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).evaluate((button:HTMLButtonElement)=>button.click())
 await expect(page.locator('.vista')).toBeVisible()
 await expect(page.locator('video')).toHaveCount(0)
 await page.getByRole('button',{name:'Animação'}).click()
 await expect(page.locator('.loop.playing')).toHaveCount(1)
 if(info.project.name==='desktop'){
  const hall=page.locator('img.hall')
  await expect(hall).toHaveCSS('object-fit','cover')
  await hall.evaluate((img:HTMLImageElement)=>img.decode())
  expect(await hall.evaluate((img:HTMLImageElement)=>img.naturalWidth/img.naturalHeight)).toBeCloseTo(1672/941,2)
  await page.setViewportSize({width:1147,height:739})
  await expect(page.locator('.fire.west')).toBeVisible()
  await page.screenshot({path:'captures/reference-size.png'})
 }
 await page.addStyleTag({content:'main>header,main>nav,main>aside,main>footer,main>small{visibility:hidden}'})
 await expect(page.locator('main')).toHaveCSS('background-image','none')
 await page.screenshot({path:'captures/'+prefix+'scenery.png'})
 if(!prefix){
  // Observe real playback through three handoffs without seeking or pausing.
  test.setTimeout(55000)
  const report=await page.locator('.loop').evaluate(layer=>new Promise<number[]>(resolve=>{
   const videos=Array.from(layer.querySelectorAll('video'))
   const counts:number[]=[]
   let previous=videos.find(v=>v.style.opacity==='1'),mixed=0
   function sample(){
    const base=videos.find(v=>v.style.opacity==='1')
    if(base!==previous){
     counts.push(mixed)
     previous=base
     mixed=0
    }
    if(videos.some(v=>Number(v.style.opacity)>0 && Number(v.style.opacity)<1))mixed++
    if(counts.length===3)resolve(counts)
    else requestAnimationFrame(sample)
   }
   sample()
  }))
  console.log('Mixed frames per cycle',report)
  expect(report.every(count=>count>1)).toBe(true)
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('video')).toHaveCount(0)
 await page.screenshot({path:'captures/'+prefix+'still.png'})
})

test('salões nativos sem sair do cliente',async({page},info)=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Explorar demonstração'}).click()
 const home=page.url()
 await expect(page.getByRole('button',{name:/^(Jogar|Campanha)$/})).toHaveCount(0)
 await page.screenshot({path:info.outputPath('home.png')})
 for(const [mode,hall,option,detail] of [
  ['PvP','Arena PvP','Sala privada','convite'],
  ['PvE','Salão de Aventuras','Desafios','objetivos']
 ]){
  await page.getByRole('button',{name:mode,exact:true}).click()
  const d=page.getByRole('dialog',{name:mode})
  if(mode==='PvE'&&info.project.name==='desktop'){
   await expect(d.getByLabel('Oponente (IA)')).toBeVisible()
   await expect(d.getByRole('button',{name:'Iniciar Batalha'})).toBeVisible()
   await d.getByRole('button',{name:/Menu principal/}).click()
   await expect(d).not.toBeVisible()
   continue
  }
  await expect(d.getByRole('heading',{name:hall})).toBeVisible()
  await expect(d.getByRole('group',{name:'Modalidade'}).locator('[aria-pressed=true]')).toHaveText(mode==='PvP'?'Duelo casual':'Campanhas')
  if(mode==='PvP'){
   for(const name of ['Buscar duelo','Criar sala','Entrar com código'])
    await expect(d.getByRole('button',{name})).toBeDisabled()
   await expect(d.getByRole('combobox',{name:'Selecionar baralho'})).toBeEnabled()
   await page.screenshot({path:info.outputPath('pvp.png')})
  }
  const b=d.getByRole('button',{name:option})
  if(info.project.name==='mobile')await b.tap()
  else await b.press('Space')
  await expect(b).toHaveAttribute('aria-pressed','true')
  await expect(d.getByRole('status')).toContainText(detail)
  expect(await d.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy()
  await d.getByRole('button',{name:'Voltar ao menu'}).click()
  await expect(d).toBeHidden()
  expect(page.url()).toBe(home)
 }
})
