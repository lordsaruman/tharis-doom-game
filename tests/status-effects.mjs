import {createLobby} from '../server/lobby.mjs'
import assert from 'node:assert/strict'
function scenario(bot){
 let time=0
 const solo=bot>=0,l=createLobby(()=>time,true),entries={'1b6cdf54-9f85-462a-a68d-c138bbf792ee':20}
 const call=(id,action='status',opts={})=>{time+=601;return l(id,{action,...opts})}
 if(solo)call('a','solo',{deck:0,bot,entries})
 else{
 const {code}=call('a','create',{deck:0,entries})
 const {match}=call('b','join',{code,deck:0,entries})
 for(const id of ['a','b'])call(id,'confirm',{match})
 }
 const snap=()=>solo?[call('a').battle]:[call('a').battle,call('b').battle]
 function play(id,move,extra={}){
 const {match,battle}=call(id)
 return call(id,'play',{match,version:battle.version,move,...extra}).battle
 }
 play('a','mulligan',{indices:[]})
 if(!solo)play('b','mulligan',{indices:[]})
 function wait(id){
 for(let i=0;i<120;i++){
 const b=call(id).battle
 if(b.result)return false
 if(b.response?.priority)play(id,'passResponse')
 else if(b.turn&&!b.response)return true
 else if(!solo)return false
 }
 return false
 }
 for(let n=0;n<12;n++){
 if(!wait('a'))return
 if(call('a').battle.self.supplies>=7)break
 play('a','endTurn')
 if(!solo)play('b','endTurn')
 }
 const before=snap()
 play('a','summon',{from:0,to:5})
 const both=snap()
 play('a','endTurn')
 if(!solo){play('b','summon',{from:0,to:0});play('b','endTurn')}
 if(!wait('a'))return
 const clear=snap()
 const to=clear[0].other.field.findIndex(u=>u?.target&&u.defense>0)
 if(to<0)return
 play('a','attack',{from:5,to})
 for(let n=0;n<6;n++){
 const b=call('a').battle
 if(!b.response)break
 if(b.response.priority)play('a','passResponse')
 else if(!solo)play('b','passResponse')
 }
 const broken=snap()
 for(const [j,k] of (solo?['self']:['self','other']).entries()){
 const unit=v=>v[j][k].field[5]
 assert.deepEqual(unit(both).states,['Sombras','Barreira'])
 assert.deepEqual(unit(clear).states,['Barreira'])
 assert.deepEqual(unit(broken).states,[])
 assert.equal(unit(broken).life,unit(both).life)
 assert.ok(broken[j].events.some(e=>e.type==='PREVENTED'&&e.slot===5&&e.own===(j===0)))
 }
 return [before,both,clear,broken]
}
const cases=[]
for(const bot of [-1,0,1]){
 let result
 for(let n=0;n<10&&!result;n++)result=scenario(bot)
 assert.ok(result)
 cases.push(result)
 console.log(bot,result.map(s=>s[0].version),result.at(-1)[0].events.slice(-5).map(e=>e.type))
}
import {startDuel,command,view,prepareDeck} from '../server/battle.mjs'
import {practiceAction} from '../server/practice-ai.mjs'
import {enterField} from '../server/castle.mjs'
import {resolveEffect} from '../server/spells.mjs'
import {readFileSync} from 'node:fs'
const cards=JSON.parse(readFileSync('public/catalog/index.json')).cards.filter(c=>c.type==='Criatura'&&c.trait)
function matrix(bot){
 const d=startDuel(0,Math.max(0,bot),'V6')
 command(d,'player',{move:'mulligan',indices:[],version:0})
 command(d,'enemy',bot<0?{move:'mulligan',indices:[],version:1}:practiceAction(view(d,'enemy')))
 const {player:p,enemy:q}=d.state.players
 function put(side,slot,name){
  const card=prepareDeck({[cards.find(c=>c.name===name).id]:1})[0]
  return d.state.players[side].field[slot]=enterField({...card,instanceId:side+slot},side,slot>=5)
 }
 put('player',0,'Templário dos Purificadores')
 put('player',5,'Shiera Silverheir')
 put('player',1,'Chanceler Liena Soth')
 put('enemy',0,'Grã-Mestra Meredith').life=4
 put('enemy',1,'Chanceler Liena Soth')
 put('enemy',6,'Shiera Silverheir').shadows=false
 const spell=(side,effect,i,j)=>resolveEffect(d.state,side,{name:effect,instanceId:effect},effect,{i,j},{points:10},()=>10,()=>{})
 spell('player','barrier',0)
 spell('player','copy',6,8)
 spell('player','pierce',8)
 spell('player','blast',6,1)
 spell('player','sleeping',6)
 const snap=()=>['player','enemy'].map(side=>view(d,side))
 const all=snap()
 assert.ok(all[0].other.field[6].states.includes('Presa'))
 spell('enemy','ray',0)
 command(d,'player',{version:d.version,move:'endTurn'})
 const healed=snap()
 assert.ok(healed[0].events.some(e=>e.type==='HEALED'))
 assert.deepEqual(healed[0].self.field[0].states,['Barreira'])
 return [all,healed]
}
import {createServer} from 'vite'
import {chromium,expect} from '@playwright/test'
async function catalogue(page,bot){
 const d=startDuel(0,Math.max(0,bot),'V6')
 command(d,'player',{move:'mulligan',indices:[],version:0})
 command(d,'enemy',bot<0?{move:'mulligan',indices:[],version:1}:practiceAction(view(d,'enemy')))
 const slots=d.state.players.player.board.slots
 const glyphs=new Set()
 for(let offset=0;offset<cards.length;offset+=slots.length){
  const batch=cards.slice(offset,offset+slots.length)
  for(const side of ['player','enemy']){
   const field=d.state.players[side].field
   field.fill(null)
   batch.forEach((c,i)=>{
    const unit=enterField({...prepareDeck({[c.id]:1})[0],instanceId:side+c.id},side)
    field[slots[i]]=unit
   })
  }
  const g=view(d,'player')
  await page.evaluate(g=>window.paint(g),g)
  const key=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const expected=batch.map((_,i)=>g.self.field[slots[i]].traits.map(key).filter(t=>!['BARREIRA','BASTIAO','BARREIRA MAGICA'].includes(t)))
  expected.flat().forEach(t=>glyphs.add(t))
  for(const side of ['self','other']){
   const row=page.locator('.lane button[data-side="'+side+'"]')
   await expect(row.locator('.traitSeal')).toHaveCount(expected.flat().length)
   const count=await row.evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.place,n.querySelectorAll('.traitSeal').length])))
   expected.forEach((traits,i)=>assert.equal(count[slots[i]],traits.length))
  }
 }
 assert.equal(glyphs.size,23)
 console.log('catalogue OK',bot,cards.length,glyphs.size)
}

