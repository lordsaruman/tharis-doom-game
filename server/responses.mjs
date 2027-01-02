import {canAct,castleExposed,rival,siege} from './castle.mjs'
import {choices,resolveEffect} from './spells.mjs'
import {attacks} from './forecast.mjs'
import {emit} from './uxb.mjs'
import {attack,canTargetOfficial,effectiveCost,effectiveStats} from './arena-engine.mjs'

// Only resolvers that finish without a second private decision are eligible.
export const supported=new Set(['barrier','ray','blast','storm','blades','pierce','protect','dome','judgment','rescue','copy'])
export function prepare(s,side,{from,to}){
 const p=s.players[side],card=p.hand[from]
 if(p.board.version!=='V6'||!Number.isInteger(from)||!Number.isInteger(to)||p.quick[to]!==null||
    card?.kind!=='spell'||!card.quickMagic||!supported.has(card.effect))throw Error()
 p.quick[to]=p.hand.splice(from,1)[0]
 return 'Magia preparada'
}
function valid(s,a){
 const p=s.players[a.side],u=p.field[a.from],q=s.players[rival(a.side)]
 if(!p.board.slots.includes(a.from)||!canAct(u)||u.card.instanceId!==a.source)return false
 if(a.move==='siege')return castleExposed(q)
 return Number.isInteger(a.to)&&q.field[a.to]?.card.instanceId===a.target&&canTargetOfficial(s,a.side,a.from,a.to)
}
export function declare(s,side,{move,from,to}){
 const u=s.players[side].field[from],other=rival(side),v=s.players[other].field[to]
 const a={side,move,from,to,source:u?.card.instanceId,target:v?.card.instanceId}
 if(!valid(s,a))throw Error()
 u.shadows=false
 const label=u.card.name+' → '+(move==='siege'?'Castelo':v.card.name)
 emit(s,'ATTACK_DECLARED',side,'Ataque declarado · '+label,{from,to:move==='siege'?'castle':to})
 const preview=attacks(s,side)[from]?.[move==='siege'?'castle':to]
 s.response={a,label,preview,priority:other,passes:0,queue:[]}
 return label
}
function refs(s,side,effect,option){
 const p=s.players[side],q=s.players[rival(side)]
 const own=['blades','pierce','barrier'].includes(effect)||effect==='rescue'&&option.j===undefined
 const ids=[(own?p:q).field[option.i]?.card.instanceId]
 if(effect==='blast')ids.push(q.field[option.j]?.card.instanceId)
 return ids
}
function activate(s,side,from,to){
 const w=s.response,p=s.players[side],card=p.quick[from]
 if(!Number.isInteger(from)||!Number.isInteger(to)||!card?.quickMagic||!supported.has(card.effect))throw Error()
 const cost=effectiveCost(s,side,card),option=choices(s,side,card.effect)[to]
 if(!option||p.supplies<cost)throw Error()
 p.supplies-=cost
 p.quick[from]=null
 w.queue.push({side,card,option,ids:refs(s,side,card.effect,option)})
 w.passes=0
 w.priority=rival(side)
 emit(s,'QUICK_ACTIVATED',side,card.name+' · '+option.label)
 return 'Ativada · '+card.name
}
function resolve(s,{side,card,option,ids}){
 const p=s.players[side],effect=card.effect
 const legal=choices(s,side,effect).find(o=>o.i===option.i&&o.j===option.j)
 if(!legal||refs(s,side,effect,legal).some((id,i)=>id!==ids[i])){
  p.graveyard.push(card)
  emit(s,'SPELL_CANCELLED',side,card.name+' sem alvo')
  return card.name+' sem alvo'
 }
 if(effect!=='copy')p.graveyard.push(card)
 emit(s,'QUICK_RESOLVED',side,'Resolução · '+card.name)
 return resolveEffect(s,side,card,effect,legal)
}
// Skip only priorities with no legal activation. Two passes resolve the queue.
export function skipUnavailable(s,last){
 while(s.response){
  const side=s.response.priority,p=s.players[side]
  if(p.quick.some(c=>c?.quickMagic&&supported.has(c.effect)&&
    p.supplies>=effectiveCost(s,side,c)&&choices(s,side,c.effect).length))break
  const result=pass(s,side,false)
  if(!s.response)return result
 }
 return last
}
export function respond(s,side,{move,from,to}){
 const w=s.response
 if(side!==w.priority)throw Error()
 if(move==='activate')return activate(s,side,from,to)
 if(move!=='passResponse')throw Error()
 return pass(s,side,true)
}
function pass(s,side,manual){
 const w=s.response
 w.priority=rival(side)
 if(manual)emit(s,'RESPONSE_PASS',side,'Passou a resposta')
 if(++w.passes<2)return 'Primeiro passe'
 delete s.response
 const {a}=w,results=w.queue.map(item=>resolve(s,item))
 if(!valid(s,a)){
  const u=s.players[a.side].field[a.from]
  if(u&&u.card.instanceId===a.source){u.spent=true;u.ready=false}
  emit(s,'ATTACK_CANCELLED',a.side,'Ataque cancelado · ação consumida')
  results.push('Ataque cancelado')
 }else if(a.move==='siege'){
  const [{damage,counter}]=siege(s,a.side,a.from,effectiveStats)
  results.push('Castelo −'+damage+(counter?' · Revide '+counter:''))
 }else{
  const events=attack(s,a.side,a.from,a.to)
  const hits=events.filter(e=>e.type==='creature.damaged')
  results.push('Ataque · '+hits.filter(e=>e.player!==a.side).map(e=>e.damage).join(' / ')+
   ' · Retaliação '+(hits.find(e=>e.player===a.side)?.damage??0))
 }
 return results.join(' · ')
}
export function responseView(s,side){
 const w=s.response
 return w&&{label:w.label,preview:w.preview,priority:w.priority===side,passes:w.passes,
  queue:w.queue.map(x=>({own:x.side===side,name:x.card.name,target:x.option.label}))}
}
