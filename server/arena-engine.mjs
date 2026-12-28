// Motor local de teste, baseado no modelo Arena ccdf6b5. Sem DOM ou dependência externa.
function integer(value,name,min,max){
 if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(name);
 return value;
}
function creature(card){
 if(!card||typeof card.id!=="string"||!card.id.trim())throw new TypeError("card.id");
 return Object.freeze({id:card.id,name:String(card.name||card.id),cost:integer(card.cost,"cost",0,10),attack:integer(card.attack,"attack",0,10),defense:integer(card.defense,"defense",0,10),life:integer(card.life,"life",1,10),...(typeof card.completeImage==="string"?{completeImage:card.completeImage}:{}),...(typeof card.fieldImage==="string"?{fieldImage:card.fieldImage}:{}),...(Array.isArray(card.traits)?{traits:Object.freeze(card.traits.slice())}:{})});
}
function participant(id,deck){
 if(!Array.isArray(deck))throw new TypeError("deck");
 return {id,deck:deck.map((card,i)=>Object.freeze({...creature(card),instanceId:id+':'+i})),hand:[],field:Array(10).fill(null),graveyard:[],supplies:0};
}
function createState(config){
 if(!config||!Array.isArray(config.playerDeck)||!Array.isArray(config.enemyDeck))throw new TypeError("decks required");
 const first=config.firstPlayer;
 if(first!=="player"&&first!=="enemy")throw new RangeError("firstPlayer");
 return {phase:"setup",round:1,active:first,firstPlayer:first,players:{player:participant("player",config.playerDeck),enemy:participant("enemy",config.enemyDeck)},result:null,maxRounds:config.maxRounds===null?null:config.maxRounds===undefined?15:integer(config.maxRounds,"maxRounds",1,1000)};
}
function createEventBus(){
 const listeners=new Set();
 return Object.freeze({subscribe(fn){if(typeof fn!=="function")throw new TypeError("listener");listeners.add(fn);return ()=>listeners.delete(fn);},publish(event){const errors=[];for(const fn of [...listeners]){try{fn(event)}catch(error){errors.push(error)}}return errors;}});
}
function draw(p){
 if(p.hand.length>=10||!p.deck.length)return null;
 const card=p.deck.shift();p.hand.push(card);return card;
}
function has(unit,trait){return (unit.card.traits||[]).some(t=>typeof t==="string"&&t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase()===trait);}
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
 if(u.life===0){p.field[i]=null;p.graveyard.push(u.card);events.push({type:"creature.destroyed",player:p.id,slot:i,instanceId:u.card.instanceId});}
 }
 }
}
function effectiveStats(s,side,slot){
 const u=s.players[side].field[slot];if(!u)return null;
 const row=s.players[side].field.slice(slot<5?0:5,slot<5?5:10);
 const aura=row.reduce((n,v)=>n+(v&&v!==u&&v.life>0?level(v,"GENERAL"):0),0);
 const mods=u.modifiers||[];
 const sum=k=>mods.reduce((n,m)=>n+(m[k]||0),0);
 return {...u.card,attack:Math.max(0,u.card.attack+sum("attack")+aura),defense:Math.max(0,u.card.defense+sum("defense")+aura),life:Math.max(0,u.card.life+sum("life"))};
}
function lifeStatus(s,side,slot){
 const u=s.players[side].field[slot],e=effectiveStats(s,side,slot);
 const keys=["attack","defense","life","cost"];
 if(u.life<e.life||keys.some(k=>e[k]<u.card[k])||(u.modifiers||[]).some(m=>keys.some(k=>m[k]<0)))return "negative";
 if(keys.some(k=>e[k]>u.card[k])||(u.modifiers||[]).some(m=>keys.some(k=>m[k]>0)))return "positive";
 return "normal";
}
function heal(s,side,slot,amount,events){
 const u=s.players[side].field[slot];if(!u||u.life<=0)return;
 const before=u.life;u.life=Math.min(effectiveStats(s,side,slot).life,u.life+amount);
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
function beginTurn(s,events){
 expire(s,"turn.started",s.active,events);
 const p=s.players[s.active];p.supplies=Math.min(s.round,10);
 for(const unit of p.field)if(unit){unit.ready=true;unit.shadows=false;}
 events.push({type:"turn.started",player:s.active,round:s.round,supplies:p.supplies});
 const card=draw(p);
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
 for(const p of Object.values(s.players)){
  for(let i=0;i<5;i++)draw(p);
  events.push({type:"hand.initialized",player:p.id,count:p.hand.length});
 }
 s.phase="playing";if(!checkElimination(s,events))beginTurn(s,events);return events;
}
function endTurn(s,actor){
 if(s.phase!=="playing"||actor!==s.active)throw new Error("invalid turn");
 const events=[{type:"turn.ended",player:actor,round:s.round}];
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
 if(p.field[slot]||p.supplies<cost)throw new Error("summon unavailable");
 p.hand.splice(handIndex,1);p.supplies-=cost;if(p.costModifiers)p.costModifiers=p.costModifiers.filter(m=>m.instanceId!==card.instanceId);
 p.field[slot]={card,life:card.life,ready:false,shadows:slot>=5};
 return [{type:"creature.summoned",player:actor,slot,instanceId:card.instanceId},{type:"supplies.changed",player:actor,supplies:p.supplies}];
}
function move(s,actor,from,to){
 const p=ownTurn(s,actor);
 integer(from,"from",0,9);integer(to,"to",0,9);
 const unit=p.field[from];
 if(from===to||!unit||!unit.ready||p.field[to])throw new Error("move unavailable");
 p.field[from]=null;p.field[to]=unit;unit.ready=false;
 return [{type:"creature.moved",player:actor,from,to,instanceId:unit.card.instanceId}];
}
// Positional protection is an explicit policy; no implicit PE rule.
function canTargetOfficial(s,actor,from,to){
 const enemy=s.players[actor==='player'?'enemy':'player'];const unit=enemy.field[to];return !!unit&&!unit.shadows&&!(to>=5&&enemy.field[to-5]);
}
function swap(s,actor,from,to){const p=ownTurn(s,actor);integer(from,'from',0,9);integer(to,'to',0,9);const a=p.field[from],b=p.field[to];if(from===to||!a||!b||!a.ready||!b.ready)throw new Error('swap unavailable');p.field[from]=b;p.field[to]=a;a.ready=b.ready=false;return [{type:'creatures.swapped',player:actor,from,to}];}
function attack(s,actor,from,to,canTarget=canTargetOfficial){
 const p=ownTurn(s,actor),enemy=actor==="player"?"enemy":"player",q=s.players[enemy];
 integer(from,"from",0,9);integer(to,"to",0,9);
 const source=p.field[from],target=q.field[to];
 if(!source||!source.ready||!target)throw new Error("attack unavailable");
 if(!canTargetOfficial(s,actor,from,to)||typeof canTarget!=="function"||!canTarget(s,actor,from,to))throw new Error("target policy denied");
 const events=[{type:"attack.declared",player:actor,from,to,sourceInstanceId:source.card.instanceId,targetInstanceId:target.card.instanceId}];
 source.ready=false;source.shadows=false;
 const damage=effectiveStats(s,actor,from).attack,actual=Math.min(target.life,damage);
 target.life=Math.max(0,target.life-damage);
 events.push({type:"creature.damaged",player:enemy,slot:to,damage,life:target.life});
 if(actual>0&&has(source,"DEBILITAR"))modify(s,enemy,to,{attack:-1,defense:-1,source:"DEBILITAR"},events);
 if(actual>0&&has(source,"DRENAR"))heal(s,actor,from,actual,events);
 const retaliation=effectiveStats(s,enemy,to).defense;
 source.life=Math.max(0,source.life-retaliation);
 events.push({type:"creature.retaliated",player:enemy,slot:to,targetSlot:from,damage:retaliation});
 events.push({type:"creature.damaged",player:actor,slot:from,damage:retaliation,life:source.life});
 const strength=level(source,"FORTALECER");
 if(actual>0&&source.life>0&&strength)modify(s,actor,from,{attack:strength,defense:strength,source:"FORTALECER"},events);
 for(const [owner,slot,unit] of [[q,to,target],[p,from,source]]){
  if(unit.life===0){owner.field[slot]=null;owner.graveyard.push(unit.card);events.push({type:"creature.destroyed",player:owner.id,slot,instanceId:unit.card.instanceId});}
 }
 events.push({type:"attack.resolved",player:actor,from,to});checkElimination(s,events);return events;
}
export {createState,startMatch,endTurn,summon,move,swap,attack,effectiveStats,effectiveCost,canTargetOfficial}
