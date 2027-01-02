declare const __HOSTED_CATALOG__:boolean
import registry from './battleCards.json' with {type:'json'}
export type Card=Record<'id'|'asset'|'version'|'name'|'type'|'rarity'|'cost'|'faction'|'alignment'|'effect'|'flavor'|'power'|'life'|'defense',string>&{battlePending?:boolean,sourceRevision?:string,collectionName?:string,quickMagic?:boolean,deckFocus?:{x:number,y:number,zoom:number}}
export const revision='c3f5f2ebf51638b35f850c759062da812d8ece54'
export function decode(input:{revision:string,cards:Card[]}){
 if(!/^([a-f0-9]{40})$/.test(input.revision)||!Array.isArray(input.cards))throw Error()
 const seen=new Set<string>()
 return input.cards.map(c=>{
  if(c.sourceRevision!==undefined&&c.sourceRevision!==input.revision)throw Error()
  if(!/^[\w-]+$/.test(c.id)||seen.has(c.id)||!c.name||
   ![c.asset,c.version].every(v=>/^[a-f0-9]{64}$/.test(v))||
   !'id name type rarity faction cost effect flavor alignment power defense life'.split(' ').every(k=>typeof c[k as keyof Card]==='string'))throw Error()
  seen.add(c.id)
  const title=registry[c.id as keyof typeof registry]?.title
  if(title&&input.revision===revision)return {...c,name:title}
  return c
 })
}
export function playable(card:Card){
 const rule=registry[card.id as keyof typeof registry]
 return !card.battlePending&&(card.type==='Criatura'||!!rule&&rule.effect!=='calamity')
}

export function watchCatalog(receive:(cards:Card[])=>void,fail:()=>void){
 let active=true,busy=false,timer=0
 const refresh=async()=>{
  if(!active||busy||document.hidden)return
  busy=true
  window.clearTimeout(timer)
  try{
   const result=await catalog()
   if(active)receive(result.cards)
  }catch{if(active)fail()}
  finally{
   busy=false
   if(active&&matchMedia('(min-width:841px) and (orientation:landscape)').matches)
    timer=window.setTimeout(refresh,120000)
  }
 }
 void refresh()
 document.addEventListener('visibilitychange',refresh)
 return ()=>{active=false;window.clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
}

export async function catalog(){
 const key='tharis:catalog:'+revision
 try{
  const r=await fetch(__HOSTED_CATALOG__?'/api/catalog':'/catalog/index.json',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(25000)})
  if(!r.ok)throw Error()
  const input=await r.json()
  const cards=decode(input)
  try{localStorage.setItem(key,JSON.stringify({revision:input.revision,cards}))}catch{}
  return {cards,revision:input.revision,stale:input.stale===true,pending:input.pending===true}
 }catch{
  try{
   const input=JSON.parse(localStorage.getItem(key)??'null')
   return {cards:decode(input),revision:input.revision,stale:true,pending:false}
  }catch{
   if(!__HOSTED_CATALOG__)throw Error()
   const input=await (await fetch('/catalog/index.json',{credentials:'same-origin'})).json()
   return {cards:decode(input),revision:input.revision,stale:true,pending:false}
  }
 }
}
export function quantities(rows:unknown){
 if(!Array.isArray(rows))return
 const counts:Record<string,number>=Object.create(null)
 for(const r of rows){
  if(typeof r?.card_id!=='string'||!Number.isSafeInteger(r.quantity)||r.quantity<0||r.card_id in counts)return
  counts[r.card_id]=r.quantity
 }
 return counts
}
export const fold=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()


export function cardArt(c:Card){
 return c.sourceRevision?'https://raw.githubusercontent.com/lordsaruman/tharis-doom-library/'+c.sourceRevision+'/artes/'+c.asset+'.png':'/catalog/'+c.asset+'.png'
}
