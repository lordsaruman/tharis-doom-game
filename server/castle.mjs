// Manual V4.5 R01.01, R03.05–07, R04.05–07, R06.03 and R07.
export function enterField(card,owner,shadows=false){
 const traits=card.traits??[]
 return {card,owner,life:card.life,ready:traits.includes('INVESTIDA'),shadows,
  ...(traits.includes('INVESTIDA')?{freshCharge:true}:{}),
  barrier:traits.includes('BARREIRA')||traits.includes('ESCUDO DIVINO'),
  magicBarrier:traits.some(t=>/^BARREIRA M[AÁ]GICA$/.test(t))}
}
export const rival=side=>side==='player'?'enemy':'player'
export const trait=(unit,key)=>!unit?.silenced&&unit?.card.traits?.includes(key)
export const bastion=p=>p.field.slice(0,5).some(u=>trait(u,'BASTIÃO'))
export const activeBuildings=(s,p,effect)=>p.buildings.filter(b=>b.card.effect===effect&&s.round>=b.activeRound).length
export const canAct=u=>!!u?.ready&&!u.stun&&!u.sleep&&!u.captive
export function damage(s,side,unit,amount,redirected=false){
 if(amount<=0)return 0
 if(unit.barrier||unit.shieldUntil){
  emit(s,'PREVENTED',side,unit.card.name+' · Barreira absorveu o dano',{slot:s.players[side].field.indexOf(unit)})
  delete unit.externalBarrier
  delete unit.barrier
  delete unit.shieldUntil
  return 0
 }
 const owner=s.players[rival(side)]
 if(!redirected&&unit.card.alignment==='Sombra')amount+=activeBuildings(s,owner,'fort')+2*activeBuildings(s,owner,'sanctuary')
 if(!redirected&&s.decisions&&unit.life>0){
  for(const guard of s.players[side].field){
   if(!guard||guard===unit||guard.life<=0||guard.silenced)continue
   const mode=abilities[guard.card.id]?.absorb
   if(!mode||mode==='lethal'&&amount<unit.life)continue
   const window=mode==='turn'?s.round+'-'+s.active:s.round
   if(guard.absorbed===window)continue
   const accept=s.decisions.answers[s.decisions.index++]
   if(accept===undefined){
    const title=guard.card.name+' · Absorver '+amount+' de dano por '+unit.card.name+'?'
    throw Object.assign(Error('Reação'),{absorption:{side,title}})
   }
   if(accept){
    guard.absorbed=window
    damage(s,side,guard,amount,true)
    return 0
   }
  }
 }
 const lost=Math.min(amount,unit.life)
 unit.life-=lost
 if(lost)unit.revealed=true
 if(lost)emit(s,'DAMAGE',side,unit.card.name+' −'+lost+' PV',{slot:s.players[side].field.indexOf(unit),amount:lost})
 return lost
}
import {searchNamed,summonTokens,abilities,enqueue,observeAllies} from './abilities.mjs'
import {drawEvent} from './uxb.mjs'
export function sweep(s){
 const alive=new Set()
 let repeat=false
 for(const p of Object.values(s.players)){
  for(const [i,u] of p.field.entries()){
   if(!u)continue
   if(u.life>0){alive.add(u.card.instanceId);continue}
   for(const item of u.items??[])p.graveyard.push(item)
   if(u.banished){
    const owner=u.control?s.players[u.control.owner]:p
    ;(owner.banished??=[]).push(u.original??u.card)
    p.field[i]=null
    emit(s,'BANISHED',p.id,u.card.name+' · banida',{slot:i})
    continue
   }
   emit(s,'DESTROYED',p.id,u.card.name+' · destruída',{slot:i,image:u.card.fieldImage})
   const pile=u.control?s.players[u.control.owner]:p
   const card=u.original??u.card
   const rule=u.silenced?null:abilities[u.card.id]
   if(activeBuildings(s,p,'altar')){
    const turn=s.round+'-'+s.active
    const gain=rule?.altarSouls?u.card.cost:p.soulTurn===turn?0:1
    p.soulTurn=turn
    if(gain){
     p.souls=(p.souls??0)+gain
     emit(s,'ACTION',p.id,'Altar de Sacrifício · +'+gain+' Almas')
    }
   }
   if(rule?.returnOnce&&!card.returnUsed&&pile.hand.length<10){
    pile.hand.push({...card,returnUsed:true})
   }else pile.graveyard.push(card)
   if(rule?.lockNext)searchNamed(p,'Exordium')
   if(rule?.curse)searchNamed(p,'Luz do Sol')
   if(rule?.curse)enqueue(s,p.id,u.card,'curse',2)
   if(rule&&u.bond){
    const target=p.field.find(v=>v?.life>0&&v.card.instanceId===u.bond)
    if(target){
     const factor=target.card.faction==='Moiras'?1:2
     const values=Object.fromEntries(['attack','defense','life'].map(key=>[key,Math.floor(Math.max(0,u.card[key]+(u.modifiers??[]).reduce((n,m)=>n+(m[key]||0),0))/factor)]))
     ;(target.modifiers??=[]).push({...values,source:u.card.id})
     target.life+=values.life
    }
   }
   if(rule?.wipe)for(const enemy of s.players[rival(p.id)].field){
    if(enemy?.life>0){enemy.life=0;repeat=true}
   }
   if(rule?.deathHit)enqueue(s,p.id,u.card,'damage',rule.deathHit)
   if(rule?.lockNext)s.players[rival(p.id)].blockNext=true
   observeAllies(s,p,u,'onLoss')
   if(!u.silenced&&abilities[u.card.id]?.deathDraw)drawEvent(s,p,'Abnegação')
   for(const ally of p.field){
    if(ally?.life>0&&!ally.silenced&&abilities[ally.card.id]?.allyDraw&&ally.lastAllyDraw!==s.round){
     ally.lastAllyDraw=s.round
     drawEvent(s,p,'Reescrever o Destino')
    }
   }
   p.field[i]=null
  }
 }
 for(const p of Object.values(s.players))for(const [i,u] of p.field.entries()){
  if(!u?.control||!u.control.returning&&p.field.some(v=>v&&v.card.instanceId===u.control.source&&!v.silenced))continue
  const owner=s.players[u.control.owner],slot=u.control.slot
  const dest=!owner.field[slot]?slot:owner.board.slots.find(j=>!owner.field[j])
  if(dest===undefined){u.control.returning=true;u.captive=u.control.source;continue}
  p.field[i]=null
  owner.field[dest]=u
  delete u.control
  delete u.captive
  u.ready=false
 }
 for(const p of Object.values(s.players))for(const u of p.field)
  if(u?.captive&&!u.control&&!alive.has(u.captive))delete u.captive
 if(repeat)sweep(s)
}
export function checkCastles(s){
 const a=s.players.player.castle.life<=0,b=s.players.enemy.castle.life<=0
 if(!a&&!b)return
 s.phase='finished'
 s.result={reason:'castle',winner:a&&b?null:a?'enemy':'player',round:s.round}
}
import {castleLoss,emit} from './uxb.mjs'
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
export function onAttack(s,actor,source){
 const p=s.players[actor]
 source.revealed=true
 summonTokens(s,p,source,'attack')
 if(!source.silenced&&abilities[source.card.id]?.replicate){
  if(s.decisions){enqueue(s,actor,source.card,'replicate',1);return}
  const free=p.board.slots.find(i=>!p.field[i])
  if(free!==undefined){
   const card={...source.card,instanceId:'replica-'+(s.replicaId=(s.replicaId??0)+1)}
   p.field[free]=enterField(card,actor,free>=5)
   observeAllies(s,p,p.field[free],'onArrival')
   emit(s,'SUMMON',actor,card.name,{slot:free,image:card.fieldImage})
  }
 }
}
export function siege(s,side,from,stats){
 const foe=rival(side),p=s.players[side],q=s.players[foe],u=p.field[from]
 if(!Number.isInteger(from)||from<0||from>=10||!canAct(u)||!castleExposed(q))throw Error()
 onAttack(s,side,u)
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
