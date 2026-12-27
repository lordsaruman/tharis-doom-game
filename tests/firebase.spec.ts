import {test,expect} from '@playwright/test'

for(const scenario of ['player','unverified','missing','wrong-id','invalid-role','denied']){
 test('Firebase '+scenario,async({page},info)=>{
  const uid='fixtureplayer',email='fixture@example.invalid'
  const config={mode:'firebase',playerProgressionV1:true,projectId:'testfixture',authDomain:'testfixture.firebaseapp.com',
   apiKey:'AIza'+'a'.repeat(35),appId:'1:123456:web:abcdef'}
  const user={localId:uid,email,emailVerified:scenario!=='unverified',providerUserInfo:[{providerId:'password',email}]}
  let reads=0
  await page.route('https://avatar.example/**',r=>r.fulfill({path:'public/menu/06-simbolo-oficial.png',contentType:'image/png'}))
  await page.route('**/identity.json',r=>r.fulfill({json:config}))
  await page.route('https://identitytoolkit.googleapis.com/**',r=>{
   const path=new URL(r.request().url()).pathname
   if(path.endsWith(':signInWithPassword'))return r.fulfill({json:{...user,idToken:'fixture',refreshToken:'fixture',expiresIn:'3600'}})
   if(path.endsWith(':lookup')&&reads>0)Object.assign(user,{photoUrl:'https://broken.example/account.png'})
   if(path.endsWith(':lookup'))return r.fulfill({json:{users:[user]}})
   return r.abort()
  })
  await page.route('https://securetoken.googleapis.com/**',r=>r.fulfill({json:{access_token:'fixture',expires_in:'3600',refresh_token:'fixture'}}))
  await page.route('https://firestore.googleapis.com/**',r=>{
   const name='projects/testfixture/databases/(default)/documents/identityProfiles/'+uid
   const progress=name.replace('identityProfiles','player_progression')
   if(r.request().postDataJSON().documents[0]===progress)
    return r.fulfill({json:[{found:{name:progress,fields:{uid:{stringValue:uid},xp:{integerValue:'250'},
     missions:{mapValue:{fields:{Explorar:{integerValue:'2'}}}}},updateTime:new Date().toISOString(),createTime:new Date().toISOString()}}]})
   expect(r.request().postDataJSON().documents).toEqual([name])
   reads++
   if(scenario==='denied')return r.fulfill({status:403,json:{error:{code:403,status:'PERMISSION_DENIED',message:'Denied'}}})
   const fields={legacyId:{stringValue:scenario==='wrong-id'?'other':uid},
    role:{stringValue:scenario==='invalid-role'?'unknown':'player'},displayName:{stringValue:'Sentinela'},avatar_url:{stringValue:'https://avatar.example/profile.png'},
    inventory:{arrayValue:{values:[{mapValue:{fields:{card_id:{stringValue:'0554255e-1462-42ff-94a1-221dc1363088'},quantity:{integerValue:'2'}}}}]}},
    wallet:{mapValue:{fields:{balance:{integerValue:'2400'},total_earned:{integerValue:'2400'},total_spent:{integerValue:'0'}}}},decks:{arrayValue:{values:[]}}}
   return r.fulfill({json:[scenario==='missing'?{missing:name,readTime:new Date().toISOString()}:
    {found:{name,fields,updateTime:new Date().toISOString(),createTime:new Date().toISOString()}}]})
  })
  await page.route('https://broken.example/**',r=>r.abort())
  await page.goto('/')
  await expect(page.getByLabel('E-mail')).toBeEnabled()
  if(scenario==='player')await page.screenshot({path:'captures/firebase-'+info.project.name+'.png'})
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill('test-only')
  await page.getByText('Entrar',{exact:true}).click()
  if(scenario!=='player'){
   await expect(page.getByRole('alert')).toContainText(scenario==='unverified'?'Confirme':scenario==='denied'?'consultar':'vínculo')
   expect(reads).toBe(scenario==='unverified'?0:1)
   await expect(page.locator('nav')).toHaveCount(0)
   return
  }
  const profile=page.getByRole('button',{name:/Perfil de Sentinela/})
  await expect(profile).toBeVisible()
  await expect(profile.locator('.account-avatar img')).toBeVisible()
  await profile.locator('.account-avatar img').evaluate((img:HTMLImageElement)=>img.decode())
  await expect(page.getByRole('button',{name:'Ouro 2.400'})).toBeVisible()
  await expect(profile.locator('.level')).toHaveText('—')
  await profile.screenshot({path:'captures/owner-'+info.project.name+'.png'})
  await profile.click()
  await expect(page.locator('.account-detail dd')).toHaveText(['2.400','2.400','0','0'])
  await expect(page.locator('.phero')).toContainText('Nível 3')
  expect(await page.locator('.playerDialog').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
  await page.screenshot({path:'captures/profile-'+info.project.name+'.png'})
  for(const tab of ['Estatísticas','Conquistas','Missões','Histórico','Facções','Temporadas','Personalização','Visão Geral']){
   const button=page.locator('.ptabs').getByText(tab,{exact:true})
   await button.click()
   await expect(button).toHaveAttribute('aria-pressed','true')
   if(tab==='Missões')await expect(page.locator('.pbody')).toContainText('Explorar · 2')
  }
  await page.getByText('Voltar ao menu').click()
  const library=page.getByRole('button',{name:'Biblioteca',exact:true})
  await library.click()
  await page.getByText('Coleção Pessoal').click()
  await expect(page.locator('.books strong')).toHaveText('× 2')
  await page.getByText('★ Favoritar').click()
  await page.getByText('Voltar ao menu').click()
  await page.reload()
  await expect(profile).toBeVisible()
  await expect(profile.locator('.account-avatar')).toHaveText('S')
  expect(reads).toBe(2)
  await library.click()
  await page.getByText('Favoritas').click()
  await expect(page.locator('.inspect h2')).toHaveText('Sono')
  await page.getByText('Voltar ao menu').click()
  await page.getByRole('button',{name:'Sessão'}).click()
  await page.getByText('Sair desta conta').click()
  await page.reload()
  await expect(page.getByLabel('Senha')).toBeEnabled()
 })
}
