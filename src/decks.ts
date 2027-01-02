import {type Card,quantities,playable} from './catalog'
import {lockReason} from './forgeRules'
export type Deck={name:string,entries?:Record<string,number>}
export function decks(input:unknown):Deck[]|undefined{
 if(Array.isArray(input))return input.map(d=>({name:typeof d?.name==='string'?d.name:'Sem nome',entries:quantities(d?.cards)}))
}
export function check(deck:Deck|undefined,card:Card,all:Card[],owned?:Record<string,number>){
 if(!playable(card))return card.name+' indisponível para baralhos.'
 if(!deck?.entries||!owned)return 'Selecione um baralho com inventário disponível.'
 const existing:Card[]=[]
 for(const [id,n] of Object.entries(deck.entries)){
  const c=all.find(v=>v.id===id)
  if(!c||!playable(c)||n<1||n>(owned[id]??0)||lockReason(existing,c))return 'Revise as cartas deste baralho no gerenciador.'
  existing.push(c)
 }
 if((deck.entries[card.id]??0)>=(owned[card.id]??0))return 'Nenhuma cópia disponível.'
 return lockReason(existing,card)
}
