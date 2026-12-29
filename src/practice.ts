/// <reference types="vite/client" />
import type {Card} from './catalog'
import {lockReason} from './forgeRules'

// Only the explicitly built domestic desktop preview has loaned cards.
export const practice=import.meta.env.VITE_HOME_PRACTICE==='1' &&
 /^(127\.0\.0\.1|localhost|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname) &&
 matchMedia('(min-width:841px) and (orientation:landscape)').matches

export function copies(n:number){
 return practice?Math.max(3,n):n
}

export function practiceDecks(cards:Card[]){
 // Keep creatures playable. Other types are separate editable collections.
 const groups:Card[][]=[]
 for(const card of [...cards].sort((a,b)=>Number(a.cost)-Number(b.cost))){
  const group=groups.find(deck=>deck.length<10&&
   (deck[0].type==='Criatura')===(card.type==='Criatura')&&!lockReason(deck,card))
  if(group)group.push(card)
  else groups.push([card])
 }
 return groups.sort((a,b)=>Number(b[0].type==='Criatura')-Number(a[0].type==='Criatura')||b.length-a.length)
  .map((deck,i)=>({
   name:(deck[0].type==='Criatura'?'Treino ':'Acervo ')+(i+1)+' · '+deck.length*3+' cartas',
   slot:9000+i,entries:Object.fromEntries(deck.map(c=>[c.id,3]))
  }))
}
