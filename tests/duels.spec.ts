import {test,expect} from '@playwright/test'

test('encontro nativo em dois clientes independentes',async({page,browser},info)=>{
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
  await guest.getByText('Entrar com código').click()
  const input=guest.getByLabel('Código da sala')
  await input.fill('000000')
  await guest.getByText('Entrar na sala').click()
  await expect(guest.getByText(/Sala inexistente/)).toBeVisible()
  await input.fill(code.toLowerCase())
  await guest.getByText('Entrar na sala').click()
  for(const user of users)await user.getByText('Confirmar duelo').click()
  for(const user of users)await expect(user.getByRole('button',{name:'Sair da Arena'})).toBeVisible()
  await page.screenshot({path:info.outputPath('confirmado.png')})
  await expect(page.getByText('Seu turno',{exact:true})).toBeVisible()
  await expect(guest.getByText('Passar o turno')).toBeDisabled()
  for(let turn=0;turn<20;turn++){
   const user=users[turn%2]
   await expect(user.getByText('Seu turno',{exact:true})).toBeVisible()
   const available=user.locator('.battleHand button:enabled').first()
   if(await available.count()){
    await available.click()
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
  await expect(page.getByLabel('Selecionar baralho')).toHaveValue('0')
 }finally{await guest.close()}
})
