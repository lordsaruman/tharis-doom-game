// Habilidades por ID da Biblioteca central. Marcadores não disparam ações adicionais.
export const abilities={
 'e97abc0a-e6c9-45fa-8e9f-ee4855a32cd5':{summon:'Zephiros',count:1},
 '527f909c-49cd-4d6a-9148-4a6752258cd4':{summon:'Capitão da Melodia',count:2},
 '6e0ff03b-5421-496c-9abf-9dc977c4f88f':{summon:'Paladino',count:2,attackToken:true},
 '33f0668a-0dfd-46ab-9c71-1c405899b32f':{enter:'silence',marker:'SILENCIAR',summon:'Garrastral',flank:true},
 '8b691de2-8fd5-4e18-a1c8-d646b4cd8179':{absorb:'turn',wipe:true},
 'd00e296c-4cd3-4f56-8c26-9c29c6999479':{barrierAll:true},
 '5c5340c5-04e3-4464-ada2-d018f8d018e6':{enter:'recover'},
 'bd0dba43-a030-4a11-aa34-261c2e442cbd':{enter:'item'},
 '8810c19b-d54c-4fc7-9537-2dbcbea456bf':{inspire:true},
 'e5b30dae-50e0-4e54-89b6-ad568dc1eca4':{curse:true},
 'f066979a-dc1f-490c-adff-d8ca2c06edb8':{multi:true},
 '05b81775-efe6-4404-81fe-12c8372e553e':{enter:'bond',altarSouls:true},
 'a6c10c0e-3051-4677-bb3d-15250b866082':{devour:3},
 '379ee92c-e964-4212-9b82-38275df26d8c':{deathHit:3},
 'e3e91160-c0c9-4f08-bbcb-cbe81fa8b35f':{onLoss:2},
 '100b5e5b-81d4-4b4d-8ba6-82ee84664432':{onArrival:2},
 '1b6cdf54-9f85-462a-a68d-c138bbf792ee':{returnOnce:true,enter:'stun'},
 '3fd323b9-17b7-47c5-a40e-b90b235caf9b':{lockNext:true},
 '436d10f7-7ee0-4682-a189-c6a85b11eabc':{peek:true},
 '5d9e3170-b95f-4814-8aef-a1babdf7c139':{enter:'order'},
 '846cf5e7-1166-44b6-affa-0f699f2b50ba':{enter:'control',maxCost:4,marker:'CONTROLAR'},
 'f1257bdf-69bb-4f7a-8a9e-91084d8b70be':{enter:'control',marker:'CONTROLAR'},
 '96f05211-6fe9-4e6d-a51b-f0c9a9dd92c5':{enter:'silence',marker:'SILENCIAR'},
 '75de4792-84d9-46e6-a95a-33c00f5138e2':{enter:'silence',marker:'SILENCIAR'},
 '6ff27b36-69b7-4657-89f5-e7727852eaa0':{enter:'stun',marker:'ATORDOAR'},
 '94b6a78c-fa03-4856-99b7-dd2a8c79d077':{enter:'mark',amount:4},
 'c2d0a00f-5080-45c2-9803-707b4514c4d1':{enter:'direct',amount:7},
 '3b37517e-0b42-4540-bc5a-6a0983935e41':{banish:true},
 'fb9ab327-aeb7-4f61-b9b1-daa159e7d2b7':{banish:true},
 'ad4cf786-5247-4113-a4e8-526126074db9':{mitigate:3,summon:'Tentáculo',count:2,turnToken:true},
 '4471925f-c68b-458c-9ea0-1691cabf0a24':{hidden:true,evolve:'a6c10c0e-3051-4677-bb3d-15250b866082'},
 '10ab45ba-0e0b-4c99-af1d-e8f83328d1d7':{replicate:true},
 'b79958ff-bcde-4552-bac8-b17b40d50f0e':{enter:'damage',amount:2,marker:'FERIR'},
 'c3e12508-c961-4ffe-a761-37bc6e684bad':{enter:'heal',amount:3,marker:'CURAR'},
 '51efa782-5379-430c-9b27-dcf794f7a5bc':{enter:'cleanse',amount:1,marker:'PURIFICAR'},
 '3d936f66-7456-4fb8-a192-e7b6af2e39fa':{turnHeal:2,absorb:'lethal'},
 'fb5ea68e-abe7-469c-87d3-c434f191414d':{deathDraw:true},
 '8b87769d-9a09-49fc-b2f6-2e94e318a827':{allyDraw:true}
}

