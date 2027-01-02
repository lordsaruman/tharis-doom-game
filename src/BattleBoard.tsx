import {StatusFx} from './StatusFx'
import {GuardChoice} from './GuardChoice'
import {fieldArt} from './fieldArt'
import {useEffect,useLayoutEffect,useState,useRef} from 'react'
import './battle.css'
import './combatUX.css'
import './art.css'
import './castleV6.css'
import {useCombatEvents,type CombatEvent,type Speed} from './combatEvents'
import {unlockSound} from './pe-combat.js'
import {OracleOrder,type Oracle} from './OracleOrder'
import {Chronicles,Opening,Inspection} from './CombatPanels'

export type Card={description?:string,traits?:string[],maxLife?:number,base?:{attack:number,defense:number,life:number},modifiers?:{attack?:number,defense?:number,life?:number}[],quickMagic?:boolean,name:string,fieldImage:string,attack:number,defense:number,life:number,cost:number,kind:string,choices?:string[],states?:string[]}
type Quick={name:string,cost:number,fieldImage:string,choices:string[]}
type Side={blockPlay?:boolean,quick:(Quick|{hidden:true}|null)[],castle:{runes?:{hp:number,broken:boolean}[],life:number,max:number,dome?:boolean,target:boolean},guard?:string,buildings:{name:string,active:boolean,slot:number,fieldImage:string}[],souls?:number,supplies:number,remaining:number,count:number,fallen:number,field:((Card&{ready:boolean,target:boolean})|null)[]}
export type Battle={pressage?:Card,forecasts?:Record<number,Record<string,string[]>>,reason?:string,rulesVersion?:string,opening?:{confirmed:boolean,other:boolean,limit:number},events:CombatEvent[],response?:{preview?:string[],label:string,priority:boolean,passes:number,queue:{own:boolean,name:string,target:string}[]},board?:{version:string,front:number[],quick:number,construction:number},absorbUntil?:number,pending?:{title:string,oracle?:Oracle,points?:number,choices:string[]},round:number,turn:boolean,version:number,result:string|null,last:string,hand:Card[],self:Side,other:Side}
export type Play={indices?:number[],move:'mulligan'|'prepare'|'activate'|'passResponse'|'attack'|'move'|'swap'|'summon'|'endTurn'|'guardHand'|'guardField'|'guardMode'|'deploy'|'siege'|'cast'|'resolve'|'wake',from?:number,to?:number,mode?:string}
type Pick={kind:'hand'|'field',index:number}
function StateLabel({states=[]}:{states?:string[]}){
 if(!states.length)return null
 return <em data-count={states.length>1?states.length+' efeitos':undefined}>{states.join(' · ')}</em>
}

function FieldFace({card:c,numbers}:{card:Card,numbers:boolean}){
 const src=fieldArt(c.fieldImage)
 return <><img src={src} alt="" onError={e=>{e.currentTarget.onerror=null;if(src.startsWith('/field/')&&e.currentTarget.getAttribute('src')===src)e.currentTarget.src='/catalog/'+c.fieldImage+'.png'}}/>
 <StatusFx art={src} key={c.fieldImage} states={c.states} traits={c.traits}/>
 {src.startsWith('/field/')&&<span className="unitFrame" aria-hidden="true">{numbers&&[c.life,c.cost,c.attack,c.defense].map((v,i)=><strong key={i}>{v}</strong>)}</span>}</>
}
const stats=(c:Card)=>c.attack+' / '+c.defense+' / '+c.life

