import {test,expect} from '@playwright/test'

for(const scenario of ['player','unverified','missing','wrong-id','invalid-role','denied']){
 test('Firebase '+scenario,async({page},info)=>{
  const uid='fixtureplayer',email='fixture@example.invalid'
  const config={mode:'firebase',projectId:'testfixture',authDomain:'testfixture.firebaseapp.com',
   apiKey:'AIza'+'a'.repeat(35),appId:'1:123456:web:abcdef'}
  const user={localId:uid,email,emailVerified:scenario!=='unverified',providerUserInfo:[{providerId:'password',email}]}
  let reads=0
  await page.route('**/identity.json',r=>r.fulfill({json:config}))
  await page.route('https://identitytoolkit.googleapis.com/**',r=>{
   const path=new URL(r.request().url()).pathname
   if(path.endsWith(':signInWithPassword'))return r.fulfill({json:{...user,idToken:'fixture',refreshToken:'fixture',expiresIn:'3600'}})
   if(path.endsWith(':lookup'))return r.fulfill({json:{users:[user]}})
   return r.abort()
  })
  await page.route('https://securetoken.googleapis.com/**',r=>r.fulfill({json:{access_token:'fixture',expires_in:'3600',refresh_token:'fixture'}}))
  await page.route('https://firestore.googleapis.com/**',r=>{
   const name='projects/testfixture/databases/(default)/documents/identityProfiles/'+uid
   expect(r.request().postDataJSON().documents).toEqual([name])
   reads++
   if(scenario==='denied')return r.fulfill({status:403,json:{error:{code:403,status:'PERMISSION_DENIED',message:'Denied'}}})
   const fields={legacyId:{stringValue:scenario==='wrong-id'?'other':uid},
    role:{stringValue:scenario==='invalid-role'?'unknown':'player'},displayName:{stringValue:'Sentinela'}}
   return r.fulfill({json:[scenario==='missing'?{missing:name,readTime:new Date().toISOString()}:
    {found:{name,fields,updateTime:new Date().toISOString(),createTime:new Date().toISOString()}}]})
  })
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
  await page.reload()
  await expect(profile).toBeVisible()
  expect(reads).toBe(2)
  await page.getByRole('button',{name:'Sessão'}).click()
  await page.getByText('Sair desta conta').click()
  await page.reload()
  await expect(page.getByLabel('Senha')).toBeEnabled()
 })
}
