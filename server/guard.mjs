import {isSlot} from './board.mjs'
import {enterField,canAct} from './castle.mjs'
import {effectiveCost} from './arena-engine.mjs'
export const modes=['Sentinela','Protetor','Vingador']
export function guard(s,actor,{move,from,to,mode}){
 const p=s.players[actor],g=p.field[10]
 if(move==='deploy'){
  if(!g||!canAct(g)||!Number.isInteger(to)||!isSlot(p,to)||p.field[to])throw Error()
  g.spent=true;g.ready=false;p.field[to]=g;p.field[10]=null;delete p.guard
  return 'Saída da guarnição'
 }
 if(!modes.includes(mode))throw Error()
 if(move==='guardMode'){
  if(!canAct(g)||p.guard===mode)throw Error()
  g.spent=true;g.ready=false
 }else{
  if(g||!Number.isInteger(from)||from<0||from>9)throw Error()
  if(move==='guardHand'){
   const card=p.hand[from]
   if(!card||card.effect)throw Error()
   const cost=effectiveCost(s,actor,card)
   if(cost>p.supplies)throw Error()
   p.hand.splice(from,1);p.supplies-=cost
   p.field[10]=enterField(card,actor)
  }else if(move==='guardField'){
   const u=p.field[from]
   if(!canAct(u))throw Error()
   u.spent=true;u.ready=false;u.shadows=false;p.field[10]=u;p.field[from]=null
  }else throw Error()
 }
 p.guard=mode
 return 'Guarnição · '+mode
}
