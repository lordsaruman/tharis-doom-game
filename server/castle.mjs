// Manual V4.5 R01.01, R03.05–07, R04.05–07, R06.03 and R07.
export function enterField(card,owner,shadows=false){
 const traits=card.traits??[]
 return {card,owner,life:card.life,ready:false,shadows,
  barrier:traits.includes('BARREIRA')||traits.includes('ESCUDO DIVINO'),
  magicBarrier:traits.some(t=>/^BARREIRA M[AÁ]GICA$/.test(t))}
}
export const rival=side=>side==='player'?'enemy':'player'
export const trait=(unit,key)=>unit?.card.traits?.includes(key)
export const bastion=p=>p.field.slice(0,5).some(u=>trait(u,'BASTIÃO'))
export const activeBuildings=(s,p,effect)=>p.buildings.filter(b=>b.card.effect===effect&&s.round>=b.activeRound).length
export const canAct=u=>!!u?.ready&&!u.stun&&!u.sleep&&!u.captive
export function damage(s,side,unit,amount){
 if(amount<=0)return 0
 if(unit.barrier||unit.shieldUntil){
  emit(s,'PREVENTED',side,unit.card.name+' · Barreira absorveu o dano',{slot:s.players[side].field.indexOf(unit)})
  delete unit.barrier
  delete unit.shieldUntil
  return 0
 }
 const owner=s.players[rival(side)]
 if(unit.card.alignment==='Sombra')amount+=activeBuildings(s,owner,'fort')+2*activeBuildings(s,owner,'sanctuary')
 const lost=Math.min(amount,unit.life)
 unit.life-=lost
 if(lost)emit(s,'DAMAGE',side,unit.card.name+' −'+lost+' PV',{slot:s.players[side].field.indexOf(unit),amount:lost})
 return lost
}
export function onDestruction(s,p,u){
 if(!u.silenced&&u.card.id==='fb5ea68e-abe7-469c-87d3-c434f191414d')drawEvent(s,p,'Abnegação')
}
export function sweep(s){
 const alive=new Set()
 for(const p of Object.values(s.players)){
  for(const [i,u] of p.field.entries()){
   if(!u)continue
   if(u.life>0){alive.add(u.card.instanceId);continue}
   emit(s,'DESTROYED',p.id,u.card.name+' · destruída',{slot:i,image:u.card.fieldImage})
   p.graveyard.push(u.original??u.card)
   onDestruction(s,p,u)
   p.field[i]=null
  }
 }
 for(const p of Object.values(s.players))for(const u of p.field)
  if(u?.captive&&!alive.has(u.captive))delete u.captive
}
export function checkCastles(s){
 const a=s.players.player.castle.life<=0,b=s.players.enemy.castle.life<=0
 if(!a&&!b)return
 s.phase='finished'
 s.result={reason:'castle',winner:a&&b?null:a?'enemy':'player',round:s.round}
}
import {castleLoss,emit,drawEvent} from './uxb.mjs'
export function healCastle(s,side,amount){
 const c=s.players[side].castle
 if(!Number.isSafeInteger(amount)||amount<=0||c.life<=0||s.phase==='finished')return 0
 const restored=Math.min(amount,c.max-c.life)
 if(restored<=0)return 0
 c.life+=restored
 emit(s,'CASTLE_HEALED',side,'Castelo +'+restored+' · '+c.life+' PV',{amount:restored})
 return restored
}
export function hurtCastle(s,side,amount){
 const castle=s.players[side].castle
 if(castle.dome||amount<=0)return 0
 const lost=Math.min(castle.life,amount)
 castle.life-=lost
 castleLoss(s,side,castle.life+lost)
 return lost
}
export const castleExposed=p=>!bastion(p)&&!(p.field[10]&&p.guard==='Sentinela')
export function siege(s,side,from,stats){
 const foe=rival(side),p=s.players[side],q=s.players[foe],u=p.field[from]
 if(!Number.isInteger(from)||from<0||from>=10||!canAct(u)||!castleExposed(q))throw Error()
 u.spent=true;u.ready=false
 u.shadows=false
 const defense=stats(s,foe,10)?.defense??0
 const amount=stats(s,side,from).attack-(q.guard==='Protetor'?defense:0)
 emit(s,'ATTACK_RESOLVED',side,u.card.name+' → Castelo',{from,to:'castle',image:u.card.fieldImage})
 const lost=hurtCastle(s,foe,amount)
 if(!lost)emit(s,'PREVENTED',foe,'Castelo protegido')
 if(q.guard==='Vingador'&&!trait(u,'ATIRADOR'))emit(s,'RETALIATE',foe,'Vingador · retaliação',{slot:10})
 const counter=q.guard==='Vingador'&&!trait(u,'ATIRADOR')?damage(s,side,u,defense):0
 sweep(s)
 checkCastles(s)
 return [{type:'castle.hit',damage:lost,counter}]
}