export function BattleBoard({game,opponent,send,leave,pending,message}:{
 game:Battle,opponent:string,send:(play:Play)=>void,leave:()=>void,pending:boolean,message:string
}){
 const root=useRef<HTMLElement>(null)
 const [notices,remember]=useState<{text:string,until:number}[]>([])
 const [history,showHistory]=useState(false)
 const [seenPressage,markSeen]=useState(-1)
 const pressage=game.pressage&&seenPressage!==game.version&&matchMedia('(min-width:841px) and (orientation:landscape)').matches?game.pressage:null
 const [large,inspectCard]=useState<Card|null>(null)
 const [speed,setSpeed]=useState<Speed>('normal')
 const [sound,setSound]=useState(false)
 useCombatEvents(root,game.events??[],game.version,speed,sound)
 const hold=useRef<number|undefined>(undefined),held=useRef(false)
 const desktop=()=>matchMedia('(min-width:841px) and (orientation:landscape)').matches
 const [holding,setHolding]=useState(false)
 const stopHold=()=>window.clearTimeout(hold.current)
 useEffect(()=>{
  function release(){
   stopHold()
   if(held.current&&desktop()){inspectCard(null);setHolding(false)}
  }
  const types=['pointerup','pointercancel','blur']
  types.forEach(t=>window.addEventListener(t,release,true))
  return ()=>{stopHold();types.forEach(t=>window.removeEventListener(t,release,true))}
 },[])
 function inspectAction(card:Card|null){
  return {
   onPointerDown:(e:React.PointerEvent)=>{
    stopHold();held.current=false
    if(card&&e.button===0)hold.current=window.setTimeout(()=>{held.current=true;setHolding(desktop());inspectCard(card)},410)
   },
   onPointerUp:stopHold,onPointerCancel:stopHold,onPointerOut:(e:React.PointerEvent)=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))stopHold()},
   onClickCapture:(e:React.MouseEvent)=>{if(held.current||e.currentTarget.getAttribute('aria-disabled')==='true'){e.preventDefault();e.stopPropagation();held.current=false}},
   onContextMenu:(e:React.MouseEvent)=>{if(card){e.preventDefault();setHolding(false);inspectCard(card)}}}
 }
 const [selection,set]=useState<{version:number,pick:Pick|null}|null>(null)
 const camera=useRef<HTMLDivElement>(null)
 const [zoom,scale]=useState(100)
 const focusPoint=useRef<[number,number]|null>(null)
 useLayoutEffect(()=>{
  if(focusPoint.current)camera.current?.scrollTo(...focusPoint.current)
  focusPoint.current=null
 },[zoom])
 useEffect(()=>{
  const el=camera.current
  if(!el)return
  let drag:PointerEvent|undefined
  function wheel(e:WheelEvent){
   if(!desktop()||e.ctrlKey||!e.deltaY)return
   e.preventDefault()
   const box=el!.getBoundingClientRect(),x=e.clientX-box.x,y=e.clientY-box.y
   const next=Math.max(100,Math.min(180,zoom-Math.sign(e.deltaY)*5))
   const left=(el!.scrollLeft+x)*next/zoom-x,top=(el!.scrollTop+y)*next/zoom-y
   if(next===zoom)return
   focusPoint.current=[left,top]
   scale(next)
  }
  function down(e:PointerEvent){
   if(!desktop()||e.button!==1)return
   e.preventDefault()
   drag=e
   el!.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent){
   if(!drag||drag.pointerId!==e.pointerId)return
   if(!(e.buttons&4)){drag=undefined;return}
   el!.scrollBy(drag.clientX-e.clientX,drag.clientY-e.clientY)
   drag=e
  }
  el.addEventListener('wheel',wheel,{passive:false})
  el.addEventListener('pointerdown',down)
  el.addEventListener('pointermove',move)
  return ()=>{
   el.removeEventListener('wheel',wheel)
   el.removeEventListener('pointerdown',down)
   el.removeEventListener('pointermove',move)
  }
 },[zoom])
 const [settings,configure]=useState(false)
 const [inspect,preview]=useState<{zone:'self'|'other'|'hand',index:number}|null>(null)
 const [numbers,toggle]=useState(true)
 const pick=selection?.version===game.version?selection.pick:null
 useEffect(()=>{
  if(game.opening||!game.last||speed!=='normal'||!matchMedia('(min-width:841px) and (orientation:landscape) and (prefers-reduced-motion:no-preference)').matches){
   remember([]);return
  }
  const entry={text:game.last,until:Date.now()+3333}
  remember(old=>[...old.filter(x=>x.text!==entry.text&&x.until>Date.now()).slice(-2),entry])
 },[game.last,game.opening?.confirmed,speed])
 useEffect(()=>{
  if(!notices.length)return
  const timer=setTimeout(()=>remember(old=>old.filter(x=>x.until>Date.now())),Math.max(1,notices[0].until-Date.now()))
  return ()=>clearTimeout(timer)
 },[notices])
 useEffect(()=>{
  if(!game.absorbUntil||pending)return
  const timer=window.setTimeout(()=>send({move:'resolve',to:1}),Math.max(0,game.absorbUntil-Date.now())+(game.turn?50:500))
  return ()=>window.clearTimeout(timer)
 },[game.absorbUntil,game.version,pending,game.turn])
 const windowState=game.response
 const autoPass=windowState?.priority&&!game.self.quick.some(c=>c&&'name' in c&&c.cost<=game.self.supplies&&c.choices.length)
 useEffect(()=>{
  if(!autoPass||pending||message)return
  const timer=setTimeout(()=>send({move:'passResponse'}),speed==='normal'?2167:650)
  return ()=>clearTimeout(timer)
 },[autoPass,pending,game.version,message])
 const [activation,activate]=useState<{version:number,index:number}|null>(null)
 const selectedQuick=activation?.version===game.version?game.self.quick[activation.index]:null
 const quick=selectedQuick&&'name' in selectedQuick?selectedQuick:null
 const can=game.turn&&!pending&&!game.pending&&!windowState
 const v6=game.board?.version==='V6'
 const hand=pick?.kind==='hand'?game.hand[pick.index]:null
 const playable=(c:Card)=>!!can&&!game.self.blockPlay&&(c.quickMagic?game.self.quick.includes(null):
  c.cost<=game.self.supplies&&(c.kind==='creature'?game.self.field.some((u,i)=>!u&&(i===10||!v6||i!==2&&i!==7)):!!c.choices?.length))
 const [hover,aim]=useState<string>()
 const targetEvents=(enemy:boolean,key:string)=>enemy?{
  onMouseEnter:()=>aim(key),onMouseLeave:()=>aim(undefined),onFocus:()=>aim(key),onBlur:()=>aim(undefined)
 }:{}
 const attacker=pick?.kind==='field'&&pick.index!==10
 const desktopGuard=matchMedia('(min-width:841px) and (orientation:landscape)').matches
 const deploying=desktopGuard&&pick?.kind==='field'&&pick.index===10
 const hasSpace=game.self.field.some((unit,i)=>i<10&&!unit&&(!v6||i!==2&&i!==7))
 const [guardMenu,openGuard]=useState<number|null>(null)
 function choose(kind:Pick['kind'],index:number){
  set({version:game.version,pick:pick?.kind===kind&&pick.index===index?null:{kind,index}})
 }
 function row(side:Side,enemy:boolean,start:number){
  return <div className={"lane "+(enemy?"rival":"ally")+(start?" rear":" front")}>{[0,1,2,3,4].map(offset=>{
   const i=start+(enemy?4-offset:offset),c=side.field[i]
   if(v6&&offset===2)return <div key="center" className="centerSpace"/>
   const number=v6?(start?4:0)+game.board!.front.indexOf(i%5)+1:i+1
   const selected=!enemy&&pick?.kind==='field'&&pick.index===i
   const allowed=enemy?attacker&&c?.target:
    hand?hand.kind==='creature'&&!c:pick?!c||pick.index!==10&&c.ready:c?.ready
   const bastion=c?.traits?.includes('BASTIÃO')?(start?'inativo':'ativo'):undefined
   const label=(enemy?'Rival ':'Aliado ')+number+(c?' · '+c.name+' · '+stats(c):' · Livre')
   return <button key={i} {...targetEvents(enemy,String(i))} {...inspectAction(c)} data-mark={enemy?(c?.states?.includes('Protegido')?'protected':attacker&&c&&!allowed?'invalid':undefined):!c&&pick?.kind==='field'?'move':c&&!c.ready?'spent':undefined} data-side={enemy?'other':'self'} data-place={i}
    className={[deploying&&can&&!enemy&&!c?'guardDestination':'',c?.states?.includes('Sombras')?'inShadows':'',can&&!enemy&&c?.ready?'td-combat-ready':'',can&&enemy&&allowed?'targetable':''].join(' ')}
    data-bastion={bastion} aria-label={label} title={bastion?label+' · Bastião '+bastion:label} aria-pressed={selected}
    onPointerEnter={()=>preview({zone:enemy?'other':'self',index:i})} onPointerLeave={()=>preview(null)} aria-disabled={!can||!allowed} onClick={()=>{
     if(!pick||selected)choose('field',i)
     else if(!enemy&&c&&pick.kind==='field'&&pick.index!==10&&desktop()){
      if(window.confirm('Trocar de lugar com '+c.name+'? As duas cartas gastarão sua ação.'))send({move:'swap',from:pick.index,to:i})
      else set(null)
     }
     else send({move:enemy?'attack':pick.kind==='hand'?'summon':pick.index===10?'deploy':c?'swap':'move',from:pick.index,to:i})
    }}>
    {c?<><FieldFace card={c} numbers={numbers}/>{numbers&&<b className="legacyStats">{stats(c)}</b>}<StateLabel states={c.states}/></>:null}
   </button>
  })}</div>
 }
 function castle(p:Side,enemy:boolean){
  const g=p.field[10]
  const target=can&&attacker&&enemy
  return <div className={'fortress '+(enemy?'redKeep':'blueKeep')}>
   <button {...targetEvents(enemy,'castle')} data-side={enemy?'other':'self'} data-place="castle" className="castleSlot" aria-label={(enemy?"Castelo rival":"Seu castelo")+" · "+p.castle.life+"/"+p.castle.max} disabled={!target||!p.castle.target} onClick={()=>send({move:'siege',from:pick?.index})}>
    {v6&&<span aria-hidden="true" className="keepArt"><span className="keepPortrait"/><span className="keepFrame"/></span>}
    {v6?<><svg viewBox="0 0 40 38" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M3 5h4v4h4V5h4v10l-2 2v4h4V3h6v18h4v-4l-2-2V5h4v4h4V5h4v10l-2 2v15h3v3H2v-3h3V17l-2-2ZM16 33h8v-6a4 4 0 0 0-8 0ZM8 22h3v-5H8ZM29 22h3v-5h-3Z"/></svg><small>{enemy?'Castelo rival':'Seu castelo'}</small></>:<>♜ {enemy?'Castelo rival':'Seu castelo'} · </>}{p.castle.life}/{p.castle.max}
    <span className="castleGauge" aria-hidden="true"><i style={{width:(100*p.castle.life/p.castle.max)+'%'}}/></span>
    {v6&&<span className="keepValue" aria-hidden="true">{p.castle.life}/{p.castle.max}</span>}
    <meter min="0" max={p.castle.max} value={p.castle.life}/>
    {(p.castle.dome||!p.castle.target)&&<span className="protection">{p.castle.dome?'Domo de Platina':'Protegido'}</span>}
   </button>
   {p.castle.runes&&<div className="runestones" aria-label="Runas do castelo">{p.castle.runes.map(r=>
    <i key={r.hp} data-rune={(enemy?'other':'self')+r.hp} data-broken={r.broken} title={r.hp+' PV · '+(r.broken?'Rompida':'Intacta')}>{r.hp}</i>)}</div>}
   <button {...targetEvents(enemy,'10')} {...inspectAction(g)} data-side={enemy?'other':'self'} data-place={10} aria-pressed={!enemy&&deploying} className={'guardSlot'+(target&&g?.target?' targetable':'')} onPointerEnter={()=>preview({zone:enemy?'other':'self',index:10})} onPointerLeave={()=>preview(null)} title={g?g.name+' · '+stats(g):'Guarnição'} aria-disabled={!can||(enemy?!target||!g?.target:g?!g.ready:!pick||!!hand?.choices)}
    onClick={()=>{
     if(enemy)return send({move:'attack',from:pick?.index,to:10})
     if(!g)return openGuard(game.version)
     choose('field',10)
     if(desktopGuard&&!deploying)openGuard(game.version)
    }}>
    {v6&&g?<><FieldFace card={g} numbers={numbers}/><b>{p.guard}<span className="legacyStats"><br/>{stats(g)}</span></b><StateLabel states={g.states}/></>:g?<>{p.guard} · {stats(g)}<br/>{g.name} {g.states?.join(' ')}</>:enemy?'Sem guardião':'Guarnecer'}
   </button>
   {v6?[0,1].map(i=>{
    const b=p.buildings.find(b=>b.slot===i)
    const prepared=p.quick[i]
    const edge=(enemy?1-i:i)?' east':' west'
    return <div key={i}>
     <div className={'auxSlot works'+edge} title={b?b.name+(b.active?' · ativa':' · próxima rodada'):'Construção'}>
      {b?<><img alt="" src={fieldArt(b.fieldImage)}/><b>{b.active?'◆':'◷'} {b.name}</b></>:<><strong>⚒</strong>Construção</>}
     </div>
     {prepared&&'name' in prepared?<button className={'auxSlot quick'+edge} title={prepared.name}
      disabled={pending||!windowState?.priority||prepared.cost>p.supplies||!prepared.choices.length}
      onClick={()=>activate({version:game.version,index:i})}><img alt={prepared.name} src={fieldArt(prepared.fieldImage)}/><b>ϟ {prepared.cost}</b></button>
      :<div className={'auxSlot quick'+edge}>{prepared?<img alt="Magia oculta" src="/arena/arena-verso-carta-v3.webp"/>:<><strong>ϟ</strong>Rápida</>}</div>}
    </div>
   }):p.buildings.map((b,i)=><span key={i}>{b.active?'◆':'◷'} {b.name}</span>)}
  </div>
 }
 function supplies(p:Side,owner:string){
  return <div aria-label={'Suprimentos '+owner+' '+p.supplies} className={'stock '+owner}>
   <strong>{p.supplies}</strong>
   {desktopGuard&&!!p.souls&&<small aria-label="Almas">{p.souls} Almas</small>}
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
 const hovered=inspect&&(inspect.zone==='hand'?game.hand[inspect.index]:game[inspect.zone].field[inspect.index])
 const detail=hovered||selected
 const forecast=attacker&&pick&&hover&&game.forecasts?.[pick.index]?.[hover]
 return <section ref={root} className="battle" data-speed={speed} onKeyDown={e=>{if(e.key==='Escape'){inspectCard(null);showHistory(false);configure(false)}}} aria-label={'Arena PvP contra '+opponent}>
  <span id="title" hidden>PvP</span>
  <div className="td-v6-effects" aria-hidden="true"/>
  <div className="arenaCamera" ref={camera}>
   <div className={v6?"arenaScene boardV6":"arenaScene"} style={{width:zoom+'%'}}>
    {v6&&<div className="arenaLight" aria-hidden="true">{[[3.6,26],[5.6,23],[8,26],[92,26],[94.5,23],[96.4,26],[3,56],[5.3,55],[7.6,57],[92,57],[94.5,55],[97,56],[9.8,76],[13.6,90],[15.6,90],[83,90],[85,90],[87,91]].map(([x,y],i)=><i key={i} style={{left:x+"%",top:y+"%",animationDelay:-i*.37+"s",animationDuration:((1.1+i%5*.17)/.3)+"s"}}/>)}</div>}
    <img className="enemyBanner" src="/arena/baldurs-gate.png" alt={opponent}/>
    <div className="backs" aria-label={'Cartas do adversário: '+game.other.count}>
     {Array.from({length:game.other.count},(_,i)=>
      <img alt="" key={i} style={fan(i,game.other.count,true)} src="/arena/arena-verso-carta-v3.webp"/>)}
    </div>
    {piles(game.other,true)}{piles(game.self,false)}
    {row(game.other,true,5)}{row(game.other,true,0)}
    {row(game.self,false,0)}{row(game.self,false,5)}
    {supplies(game.other,'rival')}{supplies(game.self,'aliado')}
    {castle(game.self,false)}{castle(game.other,true)}
    <div className="roundPanel">Rodada<strong>{game.round}</strong></div>
    <div role="status" className={'turnPanel '+(game.turn?'blue':'red')}>
     {game.result||(game.opening?'Preparação':windowState?(windowState.priority?'Sua resposta':'Aguardando') :game.turn?'Seu turno':'Turno do rival')}
    </div>
    <button className="passFlag" disabled={!can} onClick={()=>send({move:'endTurn'})}>
     <span>Passar o turno</span>
    </button>
    <div className="battleHand" aria-label="Sua mão">
     {game.hand.map((c,i)=>
      <button key={i} {...inspectAction(c)} className={playable(c)?'canPlay':''} aria-label={c.name+' · Custo '+c.cost} title={game.self.blockPlay?'Cartas bloqueadas neste turno':c.name+' · '+stats(c)}
       style={fan(i,game.hand.length)} onPointerEnter={()=>preview({zone:'hand',index:i})} onPointerLeave={()=>preview(null)}
       aria-disabled={!playable(c)} aria-pressed={pick?.kind==='hand'&&pick.index===i}
       onClick={e=>{
        const r=e.currentTarget.getBoundingClientRect()
        if(root.current)root.current.dataset.handOrigin=JSON.stringify([r.left,r.top,r.width,r.height])
        choose('hand',i)
       }}>
       <img src={'/catalog/'+c.fieldImage+'.png'} alt=""/><i>{c.cost}</i>
      </button>)}
    </div>
    {forecast?<aside className="combatForecast" aria-live="polite"><strong>Previsão do ataque</strong>{forecast.map((line,i)=><p key={i}>{line}</p>)}<small>Antes das respostas</small></aside>:detail&&<div className="cardReadout"><b>{detail.name}</b><br/>{detail.kind==='creature'?stats(detail):detail.kind==='building'?'Construção':'Magia'} · Custo {detail.cost}
     {detail.states&&<span className="fieldDetails">{[...new Set([...(detail.traits??[]),...detail.states].map(s=>s.toLocaleLowerCase('pt-BR')))].join(' · ')}</span>}
    </div>}
    <div className="battleNote" hidden={!!forecast} aria-live="polite">{game.opening?'':message||(selected?(hand?'Escolha uma casa ou guarneça':deploying?'Escolha uma casa livre para o guardião':'Escolha alvo ou posição'):<>{notices.filter(x=>x.text!==game.last).map(x=><small key={x.text} style={{display:'block',opacity:.8}}>{x.text}</small>)}{game.last}</>)}</div>
    {pick?.kind==='field'&&<div className="fieldOptions">
     {pick.index===10&&<button onClick={()=>openGuard(game.version)}>Trocar modo</button>}
     {game.self.field.map((u,i)=>u?.states?.includes('Sono')&&<button key={i} onClick={()=>send({move:'wake',from:pick.index,to:i})}>Acordar {u.name}</button>)}
    </div>}
    {game.result&&<div className="arenaResult" data-outcome={game.result==='Vitória'?'victory':game.result==='Derrota'?'defeat':'draw'} data-fall={game.reason==='castle'}><h2>{game.result}</h2>
     <p>{game.reason==='exhaustion'?'Esgotamento de recursos':'Queda do castelo'} · Rodada {game.round}</p>
     <p>Vida dos castelos · {game.self.castle.life} × {game.other.castle.life}</p>
     <p>Cemitério · {game.self.fallen} × {game.other.fallen}</p>
     <button onClick={leave}>Voltar ao salão</button></div>}
   </div>
  </div>
  {game.opening&&<Opening game={game} pending={pending} send={send} inspect={inspectCard} message={message}/>}
  {!game.opening&&<button className="chronicleToggle" aria-expanded={history} onClick={()=>showHistory(!history)}>Crônicas</button>}
  {history&&<Chronicles events={game.events??[]} close={()=>showHistory(false)}/>}
  {hovered&&inspect?.zone!=='hand'&&!large&&!pressage&&desktop()&&<img className="fieldPreview" alt="" src={'/catalog/'+hovered.fieldImage+'.png'}/>}
  {pressage?<Inspection card={pressage} title="Presságio · Topo do grimório" close={()=>markSeen(game.version)}/>:large&&<Inspection transient={holding} card={large} close={()=>inspectCard(null)}/>}
  {windowState&&<aside className="responseBox" aria-label="Respostas">
   <strong>{windowState.priority?'Sua resposta':'Resposta do rival'}</strong>
   <p>{windowState.label}</p>
   {windowState.preview&&<div className="forecastLines">Antes das respostas{windowState.preview.map((x,i)=><p key={i}>{x}</p>)}</div>}
   {windowState.queue.map((x,i)=><p key={i}>{i+1}. {x.own?'Você':'Rival'} · {x.name} · {x.target}</p>)}
   <p>Dois passes resolvem o ataque · {windowState.passes}/2</p>
   {windowState.priority&&<>{game.self.quick.map((c,i)=>c&&'name' in c&&<button key={i} disabled={pending||c.cost>game.self.supplies||!c.choices.length}
    onClick={()=>activate({version:game.version,index:i})}>{c.name} · {c.cost}{c.cost>game.self.supplies?' · Sem suprimentos':!c.choices.length?' · Sem alvo':''}</button>)}
    <button disabled={pending||!!quick} onClick={()=>send({move:'passResponse'})}>{autoPass&&!message?'Sem magia rápida · passando…':'Passar resposta'}</button></>}
   {message&&<p>{message}</p>}
  </aside>}
  {quick&&<div className="arenaHelp spellOptions" role="dialog"><strong>{quick.name} · {quick.cost}</strong>
   {quick.choices.map((label,i)=><button key={i} disabled={pending} onClick={()=>send({move:'activate',from:activation?.index,to:i})}>{label}</button>)}
   <button onClick={()=>activate(null)}>Cancelar</button></div>}
  {desktopGuard&&game.pending?.oracle?
   <OracleOrder key={game.version} oracle={game.pending.oracle} busy={pending} message={message}
    confirm={to=>send({move:'resolve',to})}/>
   :guardMenu===game.version&&!game.pending&&!hand?.choices&&!hand?.quickMagic&&desktopGuard?
   <GuardChoice deploy={deploying?()=>openGuard(null):undefined} hasSpace={hasSpace} active={game.self.guard} busy={!!pending} message={message}
    cancel={()=>{openGuard(null);set(null)}}
    choose={mode=>send({move:hand?'guardHand':pick?.index===10?'guardMode':'guardField',from:pick?.index,mode})}/>
   :(game.pending||hand?.choices||guardMenu===game.version)&&<div className="arenaHelp spellOptions" role="dialog" aria-label="Escolha de ação">
   <strong>{game.pending?.title||hand?.choices&&hand.name||'Modo da guarnição'}</strong>
   {message&&<p>{message}</p>}
   {hand?.quickMagic?<><p>Preparar em segredo · custo {hand.cost} na ativação</p>
    {game.self.quick.map((c,i)=><button key={i} disabled={pending||!!c} onClick={()=>send({move:'prepare',from:pick?.index,to:i})}>{i?'Direita':'Esquerda'}{c?' · Ocupada':''}</button>)}
   </>:game.pending||hand?.choices?<><p>{desktopGuard&&game.absorbUntil?'3 segundos · sem resposta, o dano segue para o alvo':game.pending?.points!==undefined?game.pending.points+' PV disponíveis':hand?.choices?.length===0?'Nenhum alvo válido agora.':'Escolha o efeito ou alvo'}</p>
    {(game.pending?.choices??hand?.choices??[]).map((text,i)=><button key={i} disabled={pending} onClick={()=>send({move:game.pending?'resolve':'cast',from:pick?.index,to:i})}>{text}</button>)}
    {game.pending?.points!==undefined&&<button disabled={pending} onClick={()=>send({move:'resolve',to:-1})}>Concluir Sono</button>}
   </>:['Sentinela','Protetor','Vingador'].map((mode,i)=><button key={mode} disabled={pending||game.self.guard===mode}
    onClick={()=>send({move:hand?'guardHand':pick?.index===10?'guardMode':'guardField',from:pick?.index,mode})}>{mode} · {['impede ataques diretos','reduz o dano pela Defesa','retalia pelo castelo'][i]}</button>)}
   {!game.pending&&<button disabled={pending} onClick={()=>{openGuard(null);set(null)}}>Cancelar</button>}
  </div>}
  <button className="arenaExit" onClick={()=>{if(game.result||window.confirm('Sair encerra o duelo para ambos. Sair agora?'))leave()}}>Sair da Arena</button>
  <button className="arenaGear" aria-label="Configurações da arena" aria-expanded={settings} onClick={()=>configure(!settings)}/>
  <div className="arenaZoom">
   <input aria-label="Zoom da arena" type="range" min="100" max="180" step="5" value={zoom} onChange={e=>center(Number(e.target.value))}/>
   {zoom}% <button onClick={()=>center(100)}>Centralizar</button>
  </div>
  {settings&&<div className="arenaHelp">
   <strong>Duelo contra {opponent}</strong>
   <p>Selecione uma carta com custo disponível e uma casa livre. No próximo turno, selecione uma criatura pronta e depois o alvo ou a nova posição.</p>
   <p>Destrua o castelo rival. Escolha uma criatura e clique no castelo para atacar. Guarnecer consome a ação de uma criatura em campo. V indica vanguarda e R indica retaguarda.</p>
   <p>Clique com o botão direito em uma carta para inspecioná-la. Cada runa rompida concede uma tentativa de compra.</p>
   <label>Velocidade <select aria-label="Velocidade" value={speed} onChange={e=>setSpeed(e.target.value as Speed)}><option value="normal">Normal</option><option value="fast">Rápida</option><option value="instant">Instantânea</option></select></label>
   <label><input type="checkbox" checked={sound} onChange={e=>{if(e.target.checked)unlockSound();setSound(e.target.checked)}}/> Sons de combate</label>
   <label><input type="checkbox" checked={numbers} onChange={()=>toggle(!numbers)}/> Mostrar atributos</label>
   <button onClick={()=>configure(false)}>Fechar</button>
  </div>}
 </section>
}
