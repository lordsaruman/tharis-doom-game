import {emit} from './uxb.mjs'
import {randomInt} from 'node:crypto'
import {enterField,rival,damage,sweep,canAct} from './castle.mjs'
import {effectiveCost,heal} from './arena-engine.mjs'

const direct=u=>u&&!u.shadows
import {position} from './board.mjs'
const free=p=>p.board.slots.filter(i=>!p.field[i])
const label=(p,u,i)=>u.card.name+' · '+(i===10?'Guarnição':(i<5?'V':'R')+position(p,i))
const negative=u=>u.stun||u.sleep||u.captive||u.modifiers?.some(m=>m.attack<0||m.defense<0||m.life<0)
function cleanse(u){
 const blocked=u.stun||u.sleep
 delete u.stun;delete u.sleep;delete u.captive
 if(blocked&&!u.spent)u.ready=true
 u.modifiers=u.modifiers?.filter(m=>!(m.attack<0||m.defense<0||m.life<0))
}
function blocked(u){
 if(!u.magicBarrier)return false
 delete u.magicBarrier
 return true
}

function pickDeck(p,spellsOnly){
 return [...new Set(p.deck.filter(c=>!spellsOnly||c.kind==='spell').map(c=>c.id))].map(id=>{
  const i=p.deck.findIndex(c=>c.id===id)
  return {id,i,label:(spellsOnly?'Topo · ':'Comprar · ')+p.deck[i].name}
 }).sort((a,b)=>a.label.localeCompare(b.label,'pt-BR')||a.id.localeCompare(b.id))
}
// The client receives only labels. Rebuild the choices on the server for each version.
export function choices(s,side,effect){
 const p=s.players[side],q=s.players[rival(side)],out=[]
 const single=label=>[{label}]
 const units=(owner,filter=direct)=>owner.field.flatMap((u,i)=>u&&filter(u,i)?[{i,label:label(owner,u,i)}]:[])
 switch(effect){
  case 'order':{
   const top=p.deck.slice(0,3)
   const permutations=xs=>xs.length?xs.flatMap(i=>permutations(xs.filter(j=>i!==j)).map(rest=>[i,...rest])):[[]]
   return permutations(top.map((_,i)=>i)).map(order=>({order,label:order.map(i=>top[i].name).join(' → ')}))
  }
  case 'heal4':return units(p,u=>u.life>0)
  case 'sun':case 'sunSecond':{
   p.field.forEach((u,i)=>{
    if(!u||u.life<=0||s.pending?.exclude===i)return
    const name=label(p,u,i)
    for(const [key,title] of [['silenced','Silêncio'],['stun','Atordoamento'],['sleep','Sono'],['captive','Prisão']])
     if(u[key]&&!(key==='captive'&&u.control?.returning))out.push({i,key,label:name+' · '+title})
    u.modifiers?.forEach((m,index)=>{
     if(m.attack<0||m.defense<0||m.life<0)out.push({i,index,label:name+' · Penalidade #'+(index+1)})
    })
   })
   if(effect==='sunSecond'&&out.length)out.push({skip:true,label:'Encerrar purificação'})
   return out
  }
  case 'fort':case 'sanctuary':return p.buildings.length<p.board.construction?single('Construir · ativa na rodada '+(s.round+1)):[]
  case 'blades':case 'pierce':case 'barrier':return units(p)
  case 'judgment':return single('Destruir todas as cartas em campo')
  case 'storm':return single('Causar 3 a todas as unidades inimigas')
  case 'protect':return single('Proteger a vanguarda aliada até seu próximo turno')
  case 'dome':return single('Proteger o castelo até seu próximo turno')
  case 'ray':return units(q)
  case 'rescue':
   for(const a of units(p,u=>direct(u)&&negative(u)))out.push(a)
   for(const a of units(q,u=>direct(u)&&u.owner===side))for(const j of free(p))
    out.push({...a,j,label:'Recuperar '+a.label+' → '+(j<5?'V':'R')+position(p,j)})
   return out
  case 'dead':case 'second':
   return free(p).map(i=>({i,label:'Esqueleto 2/1/1 · '+(i<5?'Vanguarda ':'Retaguarda ')+position(p,i)}))
  case 'blast':
   for(const a of units(q))for(const b of units(q)){
    if(a.i>=b.i||b.i>=10)continue
    if(b.i-a.i===5||b.i-a.i===1&&a.i!==4)out.push({i:a.i,j:b.i,label:a.label+' + '+b.label})
   }
   return out
  case 'copy':
   for(const a of units(q,u=>direct(u)&&!u.captive&&u.card.cost<=6))for(const j of free(p))
    out.push({...a,j,label:a.label+' → '+(j<5?'V':'R')+position(p,j)})
   return out
  case 'sleep':return units(q).length?single('Rolar 1d10 · distribuir por Vida atual'):[]
  case 'sleeping':
   return units(q,u=>direct(u)&&!u.sleep&&u.life<=s.pending.points).map(a=>({...a,label:a.label+' · '+q.field[a.i].life+' PV'}))
  case 'knowledge':return p.deck.some(c=>c.kind==='spell')?single('Buscar magia para o topo do baralho'):[]
  case 'search':return pickDeck(p,true)
  case 'intercede':return single('Rolar 1d10 · sucesso com 8, 9 ou 10')
  case 'miracle':
   return [...units(q).map(a=>({...a,kill:true,label:'Destruir · '+a.label})),
    ...q.buildings.map((b,i)=>({i,building:true,label:'Demolir · '+b.card.name})),
    ...pickDeck(p,false)]
  default:return []
 }
}
export function awaken(s,side,from,to){
 const p=s.players[side],actor=p.field[from],unit=p.field[to]
 if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||!canAct(actor)||!unit?.sleep)throw Error()
 actor.ready=false;actor.shadows=false;actor.spent=true
 delete unit.sleep
 if(!unit.stun&&!unit.spent)unit.ready=true
 return 'Despertou '+unit.card.name
}
export function cast(s,side,request,roll=()=>randomInt(1,11)){
 const p=s.players[side],enemy=rival(side),q=s.players[enemy],{from,to}=request
 const pending=s.pending
 if(Boolean(pending)!==(request.move==='resolve'))throw Error()
 if(!pending&&(!Number.isInteger(from)||from<0||from>=p.hand.length))throw Error()
 const card=pending?.card??p.hand[from],effect=pending?.effect??card.effect
 const options=choices(s,side,effect)
 const finish=()=>{delete s.pending;sweep(s)}
 if(effect==='sleeping'&&to===-1){finish();return 'Sono concluído'}
 if(!Number.isInteger(to)||!options[to])throw Error()
 const {i,j,kill,building}=options[to]
 if(!pending){
  if(card.quickMagic)throw Error()
  const cost=effectiveCost(s,side,card)
  if(cost>p.supplies)throw Error()
  emit(s,card.kind==='building'?'BUILD':'SPELL',side,card.name+' · '+options[to].label,{image:card.fieldImage})
  p.supplies-=cost;p.hand.splice(from,1)
  if(card.kind==='building'){
   const slot=[0,1].find(i=>!p.buildings.some(b=>b.slot===i))
   p.buildings.push({card,slot,activeRound:s.round+1})
   return card.name+' · ativa na rodada '+(s.round+1)
  }
  if(card.kind!=='spell')throw Error()
  if(effect!=='copy')p.graveyard.push(card)
 }
 delete s.pending
 if(effect==='order'){
  const {order}=options[to]
  p.deck.splice(0,order.length,...order.map(index=>p.deck[index]))
  return 'Oráculo · Topo do grimório reorganizado'
 }
 if(effect==='sun'||effect==='sunSecond'){
  const {key,index,skip}=options[to]
  if(!skip){
   const u=p.field[i]
   if(key){
    delete u[key]
    if((key==='stun'||key==='sleep')&&!u.spent&&!u.stun&&!u.sleep)u.ready=true
   }else u.modifiers.splice(index,1)
  }
  if(effect==='sun'){
   s.pending={effect:'sunSecond',card,exclude:i}
   if(!choices(s,side,'sunSecond').length)delete s.pending
  }
  return card.name
 }
 function defer(next,points){
  s.pending={effect:next,card,points}
  if(!choices(s,side,next).length)delete s.pending
 }
 return resolveEffect(s,side,card,effect,{i,j,kill,building},pending,roll,defer)
}