// As escolhas pertencem ao controlador do gatilho, inclusive no turno rival.
export function enqueue(s,side,card,action,amount){
 ;(s.triggers??=[]).push({side,card,action,amount,effect:'trigger'})
}

export function observeAllies(s,p,unit,event){
 for(const ally of p.field){
  if(!ally||ally===unit||ally.life<=0||ally.silenced)continue
  const amount=abilities[ally.card.id]?.[event]
  if(!amount)continue
  const turn=s.round+'-'+s.active
  if(ally[event]===turn)continue
  ally[event]=turn
  enqueue(s,p.id,ally.card,'heal',amount)
 }
}

export function triggerChoices(s,trigger){
 const {side,action}=trigger
 const enemy=side==='player'?'enemy':'player'
 if(action==='token'&&trigger.amount>=0)return s.players[side].field[trigger.amount]?[]:[{i:trigger.amount,label:'Posição '+(trigger.amount+1)}]
 if(action==='token'||action==='replicate')return s.players[side].board.slots.filter(i=>!s.players[side].field[i]).map(i=>({i,label:'Posição '+(i+1)}))
 if(action==='inspire'){
  const list=s.players[side].field.flatMap((u,i)=>u&&u.life>0?[{i,value:trigger.scores[i],label:u.card.name+' · '+(i+1)}]:[])
  return list.filter(x=>x.value===Math.min(...list.map(y=>y.value)))
 }
 if(action==='destroy'){
  return [enemy].flatMap(owner=>s.players[owner].field.flatMap((u,i)=>
   !u||u.life<=0||u.card.cost>trigger.amount||owner!==side&&u.shadows?[]:
   [{i,owner,label:(owner===side?'Aliada · ':'Inimiga · ')+u.card.name+' · posição '+(i+1)}]))
 }
 const owner=action==='heal'?side:enemy
 const targets=s.players[owner].field.flatMap((u,i)=>
  !u||u.life<=0||owner!==side&&u.shadows||trigger.exclude?.includes(u.card.instanceId)?[]:[{i,label:u.card.name+' · posição '+(i+1)}])
 if(action==='multi'&&targets.length)targets.push({skip:true,label:'Encerrar ataques adicionais'})
 return targets
}

import {summons as tokenTemplates} from './expansion.mjs'
export {tokenTemplates}
export function summonTokens(s,p,u,event){
 const rule=u&&!u.silenced&&abilities[u.card.id]
 const template=tokenTemplates.get(rule?.summon)
 if(!template||event==='attack'&&!rule.attackToken||event==='turn'&&!rule.turnToken)return
 if(rule.flank){
  const i=p.field.indexOf(u),row=p.board.slots.filter(j=>Math.floor(j/5)===Math.floor(i/5))
  for(const j of [row[row.indexOf(i)-1],row[row.indexOf(i)+1]]){
   if(j!==undefined&&!p.field[j])enqueue(s,p.id,template,'token',j)
  }
 }else for(let n=0;n<(event==='enter'?rule.count:1);n++)enqueue(s,p.id,template,'token',-1)
}
export function searchNamed(p,name){
 const index=p.deck.findIndex(c=>c.name.toUpperCase()===name.toUpperCase())
 if(index<0||p.hand.length>=10)return
 p.hand.push(p.deck.splice(index,1)[0])
}

