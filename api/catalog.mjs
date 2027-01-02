import {readFileSync} from 'node:fs'
import {repo,ref,read,valid,project} from '../scripts/catalog-projection.mjs'

const bundled=JSON.parse(readFileSync(new URL('../public/catalog/index.json',import.meta.url),'utf8'))
export function reader(source=read){
 let current=bundled,checking,until=0
 async function refresh(){
  const head=JSON.parse(await source(ref)).object.sha
  valid(/^[a-f0-9]{40}$/.test(head))
  if(head===bundled.revision)return bundled
  if(head===current.revision)return current
  const base='https://raw.githubusercontent.com/'+repo+'/'+head+'/'
  const next=await project(head,current,path=>source(base+path),
   ()=>{throw Error('Publicação sem PNG da Forja')},()=>{})
  const local=new Set(bundled.cards.map(c=>c.asset))
  const versions=new Map(bundled.cards.map(c=>[c.id,c.version]))
  return {...next,cards:next.cards.map(({sourceRevision,battlePending,...c})=>({
   ...c,...(!local.has(c.asset)?{sourceRevision:head}:{}),
   ...(versions.get(c.id)!==c.version?{battlePending:true}:{})
  }))}
 }
 return async function load(){
  if(Date.now()<until)return current
  checking??=refresh().then(value=>{current=value;until=Date.now()+90000;return value})
   .finally(()=>{checking=undefined})
  return checking
 }
}
const load=reader()
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).end()
 try{
  const result=await load()
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=25')
  return res.status(200).json(result)
 }catch{
  res.setHeader('Cache-Control','no-store')
  return res.status(503).json({error:'Acervo temporariamente indisponível'})
 }
}
