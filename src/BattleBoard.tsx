import {useState} from 'react'
import './battle.css'

type Card={name:string,fieldImage:string,attack:number,defense:number,life:number,cost:number}
type Side={supplies:number,remaining:number,count:number,fallen:number,field:((Card&{ready:boolean,target:boolean})|null)[]}
export type Battle={round:number,turn:boolean,version:number,result:string|null,last:string,hand:Card[],self:Side,other:Side}
export type Play={move:'attack'|'move'|'swap'|'summon'|'endTurn',from?:number,to?:number}
type Pick={kind:'hand'|'field',index:number}
const stats=(c:Card)=>c.attack+' / '+c.defense+' / '+c.life

export function BattleBoard({game,opponent,send,leave,pending,message}:{
 game:Battle,opponent:string,send:(play:Play)=>void,leave:()=>void,pending:boolean,message:string
}){
 const [pick,set]=useState<Pick|null>(null)
 const can=game.turn&&!pending
 function choose(kind:Pick['kind'],index:number){
  set(pick?.kind===kind&&pick.index===index?null:{kind,index})
 }
 function row(side:Side,enemy:boolean,start:number){
  return <div className="lane">{[0,1,2,3,4].map(offset=>{
   const i=start+offset,c=side.field[i]
   const selected=!enemy&&pick?.kind==='field'&&pick.index===i
   const allowed=enemy?pick?.kind==='field'&&c?.target:
    pick?.kind==='hand'?!c:pick?!c||c.ready:c?.ready
   const label=(enemy?'Rival ':'Aliado ')+(i+1)+(c?' · '+c.name+' · '+stats(c):' · Livre')
   return <button key={i} aria-label={label} title={label} aria-pressed={selected}
    disabled={!can||!allowed} onClick={()=>{
     if(!pick||selected)choose('field',i)
     else send({move:enemy?'attack':pick.kind==='hand'?'summon':c?'swap':'move',from:pick.index,to:i})
    }}>
    {c?<><img src={'/catalog/'+c.fieldImage+'.png'} alt=""/><b>{stats(c)}</b></>:i+1}
   </button>
  })}</div>
 }
 function bar(side:Side,name:string){
  return <div className="battleBar"><strong>{name}</strong><span>Suprimentos {side.supplies}</span>
   <span>Mão {side.count} · Deck {side.remaining} · Baixas {side.fallen}</span></div>
 }
 const card=pick&&(pick.kind==='hand'?game.hand[pick.index]:game.self.field[pick.index])
 return <section className="battle">
  <span id="title" hidden>PvP</span>
  <div className="battleTop">
   <button onClick={()=>{if(game.result||window.confirm('Sair encerra o duelo para ambos. Sair agora?'))leave()}}>Sair do encontro</button>
   <strong>Rodada {game.round}/15</strong>
   <button disabled={!can} onClick={()=>send({move:'endTurn'})}>Passar turno</button>
  </div>
  <h2>{game.result||(game.turn?'Seu turno':'Turno do adversário')}</h2>
  <div className="battleField">
   {bar(game.other,opponent)}
   {row(game.other,true,5)}{row(game.other,true,0)}
   <div className="battleNote">{game.last} · Ataque / Defesa / Vida</div>
   {row(game.self,false,0)}{row(game.self,false,5)}
   {bar(game.self,'Você')}
  </div>
  <div role="status">{message||(game.result?'Encontro encerrado':!game.turn?'Aguarde a jogada do adversário':
   card?card.name+' · '+(pick?.kind==='hand'?'Escolha uma casa livre':'Escolha um alvo ou uma casa aliada'):
   'Selecione uma carta ou criatura iluminada. Sem ações disponíveis? Passe o turno.')}</div>
  <div className="battleHand">{game.hand.map((c,i)=>
   <button key={i} aria-label={c.name+' · Custo '+c.cost} title={c.name+' · '+stats(c)}
    disabled={!can||c.cost>game.self.supplies} aria-pressed={pick?.kind==='hand'&&pick.index===i} onClick={()=>choose('hand',i)}>
    <img src={'/catalog/'+c.fieldImage+'.png'} alt=""/><i>{c.cost}</i><b>{stats(c)}</b>
   </button>)}</div>
  <small>Encontro confirmado · Teste de criaturas sem efeitos de texto ou recompensas</small>
 </section>
}
