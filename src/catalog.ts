import registry from './battleCards.json'
export type Card=Record<'id'|'asset'|'version'|'name'|'type'|'rarity'|'cost'|'faction'|'alignment'|'effect'|'flavor'|'power'|'life'|'defense',string>&{collectionName?:string,quickMagic?:boolean,deckFocus?:{x:number,y:number,zoom:number}}
export const revision='8193fd2d9826737f0a4f31dfc5d71b71f8b9f5ff'
export function decode(input:{revision:string,cards:Card[]}){
 if(!/^([a-f0-9]{40})$/.test(input.revision)||!Array.isArray(input.cards))throw Error()
 const seen=new Set<string>()
 return input.cards.map(c=>{
  if(!/^[\w-]+$/.test(c.id)||seen.has(c.id)||!c.name||
   ![c.asset,c.version].every(v=>/^[a-f0-9]{64}$/.test(v))||
   !'id name type rarity faction cost effect flavor alignment power defense life'.split(' ').every(k=>typeof c[k as keyof Card]==='string'))throw Error()
  seen.add(c.id)
  const title=registry[c.id as keyof typeof registry]?.title
  if(title)return {...c,name:title}
  return c
 })
}
export async function catalog(){
 const key='tharis:catalog:'+revision
 try{
  const r=await fetch('/catalog/index.json',{cache:'no-store',credentials:'omit'})
  if(!r.ok)throw Error()
  const input=await r.json()
  const cards=decode(input)
  try{localStorage.setItem(key,JSON.stringify({revision:input.revision,cards}))}catch{}
  return {cards,revision:input.revision,stale:input.stale===true,pending:input.pending===true}
 }catch{
  const input=JSON.parse(localStorage.getItem(key)??'null')
  return {cards:decode(input),revision:input.revision,stale:true,pending:false}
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

