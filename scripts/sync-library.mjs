import {readFileSync,existsSync,mkdirSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {withRenderer} from './forge-render.mjs'

import {repo,ref,read,valid,project} from './catalog-projection.mjs'
export {project,gallery} from './catalog-projection.mjs'

export function liveCatalog(root,source=read){
 const dir=join(root,'node_modules','.tharis-library-insignias-v3')
 const manifest=join(dir,'index.json')
 const bundled=JSON.parse(readFileSync(join(root,'public/catalog/index.json')))
 const image=asset=>join(dir,asset+'.png')
 let current=bundled,checking,lastCheck=0,problem=false
 try{
  const cached=JSON.parse(readFileSync(manifest))
  valid(/^[a-f0-9]{40}$/.test(cached.revision)&&cached.cards.every(c=>/^[a-f0-9]{64}$/.test(c.asset)&&
   (existsSync(image(c.asset))||existsSync(join(root,'public/catalog',c.asset+'.png')))))
  current=cached
 }catch{}
 async function update(){
  const head=JSON.parse(await source(ref)).object.sha
  valid(/^[a-f0-9]{40}$/.test(head))
  if(head!==current.revision){
   mkdirSync(dir,{recursive:true})
   const base='https://raw.githubusercontent.com/'+repo+'/'+head+'/'
   const next=head===bundled.revision?bundled:await project(head,current,p=>source(base+p),
    work=>withRenderer(join(root,'..'),work),(asset,png)=>writeFileSync(image(asset),png))
   writeFileSync(manifest+'.tmp',JSON.stringify(next))
   renameSync(manifest+'.tmp',manifest)
   current=next
  }
  problem=false
 }
 return async function middleware(req,res,next){
  const path=req.url.split('?')[0]
  if(req.method!=='GET')return next()
  const match=/^\/catalog\/([a-f0-9]{64})\.png$/.exec(path)
  if(match&&current.cards.some(c=>c.asset===match[1])&&existsSync(image(match[1]))){
   res.setHeader('Content-Type','image/png')
   return res.end(readFileSync(image(match[1])))
  }
  if(path!=='/catalog/index.json')return next()
  if(!checking&&Date.now()-lastCheck>=110000){
   lastCheck=Date.now()
   checking=update().catch(e=>{problem=true;console.warn('Library:',e.message)}).finally(()=>{checking=undefined})
  }
  if(checking)await Promise.race([checking,new Promise(resolve=>setTimeout(resolve,1500))])
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify({...current,stale:problem,pending:!!checking}))
 }
}
