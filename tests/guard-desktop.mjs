import {startDuel,command,view} from '../server/battle.mjs'
import {enterField} from '../server/castle.mjs'
import {createServer} from 'vite'
import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
const server=await createServer({cacheDir:'node_modules/.vite-guard',plugins:[{name:'guard-demo',enforce:'pre',load(id){if(id.endsWith('/src/main.tsx'))return `
import './style.css'
import './panels.css'
import {BattleBoard} from './BattleBoard'
import React from 'react'
import {createRoot} from 'react-dom/client'
const root=createRoot(document.querySelector('#root'))
window.paint=game=>root.render(React.createElement(BattleBoard,{key:innerWidth,game,opponent:'Rival',send:m=>window.move=m,message:''}))
`}}],server:{watch:null,hmr:false,host:'127.0.0.1',port:4357}})
await server.listen()
try{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(()=>!!window.paint)
  for(const [width,height] of [[1103,696],[1440,900],[1920,1080]]){
   await p.setViewportSize({width,height})
   const d=startDuel(0,1,'V6')
   for(const side of ['player','enemy'])command(d,side,{move:'mulligan',indices:[],version:d.version})
   const a=d.state.players.player
   a.field[10]={...enterField(a.hand.shift(),'player'),ready:true,spent:false}
   a.guard='Sentinela'
   await p.evaluate(g=>window.paint(g),view(d,'player'))
   await p.locator('.guardSlot[data-side=self][aria-disabled=false]').click()
   const dialog=p.locator('.guardChoice')
   await expect(dialog).toBeVisible()
   assert.ok(await dialog.evaluate(el=>el.scrollWidth===el.clientWidth&&el.scrollHeight===el.clientHeight&&[...el.querySelectorAll('.guardModes button')].every(b=>b.offsetWidth===b.offsetHeight&&b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight&&b.querySelector('span').getBoundingClientRect().bottom<=b.getBoundingClientRect().bottom&&b.querySelector('b').scrollWidth<=b.clientWidth)))
   await dialog.getByText('Mover para o campo').click()
   await expect(p.locator('.guardDestination')).toHaveCount(8)
   await p.locator('.guardDestination[data-place="0"]').click()
   const move=await p.evaluate(()=>window.move)
   assert.deepEqual(move,{move:'deploy',from:10,to:0})
   command(d,'player',{...move,version:d.version})
   assert.ok(d.state.players.player.field[0]&&!d.state.players.player.field[10])
   await p.evaluate(g=>window.paint(g),view(d,'player'))
   console.log(width,height,'OK')
  }
 }finally{await browser.close()}
}finally{await server.close()}
