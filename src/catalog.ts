declare const __HOSTED_CATALOG__:boolean
export type Card={sourceRevision?:string}&Record<'id'|'asset'|'version'|'name'|'type'|'rarity'|'cost'|'faction'|'alignment'|'effect'|'flavor'|'power'|'life'|'defense',string>
export const revision='074ca18d389751c74b87a2ada202710c1e616940'
export function decode(input:{revision:string,cards:Card[]}){
 if(!/^([a-f0-9]{40})$/.test(input.revision)||!Array.isArray(input.cards))throw Error()
 const seen=new Set<string>()
 return input.cards.map(c=>{
  if(c.sourceRevision!==undefined&&c.sourceRevision!==input.revision)throw Error()
  if(!/^[\w-]+$/.test(c.id)||seen.has(c.id)||!c.name||
   ![c.asset,c.version].every(v=>/^[a-f0-9]{64}$/.test(v))||
   !'id name type rarity faction cost effect flavor alignment power defense life'.split(' ').every(k=>typeof c[k as keyof Card]==='string'))throw Error()
  seen.add(c.id)
  return c
 })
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

