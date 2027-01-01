import {test,expect} from '@playwright/test'

test('encontro nativo em dois clientes independentes',async({page,browser},info)=>{
 test.setTimeout(120000)
 const guest=await browser.newPage({viewport:page.viewportSize()!})
 const users=[page,guest]
 try{
  for(const [i,user] of users.entries()){
   await user.goto(info.project.use.baseURL!)
   if(i){
    await user.getByLabel('Apelido de convidado').fill('Luna')
    await user.getByText('Entrar como convidado').click()
   }else await user.getByText('Explorar demonstração').click()
   await user.getByRole('button',{name:'PvP',exact:true}).click()
   if(i){
    await user.getByText('Preparar baralho').click()
    if(info.project.name==='desktop')await user.getByLabel('Tipo',{exact:true}).selectOption('Criatura')
    await user.getByText('Completar',{exact:true}).click()
    await expect(user.getByText('Usar baralho')).toBeEnabled()
    await user.screenshot({path:info.outputPath('preparar.png')})
    await user.getByText('Usar baralho').click()
    await expect(user.getByLabel('Selecionar baralho')).toHaveValue('9999')
   }else await user.getByLabel('Selecionar baralho').selectOption('0')
  }
  await page.getByText('Criar sala').click()
  const code=await page.locator('output').innerText()
  if(info.project.name==='desktop'){
   await expect(page.locator('.prBlue')).toContainText('Vaga livre')
   await expect(page.locator('.prStart')).toBeDisabled()
   await page.screenshot({animations:'disabled',path:info.outputPath('sala.png')})
   await page.getByLabel('Meu baralho').selectOption('1')
  }
  await guest.getByText('Entrar com código').click()
  const input=guest.getByLabel('Código da sala')
  await input.fill('000000')
  await guest.getByText('Entrar na sala').click()
  await expect(guest.getByText(/Sala inexistente/)).toBeVisible()
  await input.fill(code.toLowerCase())
  await guest.getByText('Entrar na sala').click()
  if(info.project.name==='desktop'){
   await expect(guest.locator('.prCode output')).toHaveText(code)
   await expect(page.locator('.prBlue')).toContainText('Luna')
   await expect(page.getByLabel('Meu baralho')).toHaveValue('1')
  }
  for(const user of users)await user.getByText('Confirmar duelo').click()
  for(const user of users)await expect(user.getByRole('button',{name:'Sair da Arena'})).toBeVisible()
  await expect(page.locator('.openingCards button')).toHaveCount(3)
  await page.screenshot({path:info.outputPath('mulligan.png')})
  await page.locator('.openingCards button').first().click()
  await page.getByText('Trocar e confirmar (1)').click()
  await expect(page.locator('.openingHall').getByText(/Mão confirmada/)).toBeVisible()
  await guest.getByText('Manter e confirmar').click()
  await expect(page.locator('.openingHall')).toHaveCount(0)
  const hand=()=>page.locator('.battleHand button').evaluateAll(items=>items.map(x=>x.getAttribute('aria-label')))
  const initial=await hand()
  await page.reload()
  const demo=page.getByText('Explorar demonstração')
  await expect(demo.or(page.getByRole('button',{name:'PvP',exact:true}))).toBeVisible()
  if(await demo.isVisible())await demo.click()
  await page.getByRole('button',{name:'PvP',exact:true}).click()
  await expect(page.locator('.battleHand button')).toHaveCount(initial.length)
  expect(await hand()).toEqual(initial)
  await expect(page.locator('.uxFlight')).toHaveCount(0)
  await page.getByText('Crônicas',{exact:true}).click()
  await expect(page.locator('.uxHistory li').filter({hasText:'Duelo iniciado'})).toHaveCount(1)
  await page.getByLabel('Fechar crônicas').click()
  await page.getByLabel('Configurações da arena').click()
  await page.getByLabel('Velocidade').selectOption('fast')
  await page.getByLabel('Velocidade').selectOption('instant')
  await page.getByRole('button',{name:'Fechar',exact:true}).click()
  await page.screenshot({path:info.outputPath('confirmado.png')})
  await expect(page.getByText('Seu turno',{exact:true})).toBeVisible()
  await expect(guest.getByText('Passar o turno')).toBeDisabled()
  for(let turn=0;turn<20;turn++){
   const user=users[turn%2]
   await expect(user.getByText('Seu turno',{exact:true})).toBeVisible({timeout:10000})
   const available=user.locator('.battleHand button.canPlay').first()
   if(await available.count()){
    // The lower half of the hand is clipped by the board. Focus lifts the card.
    await available.focus()
    await available.press('Enter')
    await user.getByRole('button',{name:/^Aliado 1 · Livre/}).click()
    await expect(user.locator('.battleNote')).toContainText('Invocação')
    await user.getByText('Passar o turno').click()
    await expect(users[1-turn%2].getByText('Seu turno',{exact:true})).toBeVisible()
    await expect(users[1-turn%2].getByRole('button',{name:/^Rival 1 · /}).locator('img')).toBeVisible()
    break
   }
   await user.getByText('Passar o turno').click()
  }
  if(await page.getByText('Seu turno',{exact:true}).isVisible())await page.getByText('Passar o turno').click()
  await expect(guest.getByText('Seu turno',{exact:true})).toBeVisible()
  guest.once('dialog',dialog=>dialog.accept())
  await guest.getByText('Sair da Arena').click()
  await expect(page.getByText('Buscar duelo')).toBeEnabled()
  for(const user of users)await user.getByText('Buscar duelo').click()
  await guest.getByText('Recusar').click()
  await expect(page.getByText('Buscando adversário…')).toBeVisible()
  await page.getByText('Cancelar',{exact:true}).click()
  await expect(page.getByLabel('Selecionar baralho')).toHaveValue(info.project.name==='desktop'?'1':'0')
 }finally{await guest.close()}
})