const server=await createServer({cacheDir:'node_modules/.vite-fxcheck',plugins:[{name:'board-test',enforce:'pre',load(id){if(id.endsWith('/src/main.tsx'))return `
import {BattleBoard} from './BattleBoard'
import React from 'react'
import {createRoot} from 'react-dom/client'
const root=createRoot(document.querySelector('#root'))
window.paint=game=>root.render(React.createElement(BattleBoard,{game,opponent:'Rival',send:()=>{},message:''}))
`}}],server:{watch:null,hmr:false,host:'127.0.0.1',port:4348}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
for(const bot of [-1,0,1]){
 const [all,healed]=matrix(bot)
 for(const j of [0,1]){
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 try{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:60000})
 await p.waitForFunction(()=>window.paint!==undefined)
 const paint=g=>p.evaluate(data=>window.paint(data),g)
 await paint(all[j])
 const slot=(side,i)=>p.locator('[data-side="'+(side===j?'self':'other')+'"][data-place="'+i+'"]')
 for(const [side,index,effects] of [[0,0,['arcaneRing','wardShell']],[0,5,['shadeMist','wardShell','aegis']],[0,8,['specter','lance','wardShell']],[1,6,['vertigo','restraint','slumber','aegis','wardShell']]]){
  for(const name of effects)await expect(slot(side,index).locator('.'+name)).toBeVisible()
  await expect(slot(side,index).locator('.unitFrame strong')).toHaveCount(4)
 }
 await expect(slot(0,1).locator('.traitSeal')).toHaveCount(2)
 await expect(slot(1,0).locator('.traitSeal')).toHaveCount(2)
 const r=await slot(1,6).boundingBox()
 await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
 for(const s of ['sono','presa','atordoada'])await expect(p.locator('.fieldDetails')).toContainText(s,{ignoreCase:true})
 await expect(slot(1,6).locator('em')).toHaveAttribute('data-count','5 efeitos')
 if(bot===-1&&j===0)await p.waitForTimeout(1800)
 if(bot===-1&&j===0)await p.screenshot({path:'captures/status-stack.png',clip:{x:420,y:175,width:600,height:530}})
 await p.evaluate(()=>new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains('healBurst'))window.heal=true}).observe(document.querySelector('.battle'),{childList:true}))
 await paint(healed[j])
 await p.waitForFunction(()=>window.heal,null,{timeout:15000})
 await expect(slot(0,0).locator('.arcaneRing')).toHaveCount(0)
 await expect(slot(0,0).locator('.wardShell')).toBeVisible()
 await expect(p.locator('.healBurst')).toHaveCount(0,{timeout:15000})
 assert.deepEqual(errors,[])
 if(j===0)await catalogue(p,bot)
 console.log('matrix OK',bot,j)
 }finally{await p.close()}
 }
}

