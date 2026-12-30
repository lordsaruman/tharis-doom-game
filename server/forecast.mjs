import {attack,effectiveStats,canTargetOfficial} from './arena-engine.mjs'
import {rival,canAct,castleExposed,siege} from './castle.mjs'
import {resolveEffect} from './spells.mjs'

// Project only public combat state. Predictions never draw, roll, or consume live resources.
function snapshot(s){
 const players={}
 for(const [id,p] of Object.entries(s.players))
  players[id]={...p,deck:[],hand:[],quick:[],graveyard:[]}
 return structuredClone({...s,players,log:[],response:undefined,pending:undefined})
}
function life(before,after){
 const hp=after?.life??0
 return before.life+' → '+hp+' PV'+(!hp?' · queda':'')
}
const cache=new WeakMap()
export function attacks(s,side){
 if(cache.has(s))return cache.get(s)
 const p=s.players[side],foe=rival(side),q=s.players[foe],out={}
 for(const i of p.board.slots){
  const u=p.field[i]
  if(!canAct(u))continue
  const targets=out[i]={}
  for(const [j,v] of q.field.entries()){
   if(!v||!canTargetOfficial(s,side,i,j))continue
   const copy=snapshot(s)
   attack(copy,side,i,j)
   const a=copy.players[side],b=copy.players[foe]
   const lines=[v.card.name+' · '+life(v,b.field[j])]
   if(v.barrier||v.shieldUntil)lines.push('Barreira')
   if(u.pierce&&j<5&&q.field[j+5]&&q.field[j+5].life!==b.field[j+5]?.life)
    lines.push('Retaguarda · '+life(q.field[j+5],b.field[j+5]))
   lines.push((u.card.traits?.includes('ATIRADOR')?'Sem revide':'Após revide')+' · '+life(u,a.field[i]))
   targets[j]=lines
  }
  if(castleExposed(q)){
   const copy=snapshot(s)
   siege(copy,side,i,effectiveStats)
   targets.castle=['Castelo · '+life(q.castle,copy.players[foe].castle),'Atacante · '+life(u,copy.players[side].field[i])]
  }
 }
 cache.set(s,out)
 return out
}
const effects={blades:'+2 Defesa',pierce:'Ataque perfurante',barrier:'Recebe Barreira',blast:'Atordoamento',copy:'Cópia e prisão',rescue:'Remove condições negativas',sleeping:'Sono'}
export function spellLabel(s,side,effect,o){
 const q=s.players[rival(side)]
 if(effect==='ray'||effect==='storm'){
  const copy=snapshot(s)
  resolveEffect(copy,side,{name:''},effect,o)
  const lines=q.field.flatMap((u,i)=>!u||effect==='ray'&&i!==o.i?[]:
   [(effect==='storm'?u.card.name+' · ':'')+(u.magicBarrier?'Barreira mágica':u.barrier||u.shieldUntil?'Barreira':life(u,copy.players[q.id].field[i]))])
  return [o.label,...lines].join(' • ')
 }
 if(effect==='miracle'&&o.kill&&q.field[o.i]?.magicBarrier)return o.label+' • Barreira mágica'
 if(!effects[effect])return o.label
 const enemy=['blast','copy','sleeping'].includes(effect)
 const blocked=enemy&&[o.i,effect==='blast'?o.j:null].filter(i=>q.field[i]?.magicBarrier).map(i=>q.field[i].card.name)
 return o.label+' • '+effects[effect]+(blocked?.length?' · Barreira mágica: '+blocked.join(', '):'')
}
