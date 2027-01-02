import {readFileSync} from 'node:fs'
import {playable} from '../src/catalog'
const deckCount=JSON.parse(readFileSync('public/catalog/index.json','utf8')).cards.filter(playable).length
import {test,expect} from '@playwright/test'

for(const scenario of ['activated','creation-denied','player','deck','unverified','missing','wrong-id','invalid-role','denied']){
 test('Firebase '+scenario,async({page,browser},info)=>{
  const practice=process.env.VITE_HOME_PRACTICE==='1'&&scenario==='deck'&&info.project.name==='desktop'
  const uid='fixtureplayer',email='fixture@example.invalid'
  const activate=['activated','creation-denied'].includes(scenario)
  const config={mode:'firebase',playerRegistration:activate,playerProgressionV1:true,projectId:'testfixture',authDomain:'testfixture.firebaseapp.com',
   apiKey:'AIza'+'a'.repeat(35),appId:'1:123456:web:abcdef'}
  const user={localId:uid,email,emailVerified:scenario!=='unverified',providerUserInfo:[{providerId:'password',email}]}
  let reads=0,created=false
  let saved:{payload:{stringValue:string},revision:{integerValue:string}}|undefined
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
   if(activate&&r.request().url().includes(':commit')){
    const {writes}=r.request().postDataJSON()
    expect(writes).toEqual([{update:{name,fields:{legacyId:{stringValue:uid},role:{stringValue:'player'}}},currentDocument:{exists:false}}])
    if(scenario==='creation-denied')return r.fulfill({status:403,json:{error:{code:403,status:'PERMISSION_DENIED',message:'Denied'}}})
    created=true
    const now=new Date().toISOString()
    return r.fulfill({json:{commitTime:now,writeResults:[{updateTime:now}]}})
   }
   const path=name+'/preferences/decks',body=r.request().postDataJSON()
   const time=new Date().toISOString()
   if(body.documents?.[0]===path){
    return r.fulfill({json:[saved?{found:{name:path,fields:saved,createTime:time,updateTime:time}}:{missing:path,readTime:time}]})
   }
   if(body.writes){
    expect(body.writes).toHaveLength(1)
    expect(body.writes[0].update.name).toBe(path)
    saved=body.writes[0].update.fields
    return r.fulfill({json:{commitTime:time,writeResults:[{updateTime:time}]}})
   }
   expect(r.request().postDataJSON().documents).toEqual([name])
   reads++
   if(scenario==='denied')return r.fulfill({status:403,json:{error:{code:403,status:'PERMISSION_DENIED',message:'Denied'}}})
   const fields={legacyId:{stringValue:scenario==='wrong-id'?'other':uid},
    role:{stringValue:scenario==='invalid-role'?'unknown':'player'},displayName:{stringValue:'Sentinela'},avatar_url:{stringValue:'https://avatar.example/profile.png'},
    inventory:{arrayValue:{values:[{mapValue:{fields:{card_id:{stringValue:scenario==='deck'?'05b81775-efe6-4404-81fe-12c8372e553e':'0554255e-1462-42ff-94a1-221dc1363088'},quantity:{integerValue:'2'}}}}]}},
    wallet:{mapValue:{fields:{balance:{integerValue:'2400'},total_earned:{integerValue:'2400'},total_spent:{integerValue:'0'}}}},decks:{arrayValue:{values:[] as unknown[]}}}
   if(scenario==='deck')fields.decks.arrayValue.values.push({mapValue:{fields:{
    name:{stringValue:"Baralho pessoal"},cards:fields.inventory
   }}})
   if(scenario==='deck'&&info.project.name==='desktop'){
    fields.decks.arrayValue.values=structuredClone(fields.decks.arrayValue.values)
    for(const id of ['0554255e-1462-42ff-94a1-221dc1363088','796b661b-64a3-4804-bc10-b328319f8ff3'])
     fields.inventory.arrayValue.values.push({mapValue:{fields:{card_id:{stringValue:id},quantity:{integerValue:'1'}}}})
   }
   if(practice){fields.inventory.arrayValue.values=[];fields.decks.arrayValue.values=[]}
   return r.fulfill({json:[scenario==='missing'||(activate&&!created)?{missing:name,readTime:new Date().toISOString()}:
    {found:{name,fields,updateTime:new Date().toISOString(),createTime:new Date().toISOString()}}]})
  })
  await page.route('https://broken.example/**',r=>r.abort())
  let owner=false,profileRequests=0
  await page.route('**/api/profile',r=>{
   profileRequests++
   expect(r.request().headers().authorization).toBe('Bearer fixture')
   const body=r.request().postDataJSON()
   if(body.action==='creator'){
    expect(body).toEqual({action:'creator'})
    return r.fulfill({json:{xpEnabled:false,sources:[{id:'pvp',version:1,enabled:false}]}})
   }
   expect(body).toEqual({action:'profile'})
   return r.fulfill({json:{creatorAvailable:owner,xpEnabled:false,progress:{uid,xp:250,missions:{Explorar:2}}}})
  })
  await page.goto('/')
  await expect(page.getByLabel('E-mail')).toBeEnabled()
  if(scenario==='player')await page.screenshot({path:'captures/firebase-'+info.project.name+'.png'})
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill('test-only')
  await page.getByText('Entrar',{exact:true}).click()
  if(activate){
   if(scenario==='creation-denied')await expect(page.getByRole('alert')).toContainText('consultar')
   else{
    await expect(page.getByRole('button',{name:/Perfil de Sentinela/})).toBeVisible()
    expect(created).toBe(true)
    await expect(page.getByText('Jogador',{exact:true}).first()).toBeVisible()
   }
   return
  }
  if(scenario!=='player'&&scenario!=='deck'){
   await expect(page.getByRole('alert')).toContainText(scenario==='unverified'?'Confirme':scenario==='denied'?'consultar':'vínculo')
   expect(reads).toBe(scenario==='unverified'?0:1)
   await expect(page.locator('nav')).toHaveCount(0)
   return
  }
  const profile=page.getByRole('button',{name:/Perfil de Sentinela/})
  await expect(profile).toBeVisible()
  if(scenario==='deck'){
   await page.getByRole('button',{name:'PvP',exact:true}).click()
   if(practice){
    const guest=await browser.newPage({viewport:page.viewportSize()!})
    try{
     await guest.goto(info.project.use.baseURL!)
     await guest.getByLabel('Apelido de convidado').fill('Luna')
     await guest.getByText('Entrar como convidado').click()
     await guest.getByRole('button',{name:'PvP',exact:true}).click()
     for(const user of [page,guest]){
      await expect(user.getByLabel('Selecionar baralho')).toHaveValue('9000')
      await user.getByText('Preparar baralho').click()
      await expect(user.locator('.dbTitle b')).toHaveText(/[4-9]\d cartas/)
      await expect(user.locator('.draftGrid article')).toHaveCount(deckCount)
      await expect(user.getByLabel('Adicionar Calamidade',{exact:true})).toHaveCount(0)
      for(const name of ['Curar II','Luz do Sol'])await expect(user.getByLabel('Adicionar '+name,{exact:true})).toHaveCount(1)
      await user.getByText('Limpar baralho',{exact:true}).click()
      await expect(user.locator('.draftGrid article b',{hasText:'×3'})).toHaveCount(deckCount)
      await user.locator('.dbfooter button').first().click()
     }
     await page.getByText('Criar sala').click()
     const code=await page.locator('output').innerText()
     await guest.getByText('Entrar com código').click()
     await guest.getByLabel('Código da sala').fill(code)
     await guest.getByText('Entrar na sala').click()
     for(const user of [page,guest])await user.getByText('Confirmar duelo').click()
     for(const user of [page,guest])await user.getByText('Manter e confirmar').click()
     for(const user of [page,guest])await expect(user.getByText('Sair da Arena')).toBeVisible()
     expect(saved).toBeUndefined()
    }finally{await guest.close()}
    return
   }
   await page.getByText('Preparar baralho').click()
   if(info.project.name==='desktop'){
    await expect(page.locator('.draftGrid article')).toHaveCount(3)
    await page.getByLabel('Nome do baralho').fill('Bastião')
    await page.getByLabel('Adicionar Sono',{exact:true}).click()
    await page.getByLabel('Adicionar Forte Radiante').click()
    await page.getByText('Salvar na conta').click()
    await expect(page.getByLabel('Selecionar baralho')).toHaveValue('1')
    expect(JSON.parse(saved!.payload.stringValue)[1].cards).toHaveLength(2)
    await page.reload()
    await page.getByRole('button',{name:'PvP',exact:true}).click()
    await page.getByLabel('Selecionar baralho').selectOption({label:'Bastião'})
    await expect(page.getByText('Buscar duelo')).toBeEnabled()
    await page.getByText('Preparar baralho').click()
    await expect(page.locator('.dbRow')).toHaveCount(2)
    await page.getByLabel('Baralhos da conta').selectOption('0')
    await expect(page.locator('.dbRow')).toHaveCount(1)
    await page.getByLabel('Baralhos da conta').selectOption('1')
    await page.screenshot({path:info.outputPath('account-editor.png')})
    await page.getByLabel('Nome do baralho').fill('Bastião II')
    await page.getByText('Salvar alterações').click()
    await expect(page.getByLabel('Selecionar baralho')).toHaveValue('1')
    expect(JSON.parse(saved!.payload.stringValue).map((d:{name:string})=>d.name)).toEqual(['Baralho pessoal','Bastião II'])
    await page.getByText('Preparar baralho').click()
    saved!.revision.integerValue='3'
    await page.getByText('Salvar alterações').click()
    await expect(page.getByText(/outra sessão/)).toBeVisible()
    await page.getByText('Novo baralho').click()
    await page.getByLabel('Tipo',{exact:true}).selectOption('Criatura')
   }
   await expect(page.locator('.draftGrid article')).toHaveCount(1)
   await page.locator('.draftArt').first().click()
   await page.getByText('Usar baralho').click()
   await page.getByLabel('Selecionar baralho').selectOption({label:'Baralho pessoal'})
   await expect(page.getByText('Buscar duelo')).toBeEnabled()
   const request=page.waitForRequest('**/api/duels')
   await page.getByText('Buscar duelo').click()
   expect(Object.keys((await request).postDataJSON()).sort()).toEqual(['action','bot','code','deck','entries','session'])
   await page.getByText('Cancelar',{exact:true}).click()
   return
  }
  await expect(profile.locator('.account-avatar img')).toBeVisible()
  await profile.locator('.account-avatar img').evaluate((img:HTMLImageElement)=>img.decode())
  await expect(page.getByRole('button',{name:'Ouro 2.400'})).toBeVisible()
  await expect(profile.locator('.level')).toHaveText('—')
  await profile.screenshot({path:'captures/owner-'+info.project.name+'.png'})
  await profile.click()
  await expect(page.locator('.account-detail dd')).toHaveText(['2.400','2.400','0','0'])
  await expect(page.locator('.phero')).toContainText('Nível 3')
  // PROFILE-V01: vector rails only, never cropped screenshot fragments.
  const frames=page.locator('.player .profileMetal')
  expect(await frames.count()).toBeGreaterThan(6)
  const frameStyles=await frames.evaluateAll(nodes=>nodes.map(node=>{
   const style=getComputedStyle(node)
   return {kind:node.getAttribute('data-frame'),source:style.borderImageSource,slice:style.borderImageSlice,children:node.childElementCount,events:style.pointerEvents}
  }))
  for(const frame of frameStyles){
   expect(frame.source).toContain('/profile/frame-'+frame.kind+'.svg')
   expect(frame.slice).toBe('30')
   expect(frame.children).toBe(0)
   expect(frame.events).toBe('none')
  }
  expect(await page.locator('.playerDialog').evaluate(e=>getComputedStyle(e).colorScheme)).toContain('light')
  expect(await page.locator('.profileProgressGlyph').evaluate(e=>getComputedStyle(e).backgroundImage)).toContain('/profile/progress-glyph.svg')
  await page.evaluate(async()=>{
   await Promise.all(['panel','tile','tab','active'].map(async kind=>{
    const image=new Image();image.src='/profile/frame-'+kind+'.svg';await image.decode()
   }))
  })
  expect(await page.locator('.playerDialog').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
  const creator=page.getByRole('button',{name:'Painel do Criador'})
  await expect(creator).toHaveCount(0)
  await page.screenshot({path:'captures/profile-'+info.project.name+'.png'})
  if(info.project.name==='desktop'){
   const cdp=await page.context().newCDPSession(page)
   try{
    await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true})
    // A genuine before/after regression: the old sprite fragments turned into
    // white rectangles under Chromium's forced dark-mode image heuristic.
    for(const selector of ['.ptabs','.metrics','.pbody>div>article']){
     const shot=await page.locator(selector).first().screenshot()
     const fraction=await page.evaluate(async encoded=>{
      const image=new Image();image.src='data:image/png;base64,'+encoded;await image.decode()
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
      const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0)
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
      let white=0
      for(let i=0;i<pixels.length;i+=4)if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>=245)white++
      return white/(canvas.width*canvas.height)
     },shot.toString('base64'))
     expect(fraction,selector+' white artifact fraction').toBeLessThan(.005)
    }
    await page.screenshot({path:'captures/profile-forced-dark.png'})
   }finally{
    await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await cdp.detach()
   }
  }
  const before=profileRequests
  const action=(name:string)=>page.getByRole('button',{name,exact:true})
  const body=page.locator('.trialBody')
  await action('Simular progressão').click()
  await expect(page.locator('.phero')).toContainText('Nível 1')
  await expect(body).toContainText('Recompensas · 0 / 3')
  for(let n=1;n<=4;n++){
   await action(n%2?'Simular PvE':'Simular PvP').click()
   await expect(page.locator('.phero')).toContainText(n*100+' XP')
   await expect(body.locator('[data-earned=true]')).toHaveCount([0,0,1,3,3][n])
   await expect(body).toContainText(Math.min(n,2)+' / 2')
   await expect(body).toContainText(Math.min(n,3)+' / 3')
  }
  await expect(action('Simular PvE')).toBeDisabled()
  await expect(page.locator('.phero')).toContainText('Nível 3')
  await expect(page.locator('.trialBar')).toContainText('XP real desativado')
  expect(await page.locator('.playerDialog').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
  await page.evaluate(async()=>{const art=new Image();art.src='/profile-v01.png';await art.decode()})
  await page.screenshot({path:'captures/trial-'+info.project.name+'.png'})
  for(const [name,label] of Object.entries({'Missões':'2 / 2 · Concluída','Conquistas':'3 / 3 · Concluída','Histórico':'Partida 4','Estatísticas':'6 pontos de ranking · 8 pontos de conquista','Facções':'20 XP','Temporadas':'16 XP','Recompensas':'Moldura'})){
   await page.locator('.ptabs').getByText(name,{exact:true}).click()
   await expect(body).toContainText(label)
  }
  await action('Reiniciar').click()
  await expect(body).toContainText('Recompensas · 0 / 3')
  const arenaOrigin='https://tharis-doom-player-beta-git-codex-player-beta-thilord10-1225.vercel.app'
  await page.context().route(arenaOrigin+'/**',r=>r.fulfill({contentType:'text/html',body:'<body>Simulação</body>'}))
  const popup=page.waitForEvent('popup')
  await action('Abrir Arena Beta').click()
  const arena=await popup
  await arena.waitForURL(arenaOrigin+'/**')
  await arena.evaluate(()=>{
   window.addEventListener('message',e=>{
    if(e.data.type==='profile.receipt'){
     document.body.append(e.data.accepted?'aceito ':'ignorado ')
     return
    }
    if(e.data.type!=='profile.connect')return
    const key=e.data.key
    opener.postMessage({type:'arena.connected',key},e.origin)
    const row={id:'duel',finishedAt:new Date().toISOString(),mode:'pvp',summary:{reason:'round_limit',rounds:15,winner:'player'}}
    for(const msg of [{key:'bad',row:{...row,id:'bad'}},{key,row},{key,row}])
     opener.postMessage({type:'arena.finished',...msg},e.origin)
   })
   opener.postMessage({type:'arena.ready'},document.referrer?new URL(document.referrer).origin:'http://127.0.0.1:4496')
  })
  await expect(page.locator('.trialBar')).toContainText('Arena conectada')
  await expect(page.locator('.trialBar')).toContainText('1 / 4')
  await expect(arena.locator('body')).toContainText('aceito ignorado')
  await arena.close()
  await action('Reiniciar').click()
  const row={id:'arena-1',mode:'free',finishedAt:new Date().toISOString(),summary:{reason:'elimination',winner:null,rounds:6}}
  const name='histórico-da-arena-'+'x'.repeat(80)+'.json'
  const picker=page.getByLabel('Importar histórico (.json)')
  await picker.setInputFiles({name:'erro.json',mimeType:'application/json',buffer:Buffer.from('{')})
  await expect(page.locator('#importResult')).toContainText('Histórico inválido')
  await picker.setInputFiles({name,mimeType:'application/json',
   buffer:Buffer.from(JSON.stringify([{...row,id:'tutorial',mode:'tutorial'},{...row,id:'open',phase:'playing'},row,row]))})
  await expect(page.locator('.trialBar')).toContainText('1 / 4')
  await expect(page.locator('#importResult')).toHaveText(name+' · 1 partida importada')
  for(const width of [320,375,401,info.project.use.viewport!.width]){
   await page.setViewportSize({width,height:844})
   for(const sel of ['.playerDialog','.arenaImport','#importResult'])
    expect(await page.locator(sel).evaluate(e=>e.scrollWidth-e.clientWidth),sel+' '+width).toBeLessThanOrEqual(1)
  }
  await page.setViewportSize(info.project.use.viewport!)
  await page.locator('.trialBar').screenshot({path:'captures/import-'+info.project.name+'.png'})
  await page.locator('.ptabs').getByText('Histórico',{exact:true}).click()
  await expect(body).toContainText('PvE · Empate · 6 rodadas · +100 XP')
  await action('Sair da simulação').click()
  await expect(page.locator('.phero')).toContainText('250 XP')
  await expect(body).toHaveCount(0)
  expect(profileRequests).toBe(before)
  for(const tab of ['Estatísticas','Conquistas','Missões','Histórico','Facções','Temporadas','Personalização','Visão Geral']){
   const button=page.locator('.ptabs').getByText(tab,{exact:true})
   await button.click()
   await expect(button).toHaveAttribute('aria-pressed','true')
   if(tab==='Missões')await expect(page.locator('.pbody')).toContainText('Explorar · 2')
  }
  await page.getByText('Voltar ao menu').click()
  owner=true
  await profile.click()
  await creator.click()
  await expect(page.locator('.creator')).toContainText('pvp · v1 · Inativa')
  await page.getByText('Fechar painel').click()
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

test('Cadastro Firebase isolado, confirmação e reenvio',async({page},info)=>{
 test.skip(info.project.name!=='desktop')
 const email='fixture@example.invalid',user={localId:'fixtureplayer',email,emailVerified:false,providerUserInfo:[{providerId:'password',email}]}
 const config={mode:'firebase',playerRegistration:true,projectId:'testfixture',authDomain:'testfixture.firebaseapp.com',apiKey:'AIza'+'a'.repeat(35),appId:'1:123456:web:abcdef'}
 await page.route('**/identity.json',r=>r.fulfill({json:config}))
 let sent=0,created=0,reads=0
 await page.route('https://firestore.googleapis.com/**',r=>{reads++;return r.abort()})
 await page.route('https://identitytoolkit.googleapis.com/**',r=>{
  const path=new URL(r.request().url()).pathname
  if(path.endsWith(':lookup'))return r.fulfill({json:{users:[user]}})
  if(path.endsWith(':signUp'))created++
  if(path.endsWith(':update'))expect(r.request().postDataJSON().displayName).toBe('Guardião')
  if(path.endsWith(':sendOobCode')){
   expect(r.request().postDataJSON().requestType).toBe('VERIFY_EMAIL')
   sent++
   return r.fulfill({json:{email}})
  }
  return r.fulfill({json:{...user,idToken:'fixture',refreshToken:'fixture',expiresIn:'3600'}})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'Criar conta'}).click()
 await page.getByLabel('Nome de jogador').fill('Guardião')
 await page.getByLabel('E-mail').fill(email)
 const password=page.getByLabel('Senha',{exact:true})
 await password.fill('fixture-only')
 await page.getByLabel('Confirmar senha').fill('different')
 const submit=page.getByRole('button',{name:'Cadastrar jogador'})
 await submit.click()
 await expect(page.getByRole('alert')).toContainText('não coincidem')
 expect(created).toBe(0)
 await password.fill('fixture-only')
 await page.getByLabel('Confirmar senha').fill('fixture-only')
 await submit.click()
 await expect(page.getByRole('status')).toContainText('Confira seu e-mail')
 await page.getByLabel('E-mail').fill(email)
 await password.fill('fixture-only')
 await page.getByText('Reenviar confirmação').click()
 await expect(page.getByRole('status')).toContainText('pendente')
 expect([created,sent,reads]).toEqual([1,2,0])
 await expect(page.locator('nav')).toHaveCount(0)
})