for(const [i,views] of cases.entries())for(const [j,k] of (i?['self']:['self','other']).entries()){
const p=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:60000})
await p.waitForFunction(()=>window.paint!==undefined)
const show=n=>p.evaluate(g=>window.paint(g),views[n][j])
await show(0)
await p.waitForSelector('.battle')
const slot=p.locator('[data-side="'+k+'"][data-place="5"]')
await slot.evaluate(el=>{
 window.log=[]
 for(const type of ['animationstart','transitionstart'])document.addEventListener(type,e=>{
 if(el.contains(e.target))window.log.push(e.animationName||e.propertyName)
 })
 new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{
 if(n.classList?.contains('wardBurst')&&Math.abs(n.getBoundingClientRect().left-el.getBoundingClientRect().left)<2&&Math.abs(n.getBoundingClientRect().top-el.getBoundingClientRect().top)<12)window.log.push('burst'+n.children.length)
 }))).observe(document.querySelector('.battle'),{childList:true})
})
await show(1)
const mist=slot.locator('.shadeMist'),ward=slot.locator('.wardShell')
await expect(ward).toBeVisible()
await expect(mist).toHaveCSS('opacity','1')
await p.waitForTimeout(1700)
const combined=await slot.evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName))
assert.ok(combined.includes('mistRise')&&combined.includes('wardOrbit'))
await show(2)
await expect(mist).toBeHidden()
await expect(ward).toBeVisible()
await p.waitForTimeout(1000)
await show(3)
await expect(ward).toHaveCount(0)
await p.waitForFunction(()=>window.log.includes('burst12'),null,{timeout:12000})
await expect(p.locator('.wardBurst')).toHaveCount(0)
const log=await p.evaluate(()=>window.log)
console.log(i,k,log)
assert.ok(log.includes('wardForm')&&log.filter(x=>x==='opacity').length>=2)
assert.deepEqual(errors,[])
await p.close()
}
}finally{await browser.close();await server.close()}