export function nextTrigger(s){
 if(s.pending||s.response||s.phase!=='playing')return
 while(s.triggers?.length){
  const trigger=s.triggers.shift()
  if(triggerChoices(s,trigger).length){s.pending=trigger;break}
 }
}

export function entryChoices(s,side,card){
 const rule=abilities[card.id]
 if(!rule?.enter)return []
 const p=s.players[side]
 if(rule.enter==='recover'||rule.enter==='item'){
  if(p.hand.length>=10)return []
  return (rule.enter==='item'?['deck']:['graveyard','banished']).flatMap(zone=>
   (p[zone]||[]).flatMap((c,i)=>zone==='deck'&&c.kind!=='item'?[]:
    [{zone,i,label:(zone==='deck'?'Item':zone==='graveyard'?'Cemitério':'Banimento')+' · '+c.name}]))
 }
 if(rule.enter==='order'){
  const deck=s.players[side].deck.slice(0,3)
  if(!deck.length)return []
  const permutations=xs=>xs.length?xs.flatMap(i=>permutations(xs.filter(j=>j!==i)).map(rest=>[i,...rest])):[[]]
  return permutations(deck.map((_,i)=>i)).map(order=>({order,label:order.map(i=>deck[i].name).join(' → ')}))
 }
 const opponent=side==='player'?'enemy':'player'
 const owner=!['heal','cleanse','bond'].includes(rule.enter)?opponent:side
 return s.players[owner].field.flatMap((u,i)=>{
  if(!u||u.life<=0||owner!==side&&u.shadows)return []
  const label=u.card.name+' · posição '+(i+1)
  if(rule.enter==='bond'&&u.card.instanceId===card.instanceId)return []
  if(rule.enter==='control'){
   if(u.control||u.card.cost>rule.maxCost)return []
   return s.players[side].board.slots.filter(j=>!s.players[side].field[j]).map(j=>({i,j,label:label+' → '+(j+1)}))
  }
  if(rule.enter!=='cleanse')return [{i,label}]
  return conditions(u,i,label)
 })
}

export function queueEntry(s,side,card){
 if(entryChoices(s,side,card).length)s.pending={effect:'creatureEntry',card}
}

export function silence(u){
 if(u.silenced)return
 if(u.freshCharge)u.ready=false
 u.silenced=true
 if(u.barrier&&!u.externalBarrier){u.pausedBarrier=true;delete u.barrier}
 if(u.magicBarrier){u.pausedMagic=true;delete u.magicBarrier}
}

export function restoreIntrinsic(u){
 if(u.silenced&&u.freshCharge&&!u.spent&&!u.stun&&!u.sleep)u.ready=true
 delete u.silenced
 if(u.pausedBarrier)u.barrier=true
 if(u.pausedMagic)u.magicBarrier=true
 delete u.pausedBarrier
 delete u.pausedMagic
}

export const activeMods=u=>(u.modifiers||[]).filter(m=>!u.silenced||m.sourceType!=='item')
export const invisible=u=>u&&!u.silenced&&!u.revealed&&abilities[u.card.id]?.hidden

export function conditions(u,i,label){
  const options=[]
  for(const [key,title] of [['silenced','Silêncio'],['stun','Atordoamento'],['sleep','Sono'],['captive','Prisão']])
   if(u[key]&&!(key==='captive'&&u.control?.returning))options.push({i,key,label:label+' · '+title})
  u.modifiers?.forEach((m,index)=>{
   if(m.attack<0||m.defense<0||m.life<0)
    options.push({i,index,label:label+' · Penalidade #'+(index+1)})
  })
  return options
}

export function purifyOne(u,{key,index}){
 if(key){
  if(key!=='silenced')delete u[key]
  if(key==='silenced')restoreIntrinsic(u)
  if(['stun','sleep'].includes(key)&&!u.spent&&!u.stun&&!u.sleep)u.ready=true
 }else u.modifiers.splice(index,1)
}
