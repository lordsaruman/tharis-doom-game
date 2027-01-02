// PvE integration point, not a second engine. Adapted from PE 34bbc86
// arena-ai.js rankActions. Operates only on a player's filtered view.
export function practiceAction(game){
 const {self:p,other:q,opening,version}=game
 const action=(move,extra={})=>({version,move,...extra})
 if(game.result)return null
 if(opening){
  if(opening.confirmed)return null
  const indices=game.hand.flatMap((card,i)=>card.cost>3?[i]:[]).slice(0,opening.limit)
  return action('mulligan',{indices})
 }
 if(game.response)return game.response.priority?action('passResponse'):null
 if(!game.turn)return null
 if(game.pending)return action('resolve',{to:game.pending.choices.length?0:-1})
 const slots=game.board.slots
 const from=slots.find(i=>p.field[i]?.ready&&p.field[i].attack>0)
 if(from!==undefined){
  if(q.castle.target)return action('siege',{from})
  const to=q.field.findIndex(u=>u?.target)
  if(to>=0)return action('attack',{from,to})
 }
 const options=[]
 for(const [i,c] of game.hand.entries()){
  if(p.blockPlay||c.cost>p.supplies||c.kind!=='creature')continue
  for(const j of slots)if(!p.field[j]){
   const rear=j<5?p.field[j+5]:null,guard=j>=5?p.field[j-5]:null
   const threat=q.field.some(v=>v&&v.attack>=c.life)
   const protects=rear&&!rear.states.includes('Sombras')&&q.field.some(v=>v&&v.attack>=rear.life)&&c.life>rear.life
   const position=(j>=5?1:0)+(guard?2:0)+(protects?4:0)-(j<5&&threat?2:0)
   const efficiency=(c.attack+c.defense+c.life)/(1+c.cost)
   const reserveBonus=Math.min(2,Math.max(0,p.supplies-c.cost)*.25)
   options.push({from:i,to:j,score:2+c.attack+c.defense+c.life+position+Math.min(2,efficiency*.4)+reserveBonus})
  }
 }
 if(options.length){
  const {from,to}=options.sort((a,b)=>b.score-a.score)[0]
  return action('summon',{from,to})
 }
 return action('endTurn')
}
