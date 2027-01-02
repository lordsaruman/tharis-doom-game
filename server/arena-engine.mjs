import {damage,activeBuildings,canAct,sweep,bastion,trait} from './castle.mjs'
// Motor nativo baseado em arena-state.js (PE ccdf6b5). UXB altera apenas partidas versionadas.
import {enterField,onAttack} from './castle.mjs'
import {readFileSync} from 'node:fs'
const form=JSON.parse(readFileSync(new URL('../public/catalog/index.json',import.meta.url))).cards.find(c=>c.id==='a6c10c0e-3051-4677-bb3d-15250b866082')
const evolution={id:form.id,name:form.name,life:+form.life,attack:+form.power,defense:+form.defense,traits:form.trait.split(', '),cost:+form.cost,fieldImage:form.asset,alignment:form.alignment,faction:form.faction,description:form.effect,kind:'creature'}
function integer(value,name,min,max){
 if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(name);
 return value;
}
function creature(card){
 if(!card||typeof card.id!=="string"||!card.id.trim())throw new TypeError("card.id");
 return Object.freeze({id:card.id,name:String(card.name||card.id),cost:integer(card.cost,"cost",0,10),attack:integer(card.attack,"attack",0,10),defense:integer(card.defense,"defense",0,10),life:integer(card.life,"life",1,10),...(typeof card.completeImage==="string"?{completeImage:card.completeImage}:{}),...(typeof card.fieldImage==="string"?{fieldImage:card.fieldImage}:{}),...(Array.isArray(card.traits)?{traits:Object.freeze(card.traits.slice())}:{})});
}
import {layout,isSlot} from './board.mjs'
function participant(id,deck,hp,board){
 if(!Array.isArray(deck))throw new TypeError("deck");
 return {id,board,quick:Array(board.quick).fill(null),castle:{life:hp,max:hp},buildings:[],deck:deck.map((card,i)=>Object.freeze({...card,...(card.effect?{}:creature(card)),instanceId:id+':'+i})),hand:[],field:Array(11).fill(null),graveyard:[],supplies:0};
}
function createState(config){
 if(!config||!Array.isArray(config.playerDeck)||!Array.isArray(config.enemyDeck))throw new TypeError("decks required");
 const first=config.firstPlayer;
 if(first!=="player"&&first!=="enemy")throw new RangeError("firstPlayer");
 const board=layout(config.boardVersion??"classic")
 return {rulesVersion:config.rulesVersion,phase:"setup",round:1,active:first,firstPlayer:first,players:{player:participant("player",config.playerDeck,config.castleLife,board),enemy:participant("enemy",config.enemyDeck,config.castleLife,board)},result:null,maxRounds:config.maxRounds===null?null:config.maxRounds===undefined?15:integer(config.maxRounds,"maxRounds",1,1000)};
}
function createEventBus(){
 const listeners=new Set();
 return Object.freeze({subscribe(fn){if(typeof fn!=="function")throw new TypeError("listener");listeners.add(fn);return ()=>listeners.delete(fn);},publish(event){const errors=[];for(const fn of [...listeners]){try{fn(event)}catch(error){errors.push(error)}}return errors;}});
}
import {UXB,emit,draw,drawEvent,initialize,exchange} from './uxb.mjs'
function has(unit,trait){return !unit.silenced&&(unit.card.traits||[]).some(t=>typeof t==="string"&&t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase()===trait);}
function level(unit,name){return has(unit,name+" II")?2:has(unit,name+" I")?1:0;}
// Explicit expiry boundary supplied by the resolving card; no default duration.
function effectiveCost(s,side,card){
 const mods=(s.players[side].costModifiers||[]).filter(m=>m.instanceId===card.instanceId);
 const value=card.cost+mods.reduce((n,m)=>n+m.cost,0);
 return Math.max(card.cost>0&&!mods.some(m=>m.allowFree)?1:0,Math.min(10,value));
}
function expiryValid(expiry){return expiry===undefined||expiry&&["turn.started","turn.ended"].includes(expiry.event)&&["player","enemy"].includes(expiry.player)&&Number.isSafeInteger(expiry.round)&&expiry.round>=1;}
function addCostModifier(s,side,instanceId,cost,expiry,allowFree=false){
 const p=s.players[side];if(!p.hand.some(c=>c.instanceId===instanceId)||!Number.isSafeInteger(cost)||!expiryValid(expiry))throw new Error("invalid cost modifier");
 p.costModifiers=[...(p.costModifiers||[]),{instanceId,cost,expiry,allowFree:allowFree===true}];
}
function expire(s,event,player,events){
 const expired=m=>m.expiry&&m.expiry.event===event&&m.expiry.player===player&&m.expiry.round<=s.round;
 for(const p of Object.values(s.players)){
 if(p.costModifiers)p.costModifiers=p.costModifiers.filter(m=>!expired(m));
 for(let i=0;i<10;i++){const u=p.field[i];if(!u?.modifiers?.some(expired))continue;
 u.modifiers=u.modifiers.filter(m=>!expired(m));u.life=Math.min(u.life,effectiveStats(s,p.id,i).life);
 events.push({type:"creature.modifiers.expired",player:p.id,slot:i});
 if(u.life===0){sweep(s);events.push({type:"creature.destroyed",player:p.id,slot:i,instanceId:u.card.instanceId});}
 }
 }
}
function effectiveStats(s,side,slot){
 const u=s.players[side].field[slot];if(!u)return null;
 const row=slot===10?[]:s.players[side].field.slice(slot<5?0:5,slot<5?5:10);
 const aura=row.reduce((n,v)=>n+(v&&v!==u&&v.life>0?level(v,"GENERAL"):0),0);
 const mods=activeMods(u);
 const sum=k=>mods.reduce((n,m)=>n+(m[k]||0),0);
 return {...u.card,attack:Math.max(0,u.card.attack+sum("attack")+aura),defense:Math.max(0,u.card.defense+sum("defense")+aura+activeBuildings(s,s.players[side],"fort")),life:Math.max(0,u.card.life+sum("life"))};
}
function lifeStatus(s,side,slot){
 const u=s.players[side].field[slot],e=effectiveStats(s,side,slot);
 const keys=["attack","defense","life","cost"];
 if(u.life<e.life||keys.some(k=>e[k]<u.card[k])||activeMods(u).some(m=>keys.some(k=>m[k]<0)))return "negative";
 if(keys.some(k=>e[k]>u.card[k])||activeMods(u).some(m=>keys.some(k=>m[k]>0)))return "positive";
 return "normal";
}
export function heal(s,side,slot,amount,events){
 const u=s.players[side].field[slot];if(!u||u.life<=0)return;
 const before=u.life;u.life=Math.min(effectiveStats(s,side,slot).life,u.life+amount);
 if(u.life>before)emit(s,'HEALED',side,u.card.name+' +'+(u.life-before)+' PV',{slot,amount:u.life-before})
 if(u.life>before)events.push({type:"creature.healed",player:side,slot,amount:u.life-before,life:u.life});
}
function modify(s,side,slot,modifier,events){
 const u=s.players[side].field[slot];if(!u||!expiryValid(modifier.expiry)||!["attack","defense","life"].every(k=>modifier[k]===undefined||Number.isSafeInteger(modifier[k])))throw new Error("invalid modifier");
 const before=effectiveStats(s,side,slot).life;
 u.modifiers=[...(u.modifiers||[]),{...modifier}];
 const max=effectiveStats(s,side,slot).life;
 u.life=Math.max(0,Math.min(max,u.life+Math.max(0,max-before)));
 events.push({type:"creature.modified",player:side,slot,modifier});
}
import {summonTokens,enqueue,abilities,activeMods,invisible} from './abilities.mjs'
function beginTurn(s,events){
 expire(s,"turn.started",s.active,events);
 const p=s.players[s.active];p.supplies=Math.min(s.round,10);
 delete p.castle.dome
 p.blockPlay=!!p.blockNext
 delete p.blockNext
 for(const owner of Object.values(s.players))for(const u of owner.field){
  if(!u?.marks)continue
  for(const mark of u.marks)if(mark.side===s.active)damage(s,owner.id,u,mark.amount)
  u.marks=u.marks.filter(m=>m.side!==s.active)
 }
 sweep(s)
 for(const [slot,u] of p.field.entries()){
  const rule=u&&!u.silenced&&abilities[u.card.id]
  if(rule?.evolve&&(u.evolutionTurns=(u.evolutionTurns??0)+1)>=3){
   const evolved={...evolution,instanceId:u.card.instanceId}
   u.card=evolved
   u.life=evolved.life
   emit(s,'ACTION',p.id,'Morthymer evoluiu para '+evolved.name,{slot})
  }
  if(rule?.turnToken)summonTokens(s,p,u,'turn')
  if(rule?.devour)enqueue(s,p.id,u.card,'destroy',rule.devour)
  const amount=rule?.turnHeal
  if(amount)heal(s,s.active,slot,amount,events)
 }
 for(const unit of p.field)if(unit){
  if(unit.shieldUntil)delete unit.shieldUntil
  delete unit.freshCharge
  unit.spent=false
  if(has(unit,"ESCUDO DIVINO"))unit.barrier=true
  unit.ready=!unit.stun&&!unit.sleep;unit.shadows=false;
 }
 events.push({type:"turn.started",player:s.active,round:s.round,supplies:p.supplies});
 emit(s,"TURN_STARTED",p.id,"Início do turno · "+p.supplies+" suprimentos")
 const card=drawEvent(s,p,"turn");
 events.push({type:card?"card.drawn":"draw.skipped",player:s.active});
 for(let i=0;i<10;i++)if(p.field[i]&&has(p.field[i],"REGENERACAO"))heal(s,s.active,i,Infinity,events);
}
function remaining(p){return p.deck.length+p.hand.length+p.field.filter(Boolean).length;}
function finishMatch(s,events,reason,winner){
 s.phase="finished";s.result={reason,winner,round:s.round,score:{player:s.players.enemy.graveyard.length,enemy:s.players.player.graveyard.length}};
 events.push({type:"match.finished",...s.result});return true;
}
function checkElimination(s,events){
 if(s.maxRounds===null)return false;
 const p=remaining(s.players.player),e=remaining(s.players.enemy);
 return (!p||!e)?finishMatch(s,events,"elimination",p===e?null:p?"player":"enemy"):false;
}
function finishByScore(s,events){
 const p=s.players.enemy.graveyard.length,e=s.players.player.graveyard.length;
 return finishMatch(s,events,"round_limit",p===e?null:p>e?"player":"enemy");
}
function startMatch(s){
 if(s.phase!=="setup")throw new Error("match already started");
 const events=[];
 const opening=s.rulesVersion===UXB
 if(opening)initialize(s)
 for(const p of Object.values(s.players)){
  for(let i=0;i<(opening?3:5);i++)draw(p);
  emit(s,'INITIAL_HAND_DEALT',p.id,'Mão inicial · '+p.hand.length+' cartas')
  events.push({type:"hand.initialized",player:p.id,count:p.hand.length});
 }
 if(opening){s.phase='mulligan';return events}
 s.phase="playing";if(!checkElimination(s,events))beginTurn(s,events);return events;
}
export function mulligan(s,side,indices,randomInt){
 if(exchange(s,side,indices,randomInt)){
  s.phase='playing'
  emit(s,'MATCH_STARTED',null,'Duelo iniciado')
  beginTurn(s,[])
 }
}
function endTurn(s,actor){
 if(s.phase!=="playing"||actor!==s.active)throw new Error("invalid turn");
 emit(s,'TURN_ENDED',actor,'Fim do turno')
 const events=[{type:"turn.ended",player:actor,round:s.round}];
 for(const unit of s.players[actor].field)if(unit){delete unit.stun;delete unit.sleep}
 expire(s,"turn.ended",actor,events);
 const next=actor==="player"?"enemy":"player";
 if(checkElimination(s,events))return events;
 if(next===s.firstPlayer&&s.maxRounds!==null&&s.round>=s.maxRounds){finishByScore(s,events);return events;}
 s.active=next;
 if(s.active===s.firstPlayer){s.round++;events.push({type:"round.started",round:s.round});}
 beginTurn(s,events);return events;
}
function ownTurn(s,actor){
 if(s.phase!=="playing"||actor!==s.active)throw new Error("invalid turn");
 return s.players[actor];
}
function summon(s,actor,handIndex,slot){
 const p=ownTurn(s,actor);
 integer(handIndex,"handIndex",0,p.hand.length-1);integer(slot,"slot",0,9);
 const card=p.hand[handIndex];
 const cost=effectiveCost(s,actor,card);
 if(!isSlot(p,slot)||card.effect||p.field[slot]||p.supplies<cost)throw new Error("summon unavailable");
 p.hand.splice(handIndex,1);p.supplies-=cost;if(p.costModifiers)p.costModifiers=p.costModifiers.filter(m=>m.instanceId!==card.instanceId);
 p.field[slot]=enterField(card,actor,slot>=5&&slot<10);
 return [{type:"creature.summoned",player:actor,slot,instanceId:card.instanceId},{type:"supplies.changed",player:actor,supplies:p.supplies}];
}
function move(s,actor,from,to){
 const p=ownTurn(s,actor);
 integer(from,"from",0,9);integer(to,"to",0,9);
 const unit=p.field[from];
 if(!isSlot(p,to)||from===to||!unit||!canAct(unit)||p.field[to])throw new Error("move unavailable");
 p.field[from]=null;p.field[to]=unit;unit.spent=true;unit.ready=false;
 return [{type:"creature.moved",player:actor,from,to,instanceId:unit.card.instanceId}];
}
// Positional protection is an explicit policy; no implicit PE rule.
function canTargetOfficial(s,actor,from,to){
 const enemy=s.players[actor==='player'?'enemy':'player'];const unit=enemy.field[to];return !!unit&&!invisible(unit)&&!unit.shadows&&!(to>=5&&to<10&&enemy.field[to-5])&&(!bastion(enemy)||(to<5&&trait(unit,"BASTIÃO")));
}
function swap(s,actor,from,to){const p=ownTurn(s,actor);integer(from,'from',0,9);integer(to,'to',0,9);const a=p.field[from],b=p.field[to];if(from===to||!a||!b||!canAct(a)||!canAct(b))throw new Error('swap unavailable');p.field[from]=b;p.field[to]=a;a.spent=b.spent=true;a.ready=b.ready=false;return [{type:'creatures.swapped',player:actor,from,to}];}
function attack(s,actor,from,to,canTarget=canTargetOfficial){
 const p=ownTurn(s,actor),enemy=actor==="player"?"enemy":"player",q=s.players[enemy];
 integer(from,"from",0,9);integer(to,"to",0,10);
 const source=p.field[from],target=q.field[to];
 if(!source||!canAct(source)||!target)throw new Error("attack unavailable");
 if(!canTargetOfficial(s,actor,from,to)||typeof canTarget!=="function"||!canTarget(s,actor,from,to))throw new Error("target policy denied");
 const events=[{type:"attack.declared",player:actor,from,to,sourceInstanceId:source.card.instanceId,targetInstanceId:target.card.instanceId}];
 onAttack(s,actor,source)
 source.spent=true;source.ready=false;source.shadows=false;
 emit(s,'ATTACK_RESOLVED',actor,source.card.name+' → '+target.card.name,{from,to,image:source.card.fieldImage})
 const power=effectiveStats(s,actor,from).attack
 if(!source.silenced&&abilities[source.card.id]?.multi){
  ;(s.triggers??=[]).push({effect:'trigger',action:'multi',side:actor,card:source.card,amount:power,exclude:[target.card.instanceId]})
 }
 const actual=damage(s,enemy,target,power-(target.silenced?0:abilities[target.card.id]?.mitigate??0));
 if(!source.silenced&&abilities[source.card.id]?.banish&&target.life<=0)target.banished=true
 events.push({type:"creature.damaged",player:enemy,slot:to,damage:actual,life:target.life});
 if(source.pierce&&!bastion(q)&&to<5&&q.field[to+5]&&!q.field[to+5].shadows){
  const rear=q.field[to+5]
  events.push({type:"creature.damaged",player:enemy,slot:to+5,damage:damage(s,enemy,rear,power),life:rear.life})
 }
 if(actual>0&&has(source,"DEBILITAR"))modify(s,enemy,to,{attack:-1,defense:-1,source:"DEBILITAR"},events);
 if(actual>0&&has(source,"DRENAR"))heal(s,actor,from,actual,events);
 if(!has(source,'ATIRADOR'))emit(s,'RETALIATE',enemy,target.card.name+' · retaliação',{slot:to})
 const retaliation=has(source,"ATIRADOR")?0:damage(s,actor,source,effectiveStats(s,enemy,to).defense);
 if(!target.silenced&&abilities[target.card.id]?.banish&&source.life<=0)source.banished=true
 events.push({type:"creature.retaliated",player:enemy,slot:to,targetSlot:from,damage:retaliation});
 events.push({type:"creature.damaged",player:actor,slot:from,damage:retaliation,life:source.life});
 const strength=level(source,"FORTALECER");
 if(actual>0&&source.life>0&&strength)modify(s,actor,from,{attack:strength,defense:strength,source:"FORTALECER"},events);
 sweep(s);
 events.push({type:"attack.resolved",player:actor,from,to});checkElimination(s,events);return events;
}
export {createState,startMatch,endTurn,summon,move,swap,attack,effectiveStats,effectiveCost,canTargetOfficial}
