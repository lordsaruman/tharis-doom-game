/// <reference types="vite/client" />
import registry from './battleCards.json'
import type {Card} from './catalog'
import {lockReason} from './forgeRules'

// Temporary desktop loans. Never written to the player's inventory.
export const practice=(import.meta.env.VITE_BETA_LOANS==='preview' || import.meta.env.VITE_HOME_PRACTICE==='1' &&
 /^(127\.0\.0\.1|localhost|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(location.hostname)) &&
 matchMedia('(min-width:841px) and (orientation:landscape)').matches

export function copies(n:number){
 return practice?Math.max(3,n):n
}

export function practiceDecks(cards:Card[]){
 // First offer a mixed practice deck for each alignment with enough compatible cards.
 const playable=cards.filter(c=>registry[c.id as keyof typeof registry]?.effect!=='calamity')
 const mixed=['Monte Celéstia','Moiras'].map((faction,i)=>{
  const selected:Card[]=[]
  const troops=playable.filter(c=>c.type==='Criatura'&&(c.faction===faction||!c.faction)).sort((a,b)=>+a.cost- +b.cost)
  for(const c of [...troops.slice(0,10),...playable.filter(c=>c.type!=='Criatura')]){
   if(!lockReason(selected,c))selected.push(c)
  }
  return {slot:9000+i,name:faction+' · '+selected.length*3+' cartas',entries:Object.fromEntries(selected.map(c=>[c.id,3]))}
 }).filter(d=>Object.keys(d.entries).length>=14)
 const groups:Card[][]=[]
 for(const card of [...playable].sort((a,b)=>Number(a.cost)-Number(b.cost))){
  const group=groups.find(deck=>deck.length<10&&
   (deck[0].type==='Criatura')===(card.type==='Criatura')&&!lockReason(deck,card))
  if(group)group.push(card)
  else groups.push([card])
 }
 return [...mixed,...groups.sort((a,b)=>Number(b[0].type==='Criatura')-Number(a[0].type==='Criatura')||b.length-a.length)
  .map((deck,i)=>({
   name:(deck[0].type==='Criatura'?'Treino ':'Acervo ')+(i+1)+' · '+deck.length*3+' cartas',
   slot:9010+i,entries:Object.fromEntries(deck.map(c=>[c.id,3]))
  }))]
}