test('PvP com guarnição, magia e construção',async({page,browser},info)=>{
 test.skip(info.project.name!=='desktop')
 test.setTimeout(120000)
 const guest=await browser.newPage({viewport:{width:1600,height:1000}})
 try{
  for(const user of [page,guest]){
   await user.goto('/')
   await user.getByText('Explorar demonstração').click()
   await user.getByRole('button',{name:'PvP',exact:true}).click()
   await user.getByText('Preparar baralho').click()
   for(const name of ['Noviça da Primeira','Santuário de Helm','Barreira']){
    await user.getByLabel('Pesquisar cartas').fill(name)
    await user.locator('.draftArt').first().click()
   }
   await user.getByText('Usar baralho').click()
  }
  await page.getByText('Criar sala').click()
  await guest.getByText('Entrar com código').click()
  await guest.getByLabel('Código da sala').fill(await page.locator('output').innerText())
  await guest.getByText('Entrar na sala').click()
  for(const user of [page,guest])await user.getByText('Confirmar duelo').click()
  for(const user of [page,guest]){
   await expect(user.locator('.boardV6 .lane button')).toHaveCount(16)
   await expect(user.locator('.boardV6 .auxSlot')).toHaveCount(8)
   await expect(user.locator('.boardV6 .fortress button')).toHaveCount(4)
   await expect(user.locator('.boardV6 .pile')).toHaveCount(4)
  }
  await page.screenshot({path:info.outputPath('abertura.png')})
  const errors:string[]=[]
  for(const user of [page,guest])user.on('pageerror',e=>errors.push(e.message))
  await guest.emulateMedia({reducedMotion:'reduce'})
  for(const user of [page,guest])await user.getByText('Manter e confirmar').click()
  await expect(page.locator('.canPlay')).toHaveCount(1)
  await expect(page.locator('.runestones i')).toHaveCount(8)
  await page.locator('.canPlay').click({button:'right'})
  await expect(page.getByText('Atributo',{exact:true})).toBeVisible()
  await page.getByText('Fechar inspeção').click()
  await page.getByRole('button',{name:/^Noviça .*Custo/}).click()
  await page.getByText('Guarnecer').click()
  await page.locator('.guardModes button').filter({hasText:'Sentinela'}).click()
  await expect(guest.locator('.redKeep')).toContainText('Sentinela')
  for(let r=1;r<=3;r++){
   for(const user of [page,guest]){
    await expect(user.getByText('Seu turno',{exact:true})).toBeVisible({timeout:10000})
    await user.getByText('Passar o turno').click()
   }
   if(r===2){
    await page.getByRole('button',{name:/^Barreira · Custo/}).click()
    await page.locator('.spellOptions button').first().click()
    await expect(guest.locator('.redKeep')).toContainText('Barreira')
   }
  }
  await page.getByRole('button',{name:/^Santuário de Helm · Custo/}).click()
  await page.getByText(/Construir · ativa/).click()
  await expect(guest.locator('.redKeep')).toContainText('Santuário de Helm')
  await page.screenshot({path:info.outputPath('board-v6.png')})
  await page.getByText('Passar o turno').click()
  const novice=guest.getByRole('button',{name:/^Noviça .*Custo/})
  await expect(novice).toBeEnabled()
  await novice.hover()
  await novice.click()
  await expect(novice).toHaveAttribute('aria-pressed','true')
  await guest.getByRole('button',{name:/^Aliado 1 · Livre/}).click()
  await expect(guest.locator('.battleNote')).toContainText('Invocação')
  await guest.getByText('Passar o turno').click()
  await page.getByText('Passar o turno').click()
  await guest.getByRole('button',{name:/^Aliado 1 · Noviça/}).click()
  await guest.locator('.redKeep .guardSlot').hover()
  await expect(guest.locator('.combatForecast')).toContainText('Após revide')
  await guest.screenshot({path:info.outputPath('forecast.png')})
  await guest.locator('.redKeep .guardSlot').click()
  await expect(page.locator('.forecastLines')).toContainText('Após revide')
  // Sem respostas legais, os dois passes são automáticos.
  await expect(page.locator('.responseBox')).toHaveCount(0,{timeout:12000})
  await expect(guest.locator('.battleNote')).toContainText('Ataque')
  await page.getByText('Crônicas',{exact:true}).click()
  await expect(page.locator('.uxHistory')).toContainText('Ataque declarado')
  await expect(page.locator('.uxHistory')).toContainText('Passou a resposta')
  await page.screenshot({path:info.outputPath('cronicas.png')})
  expect(errors).toEqual([])
 }finally{await guest.close()}
})
