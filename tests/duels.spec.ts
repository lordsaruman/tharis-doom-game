import {test,expect} from '@playwright/test'

test('encontro nativo em dois clientes independentes',async({page,browser},info)=>{
 const guest=await browser.newPage({viewport:page.viewportSize()!})
 const users=[page,guest]
 try{
  for(const [i,user] of users.entries()){
   await user.goto(info.project.use.baseURL!)
   await user.getByText('Explorar demonstração').click()
   await user.getByRole('button',{name:'PvP',exact:true}).click()
   await user.getByLabel('Selecionar baralho').selectOption(String(i))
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
  for(const user of users)await expect(user.getByText('Encontro confirmado')).toBeVisible()
  await page.screenshot({path:info.outputPath('confirmado.png')})
  await guest.getByText('Sair do encontro').click()
  await expect(page.getByText('Buscar duelo')).toBeEnabled()
  for(const user of users)await user.getByText('Buscar duelo').click()
  await guest.getByText('Recusar').click()
  await expect(page.getByText('Buscando adversário…')).toBeVisible()
  await page.getByText('Cancelar',{exact:true}).click()
  await expect(page.getByLabel('Selecionar baralho')).toHaveValue('0')
 }finally{await guest.close()}
})