// Targets and cost have already been validated by the server.
export function resolveEffect(s,side,card,effect,{i,j,kill,building},pending,roll,defer){
 const p=s.players[side],enemy=rival(side),q=s.players[enemy]
 const target=q.field[i]
 let result=card.name
 switch(effect){
  case 'heal4':heal(s,side,i,4,[]);break
  case 'barrier':p.field[i].barrier=true;break
  case 'blades':(p.field[i].modifiers??=[]).push({defense:2,source:card.instanceId});break
  case 'pierce':p.field[i].pierce=true;break
  case 'protect':for(const u of p.field.slice(0,5))if(u&&!u.barrier)u.shieldUntil=side;break
  case 'dome':p.castle.dome=true;break
  case 'ray':if(!blocked(target))damage(s,enemy,target,2);break
  case 'storm':for(const u of q.field)if(u&&!blocked(u))damage(s,enemy,u,3);break
  case 'blast':for(const u of [target,q.field[j]])if(!blocked(u))u.stun=true;break
  case 'rescue':{
   if(j===undefined)cleanse(p.field[i])
   else {cleanse(target);q.field[i]=null;p.field[j]=target;target.ready=false;target.spent=true}
   break
  }
  case 'judgment':
   for(const owner of [p,q]){
    for(const u of owner.field)if(u&&!blocked(u))u.life=0
    owner.graveyard.push(...owner.quick.filter(Boolean));owner.quick.fill(null)
    owner.graveyard.push(...owner.buildings.map(b=>b.card));owner.buildings=[]
   }
   break
  case 'dead':case 'second':{
   const token={id:'skeleton',name:'Esqueleto',attack:2,defense:1,life:1,cost:0,kind:'creature',fieldImage:card.fieldImage,instanceId:card.instanceId+':'+effect}
   emit(s,'SUMMON',side,'Esqueleto',{slot:i,image:token.fieldImage})
   p.field[i]=enterField(token,side,i>=5)
   if(effect==='dead')defer('second')
   break
  }
  case 'copy':
   if(blocked(target))p.graveyard.push(card)
   else{
    const clone={...target.card,instanceId:card.instanceId}
    emit(s,'SUMMON',side,'Cópia · '+clone.name,{slot:j,image:clone.fieldImage})
    p.field[j]={...enterField(clone,side,j>=5),original:card}
    target.captive=card.instanceId
   }
   break
  case 'knowledge':defer('search');break
  case 'search':p.deck.unshift(...p.deck.splice(i,1));break
  case 'sleep':case 'intercede':{
   const die=roll()
   if(!Number.isInteger(die)||die<1||die>10)throw Error()
   emit(s,'ROLL',side,card.name+' · d10 = '+die)
   result+=' · d10 = '+die
   if(effect==='sleep')defer('sleeping',die)
   else if(die>=8)defer('miracle')
   break
  }
  case 'sleeping':
   if(!blocked(target))target.sleep=true
   defer('sleeping',pending.points-target.life)
   break
  case 'miracle':
   if(kill){if(!blocked(target))target.life=0}
   else if(building)q.graveyard.push(q.buildings.splice(i,1)[0].card)
   else if(p.hand.length<10){
    emit(s,'CARD_DRAWN',side,'Comprou uma carta',{},'Comprou '+p.deck[i].name)
    p.hand.push(...p.deck.splice(i,1))
   }else emit(s,'CARD_DRAW_BLOCKED',side,'Compra bloqueada · mão cheia')
   break
  default:throw Error()
 }
 sweep(s)
 return result
}
