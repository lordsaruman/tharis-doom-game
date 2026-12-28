import {useState,useRef} from 'react'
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
 const [selection,set]=useState<{version:number,pick:Pick|null}|null>(null)
 const camera=useRef<HTMLDivElement>(null)
 const [zoom,scale]=useState(100)
 const [settings,configure]=useState(false)
 const [inspect,preview]=useState<Card|null>(null)
 const [numbers,toggle]=useState(true)
 const pick=selection?.version===game.version?selection.pick:null
 const can=game.turn&&!pending
 function choose(kind:Pick['kind'],index:number){
  set({version:game.version,pick:pick?.kind===kind&&pick.index===index?null:{kind,index}})
 }
 function row(side:Side,enemy:boolean,start:number){
  return <div className={"lane "+(enemy?"rival":"ally")+(start?" rear":" front")}>{[0,1,2,3,4].map(offset=>{
   const i=start+(enemy?4-offset:offset),c=side.field[i]
   const selected=!enemy&&pick?.kind==='field'&&pick.index===i
   const allowed=enemy?pick?.kind==='field'&&c?.target:
    pick?.kind==='hand'?!c:pick?!c||c.ready:c?.ready
   const label=(enemy?'Rival ':'Aliado ')+(i+1)+(c?' · '+c.name+' · '+stats(c):' · Livre')
   return <button key={i} aria-label={label} title={label} aria-pressed={selected}
    onPointerEnter={()=>preview(c)} onPointerLeave={()=>preview(null)} disabled={!can||!allowed} onClick={()=>{
     if(!pick||selected)choose('field',i)
     else send({move:enemy?'attack':pick.kind==='hand'?'summon':c?'swap':'move',from:pick.index,to:i})
    }}>
    {c?<><img src={'/catalog/'+c.fieldImage+'.png'} alt=""/>{numbers&&<b>{stats(c)}</b>}</>:null}
   </button>
  })}</div>
 }
 function supplies(p:Side,owner:string){
  return <div aria-label={'Suprimentos '+owner+' '+p.supplies} className={'stock '+owner}>
   <strong>{p.supplies}</strong>
   {Array.from({length:10},(_,i)=><i key={i} className={i<p.supplies?'lit':''}/>)}
  </div>
 }
 function piles(p:Side,enemy:boolean){
  return <div className={enemy?'opposing':'personal'}>
   <div className="pile grave">Cemitério · {p.fallen}</div>
   <div className="pile deck">Deck · {p.remaining}</div>
  </div>
 }
 function fan(i:number,n:number,enemy=false){
  const d=i-(n-1)/2
  return {left:(50+d*Math.min(enemy?5.4:7.5,42/Math.max(1,n-1)))+'%',
   transform:'translate(-50%,'+(enemy?-1:1)*d*d*(n>7?1.2:3)+'%) rotate('+d*(enemy?-4:5)+'deg)'}
 }
 function center(value:number){
  scale(value)
  requestAnimationFrame(()=>{
   const el=camera.current
   if(el)el.scrollTo((el.scrollWidth-el.clientWidth)/2,(el.scrollHeight-el.clientHeight)/2)
  })
 }
 const selected=pick&&(pick.kind==='hand'?game.hand[pick.index]:game.self.field[pick.index])
 const detail=inspect||selected
 return <section className="battle" aria-label={'Arena PvP contra '+opponent}>
  <span id="title" hidden>PvP</span>
  <div className="arenaCamera" ref={camera}>
   <div className="arenaScene" style={{width:zoom+'%'}}>
    <img className="enemyBanner" src="/arena/baldurs-gate.png" alt={opponent}/>
    <div className="backs" aria-label={'Cartas do adversário: '+game.other.count}>
     {Array.from({length:game.other.count},(_,i)=>
      <img alt="" key={i} style={fan(i,game.other.count,true)} src="/arena/arena-verso-carta-v3.webp"/>)}
    </div>
    {piles(game.other,true)}{piles(game.self,false)}
    {row(game.other,true,5)}{row(game.other,true,0)}
    {row(game.self,false,0)}{row(game.self,false,5)}
    {supplies(game.other,'rival')}{supplies(game.self,'aliado')}
    <div className="roundPanel">Rodada<strong>{game.round} / 15</strong></div>
    <div role="status" className={'turnPanel '+(game.turn?'blue':'red')}>
     {game.result||(game.turn?'Seu turno':'Turno do rival')}
    </div>
    <button className="passFlag" disabled={!can} onClick={()=>send({move:'endTurn'})}>
     <span>Passar o turno</span>
    </button>
    <div className="battleHand" aria-label="Sua mão">
     {game.hand.map((c,i)=>
      <button key={i} aria-label={c.name+' · Custo '+c.cost} title={c.name+' · '+stats(c)}
       style={fan(i,game.hand.length)} onPointerEnter={()=>preview(c)} onPointerLeave={()=>preview(null)}
       disabled={!can||c.cost>game.self.supplies} aria-pressed={pick?.kind==='hand'&&pick.index===i}
       onClick={()=>choose('hand',i)}>
       <img src={'/catalog/'+c.fieldImage+'.png'} alt=""/><i>{c.cost}</i>
      </button>)}
    </div>
    {detail&&<div className="cardReadout"><b>{detail.name}</b><br/>Ataque {detail.attack} · Defesa {detail.defense} · Vida {detail.life}</div>}
    <div className="battleNote" aria-live="polite">{message||(selected?(pick?.kind==='hand'?'Escolha uma casa livre':'Escolha o alvo ou a posição'):game.version?game.last:'')}</div>
    {game.result&&<div className="arenaResult"><h2>{game.result}</h2>Baixas · Você {game.self.fallen} — Rival {game.other.fallen}
     <button onClick={leave}>Voltar ao salão</button></div>}
   </div>
  </div>
  <button className="arenaExit" onClick={()=>{if(game.result||window.confirm('Sair encerra o duelo para ambos. Sair agora?'))leave()}}>Sair da Arena</button>
  <button className="arenaGear" aria-label="Configurações da arena" aria-expanded={settings} onClick={()=>configure(!settings)}/>
  <div className="arenaZoom">
   <input aria-label="Zoom da arena" type="range" min="100" max="180" step="5" value={zoom} onChange={e=>center(Number(e.target.value))}/>
   {zoom}% <button onClick={()=>center(100)}>Centralizar</button>
  </div>
  {settings&&<div className="arenaHelp">
   <strong>Duelo contra {opponent}</strong>
   <p>Selecione uma carta com custo disponível e uma casa livre. No próximo turno, selecione uma criatura pronta e depois o alvo ou a nova posição.</p>
   <p>Os valores indicam ataque, defesa e vida. Neste teste, as criaturas usam os atributos básicos, sem efeitos de texto. A partida dura até 15 rodadas.</p>
   <label><input type="checkbox" checked={numbers} onChange={()=>toggle(!numbers)}/> Mostrar atributos</label>
   <button onClick={()=>configure(false)}>Fechar</button>
  </div>}
 </section>
}
