// UXB-V1: domain events stay in the authoritative snapshot. No client-provided text.
export const UXB='uxb-1'
export function emit(s,type,side,text,details={},privateText){
 if(!s.log)return
 s.log.push({id:++s.sequence,round:s.round,type,side,text,...details,privateText})
}
export function visibleLog(s,side){
 return (s.log??[]).map(({privateText,side:owner,...event})=>({
  ...event,own:owner===side,text:owner===side&&privateText||event.text
 }))
}
export function draw(p){
 if(p.hand.length>=10||!p.deck.length)return null
 const card=p.deck.shift()
 p.hand.push(card)
 return card
}
export function drawEvent(s,p,origin){
 const card=draw(p)
 const text=card?'Comprou uma carta':p.hand.length>=10?'Compra bloqueada · mão cheia':'Compra bloqueada · baralho vazio'
 emit(s,card?'CARD_DRAWN':'CARD_DRAW_BLOCKED',p.id,text,{origin},card?'Comprou '+card.name:undefined)
 return card
}
export function initialize(s){
 s.sequence=0
 s.log=[]
 s.confirmed={player:false,enemy:false}
 emit(s,'MATCH_INITIALIZED',null,'Preparação da partida')
 for(const p of Object.values(s.players)){
  p.castle.runes=[]
  for(let hp=p.castle.max-10;hp>0;hp-=10)p.castle.runes.push({hp,broken:false})
 }
}
export function exchange(s,side,indices,randomInt){
 const p=s.players[side]
 if(s.phase!=='mulligan'||!p||s.confirmed[side]||!Array.isArray(indices)||
    indices.length>Math.min(3,p.deck.length)||new Set(indices).size!==indices.length||
    indices.some(i=>!Number.isInteger(i)||i<0||i>=p.hand.length))throw Error('Troca inválida')
 const held=indices.map(i=>p.hand[i])
 for(const i of indices)p.hand[i]=p.deck.shift()
 p.deck.push(...held)
 if(held.length)for(let i=p.deck.length-1;i>0;i--){
  const j=randomInt(i+1)
  ;[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]]
 }
 s.confirmed[side]=true
 emit(s,'MULLIGAN_CONFIRMED',side,'Mão confirmada',{},'Mão confirmada · trocas: '+held.length)
 return s.confirmed.player&&s.confirmed.enemy
}
export function castleLoss(s,side,before){
 const p=s.players[side],c=p.castle
 if(before<=c.life)return
 emit(s,'CASTLE_DAMAGE_APPLIED',side,'Castelo −'+(before-c.life)+' · '+c.life+' PV',{amount:before-c.life})
 if(c.life<=0)return
 for(const rune of c.runes??[]){
  if(rune.broken||before<=rune.hp||c.life>rune.hp)continue
  rune.broken=true
  emit(s,'RUNE_BROKEN',side,'Runa rompida · '+rune.hp+' PV',{hp:rune.hp})
  drawEvent(s,p,'rune')
 }
}
export function settle(s){
 if(s.rulesVersion!==UXB||s.pending||s.response||s.phase==='mulligan')return
 const defeated=p=>p.castle.life<=0||(!p.hand.length&&!p.deck.length&&!p.field.some(Boolean)&&
  !p.quick.some(Boolean)&&!p.castle.activeAbility&&!p.buildings.some(b=>b.usable!==false))
 const a=defeated(s.players.player),b=defeated(s.players.enemy)
 if(!a&&!b)return
 s.phase='finished'
 const reason=Object.values(s.players).some(p=>p.castle.life<=0)?'castle':'exhaustion'
 s.result={winner:a&&b?null:a?'enemy':'player',reason,round:s.round}
 emit(s,'MATCH_ENDED',s.result.winner,a&&b?'Empate':reason==='castle'?'Vitória por destruição do castelo':'Vitória por esgotamento')
}
