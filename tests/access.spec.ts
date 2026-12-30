import {test,expect} from '@playwright/test'

test('demo never accepts credentials',async({page},info)=>{
 await page.goto('/')
 await expect(page.getByLabel('Senha')).toBeDisabled()
 await expect(page.locator('nav')).toHaveCount(0)
 await page.screenshot({path:'captures/access-'+info.project.name+'.png',fullPage:true})
 await page.getByText('Explorar demonstração').click()
 await page.getByRole('button',{name:'Sessão'}).click()
 await page.getByText('Encerrar demonstração').click()
 await expect(page.locator('nav')).toHaveCount(0)
})
test('invalid configuration cannot open the menu',async({page})=>{
 await page.route('**/identity.json',r=>r.fulfill({json:{mode:'supabase',url:'https://invalid.example'}}))
 await page.goto('/')
 await expect(page.getByRole('alert')).toBeVisible()
 await expect(page.locator('nav,input')).toHaveCount(0)
})
test('central login rejects errors, verifies, restores and signs out',async({page},info)=>{
 const url='https://tharistestfixture.supabase.co'
 const user={id:'fixture-player',aud:'authenticated',email:'fixture@example.invalid',user_metadata:{display_name:'Teste'}}
 let attempts=0,checks=0,logout=''
 await page.route('**/identity.json',r=>r.fulfill({json:{mode:'supabase',url,publishableKey:'sb_publishable_fixture'}}))
 await page.route(url+'/**',r=>{
  const u=new URL(r.request().url())
  if(u.pathname.endsWith('/token')){
   if(!attempts++)return r.fulfill({status:400,json:{message:'invalid credentials'}})
   return r.fulfill({json:{user,access_token:'fixture',refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer'}})
  }
  if(u.pathname.endsWith('/user')){checks++;return r.fulfill({json:user})}
  if(u.pathname.endsWith('/logout')){logout=u.searchParams.get('scope')||'';return r.fulfill({status:204})}
  return r.abort()
 })
 await page.goto('/')
 const enter=page.getByRole('button',{name:'Entrar',exact:true})
 await expect(enter).toBeEnabled()
 await expect(page.getByText('Explorar demonstração')).toHaveCount(0)
 await page.screenshot({path:'captures/login-'+info.project.name+'.png',fullPage:true})
 await page.getByLabel('E-mail').fill(user.email)
 await page.getByLabel('Senha').fill('fixture-only')
 await enter.click()
 await expect(page.getByRole('alert')).toBeVisible()
 await expect(page.getByLabel('Senha')).toHaveValue('')
 await page.getByLabel('Senha').fill('fixture-only')
 await enter.click()
 const profile=page.getByRole('button',{name:/Perfil de Teste/})
 await expect(profile).toBeVisible()
 expect(checks).toBeGreaterThan(0)
 await page.reload()
 await expect(profile).toBeVisible()
 expect(checks).toBeGreaterThan(1)
 await page.getByRole('button',{name:'Sessão'}).click()
 await page.getByText('Sair desta conta').click()
 await expect(enter).toBeVisible()
 await expect.poll(()=>logout).toBe('local')
 await page.reload()
 await expect(enter).toBeVisible()
 await expect(page.locator('nav')).toHaveCount(0)
})
test('a token alone cannot unlock the menu',async({page})=>{
 const url='https://tharistestfixture.supabase.co'
 await page.route('**/identity.json',r=>r.fulfill({json:{mode:'supabase',url,publishableKey:'sb_publishable_fixture'}}))
 await page.route(url+'/**',r=>r.request().url().includes('/token?')
  ?r.fulfill({json:{user:{id:'one'},access_token:'fixture',refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer'}})
  :r.fulfill({json:{id:'other'}}))
 await page.goto('/')
 await page.getByLabel('E-mail').fill('test@example.invalid')
 await page.getByLabel('Senha').fill('fixture')
 await page.getByText('Entrar',{exact:true}).click()
 await expect(page.getByRole('alert')).toContainText('confirmar sua sessão')
 await expect(page.locator('nav')).toHaveCount(0)
})
