import {cardArt} from './catalog'
import {useRef,useLayoutEffect,useState,type ReactNode} from 'react'
import {fold,type Card} from './catalog'
import {lockReason} from './forgeRules'
import './deck.css'

type Props={
 hud:ReactNode,cards:Card[],chosen:Card[],entries:Record<string,number>,total:number,
 owned:(c:Card)=>number,change:(c:Card,n:number)=>void,fill:(cards:Card[])=>void,clear:()=>void,
 name:string,rename:(s:string)=>void,text:string,search:(s:string)=>void,
 notice:string,slot?:number,saving:boolean,invalid:boolean,persist?:()=>void,fresh:()=>void,
 status:string,back:()=>void,save:()=>void
 saved?:import('./decks').Deck[],open:(i:number)=>void
}
const fields={type:'Tipo',faction:'Facção',alignment:'Alinhamento',cost:'Custo',rarity:'Raridade'}
type Field=keyof typeof fields
const keys=Object.keys(fields) as Field[]
const label=(c:Card,k:Field)=>k==='type'&&c.type==='Magias'?'Magia':c[k]?.trim()||(k==='alignment'?'Neutro':k==='faction'?'Sem facção':'Sem dados')
const palette=['#36bc76','#409af4','#ecae35','#db6941','#ab73e5']
type Counts=Record<string,number>
function tally(cards:Card[],entries:Counts,key:(c:Card)=>string,initial:string[]=[]){
 const result:Counts=Object.fromEntries(initial.map(k=>[k,0]))
 for(const c of cards){
  const k=key(c)
  if(k)result[k]=(result[k]??0)+entries[c.id]
 }
 return result
}
function Chart({title,values,colors=palette,ring=false}:{title:string,values:Counts,colors?:string[],ring?:boolean}){
 const sum=Object.values(values).reduce((a,b)=>a+b,0)
 let pos=0
 const rows=Object.entries(values).map(([name,n],i)=>{
  const start=pos
  pos+=100*n/(sum||1)
  return {name,n,color:colors[i%colors.length],stop:colors[i%colors.length]+' '+start+'% '+pos+'%'}
 })
 const stops=rows.map(r=>r.stop).join(',')
 return <section><h3>{title}</h3>
 {ring?<div className="dbRing" style={{background:sum?'conic-gradient('+stops+')':'#473724'}}><b>{sum}</b></div>:
 <div className="dbBar" style={{background:sum?'linear-gradient(to right,'+stops+')':'#201b18'}}/>}
 {!rows.length&&'—'}
 {rows.map(r=><div className="dbKey" key={r.name}><i style={{color:r.color}}>◆</i>{r.name}<b>{r.n}</b></div>)}
 </section>
}
function Stats({chosen,entries,total,analysis,wide}:Pick<Props,'chosen'|'entries'|'total'>&{analysis:boolean,wide:boolean}){
 const costs=Array(8).fill(0)
 for(const c of chosen)costs[Math.min(7,Number(c.cost))]+=entries[c.id]
 function average(field:'cost'|'power'|'defense'){
  const usable=chosen.filter(c=>c[field]?.trim()&&Number.isFinite(+c[field]))
  const count=usable.reduce((n,c)=>n+entries[c.id],0)
  return count?(usable.reduce((n,c)=>n+entries[c.id]*Number(c[field]),0)/count).toLocaleString('pt-BR',{maximumFractionDigits:2}):'—'
 }
 const skills=tally(chosen,entries,c=>c.effect?.match(/♦\s*([^♦\n]+)♦/)?.[1].trim()||'')
 return <div className={'dbStats '+(analysis?'dbCharts':'')}>
 <section><h3>Curva de custo</h3><div className="dbCurve">{costs.map((n,i)=><div key={i}><b>{n}</b>
 <span><i style={{height:100*n/Math.max(1,...costs)+'%'}}/></span>{i===7?'7+':i}</div>)}</div>
 <div className="dbKey">Custo médio <b>{average('cost')}</b></div></section>
 <Chart title="Tipos" ring={analysis} values={tally(chosen,entries,c=>label(c,'type'),['Criatura','Magia','Item','Construção'])}/>
 {analysis&&<Chart title="Facções" values={tally(chosen,entries,c=>label(c,'faction'))}/>}
 <Chart title="Alinhamento" colors={['#eab642','#cccbd3','#a161e6']} values={tally(chosen,entries,c=>label(c,'alignment'),['Luz','Neutro','Sombra'])}/>
 {analysis&&<><Chart title="Raridades" values={tally(chosen,entries,c=>label(c,'rarity'))}/>
 <section><h3>Atributos médios</h3><div className="dbKey">⚔ Ataque <b>{average('power')}</b></div><div className="dbKey">⛨ Defesa <b>{average('defense')}</b></div></section></>}
 {wide&&<><section className="dbSkills"><h3>Habilidades e sinergias</h3>
 {Object.entries(skills).sort((a,b)=>b[1]-a[1]).map(([k,v])=><span key={k}>✦ {k} ×{v}</span>)}
 {!Object.keys(skills).length&&'Sem habilidades identificadas'}</section>
 <section><h3>Cópias</h3><p>{chosen.length} cartas distintas</p>{total-chosen.length} cópias extras</section></>}
 </div>
}
export function DeckEditor(p:Props){
 const [tab,set]=useState<'list'|'analysis'|'wide'>('list')
 const [details,toggle]=useState(true)
 const [filters,filter]=useState<Partial<Record<Field,string>>>({})
 const grid=useRef<HTMLDivElement>(null)
 const position=useRef(0)
 const [only,restrict]=useState(false)
 const wide=tab==='wide',list=tab==='list'
 const visible=p.cards.filter(c=>(!only||p.entries[c.id])&&keys.every(k=>!filters[k]||label(c,k)===filters[k])&&fold([c.name,c.faction,c.alignment].join(' ')).includes(fold(p.text.trim())))
 useLayoutEffect(()=>{
  const el=grid.current
  if(!el||wide)return
  el.scrollLeft=position.current
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let target=el.scrollLeft,frame=0
  function tick(){
   if(!el)return
   target=Math.min(target,el.scrollWidth-el.clientWidth)
   const delta=target-el.scrollLeft
   if(Math.abs(delta)<3){el.scrollLeft=target;frame=0;return}
   el.scrollLeft+=delta*.24
   frame=requestAnimationFrame(tick)
  }
  function stop(){cancelAnimationFrame(frame);frame=0}
  function wheel(event:WheelEvent){
   if(!el||event.ctrlKey||event.shiftKey||Math.abs(event.deltaX)>=Math.abs(event.deltaY)){stop();return}
   const limit=el.scrollWidth-el.clientWidth
   if(!limit)return
   event.preventDefault()
   const scale=event.deltaMode===1?32:event.deltaMode===2?el.clientWidth:1
   target=Math.max(0,Math.min(limit,(frame?target:el.scrollLeft)+event.deltaY*scale))
   if(motion.matches){stop();el.scrollLeft=target}
   else if(!frame)frame=requestAnimationFrame(tick)
  }
  el.addEventListener('wheel',wheel,{passive:false})
  el.addEventListener('pointerdown',stop)
  el.addEventListener('keydown',stop)
  return ()=>{
   stop()
   el.removeEventListener('wheel',wheel)
   el.removeEventListener('pointerdown',stop)
   el.removeEventListener('keydown',stop)
  }
 },[wide,filters,only,p.text,visible.length])
 function reset(){filter({});p.search('');restrict(false);position.current=0}
 function reason(c:Card){return lockReason(p.chosen,c)||((p.entries[c.id]||0)>=p.owned(c)?'Sem cópias disponíveis':'')}
 return <div className="dbRoot" inert={p.saving}>{p.hud}<img className="dbLogo" src="/pvp/logo.png" alt="Tharis Doom"/>
 <h1 id="title">{wide?'Análise expandida':'Criação de baralho'}</h1>
 <div className="dbmain">
 <div className="dbFrame dbaside"><h2>Filtros</h2>
 <input aria-label="Pesquisar cartas" placeholder="Buscar carta" value={p.text} onChange={e=>{p.search(e.target.value);position.current=0}}/>
 {keys.map(k=><select key={k} aria-label={fields[k]} value={filters[k]||''} onChange={e=>{filter({...filters,[k]:e.target.value});position.current=0}}>
 <option value="">{fields[k]}</option>{Array.from(new Set(p.cards.map(c=>label(c,k)))).sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true})).map(v=><option key={v}>{v}</option>)}</select>)}
 <button aria-pressed={only} onClick={()=>{restrict(!only);position.current=0}}>{only?'Ver coleção':'No baralho'}</button>
 <button onClick={reset}>Limpar filtros</button>
 {p.persist&&<>
 <select aria-label="Baralhos da conta" value={p.slot??''} onChange={e=>{p.open(Number(e.target.value));reset()}}>
 <option disabled value="">Meus baralhos</option>
 {p.saved?.map((deck,i)=><option key={i} disabled={!deck.entries} value={i}>{deck.name}</option>)}</select>
 <button onClick={()=>{p.fresh();reset()}}>Novo baralho</button></>}
 <small role="status">{p.notice||(p.saving?'Salvando…':p.persist?p.slot===undefined?'Novo baralho · Conta':'Editando baralho salvo':'Somente nesta sessão')}</small></div>
 <div className="dbFrame dbCollection" hidden={wide}><h2>Minha coleção</h2>
 <div className="draftGrid" ref={grid} tabIndex={0} role="region" aria-label="Minha coleção" onScroll={e=>{if(!wide)position.current=e.currentTarget.scrollLeft}}>{!visible.length&&<p role="status">{p.status||'Nenhuma carta neste filtro.'}</p>}
 {visible.map(c=><article key={c.id} data-added={!!p.entries[c.id]}>
 <button className="draftArt" aria-label={'Adicionar '+c.name} disabled={!!reason(c)} title={reason(c)||c.name} onClick={()=>p.change(c,1)}>
 <img alt={c.name} src={cardArt(c)}/></button><b>×{p.owned(c)-(p.entries[c.id]||0)}</b></article>)}</div>
 </div>
 <div className={'dbFrame dbPanel '+(wide?'dbWide':'')}>
 <div className="dbTitle"><input aria-label="Nome do baralho" maxLength={60} value={p.name} onChange={e=>p.rename(e.target.value)}/><b>{p.total} cartas</b>
 {wide&&<button onClick={()=>set('analysis')}>← Voltar à edição</button>}</div>
 {!wide&&<div className="dbnav"><button aria-pressed={list} onClick={()=>set('list')}>Lista</button><button aria-pressed={!list} onClick={()=>set('analysis')}>Análise</button></div>}
 {list&&<label><input type="checkbox" checked={details} onChange={()=>toggle(!details)}/> Exibir detalhes</label>}
 <div className="dbBody">
 {list&&<div className="dbRows">{!p.total&&<p>Selecione cartas na coleção.</p>}
 {p.chosen.map(c=><div className="dbRow" key={c.id} title={c.name}>
 <b>{c.cost}</b><strong>{c.name}</strong><DeckArt card={c}/>
 <button aria-label={'Retirar '+c.name} onClick={()=>p.change(c,-1)}>−</button>{p.entries[c.id]}
 <button aria-label={'Incluir '+c.name} disabled={!!reason(c)} onClick={()=>p.change(c,1)}>+</button></div>)}</div>}
 {(!list||details)&&<Stats {...p} analysis={!list} wide={wide}/>}</div>
 {tab==='analysis'&&<button className="dbRed" onClick={()=>set('wide')}>↗ Expandir análise</button>}
 </div></div>
 <div className="dbfooter"><button onClick={p.back}>← Voltar</button><button disabled={!p.total} onClick={p.clear}>Limpar baralho</button>
 <button onClick={()=>p.fill(visible)} disabled={!visible.length}>Completar</button>
 {p.persist&&<button className="dbRed" disabled={p.invalid||!p.total||!p.name.trim()} onClick={p.persist}>{p.slot===undefined?'Salvar na conta':'Salvar alterações'}</button>}
 <button className="dbRed" disabled={p.invalid||!p.total||!p.name.trim()} onClick={p.save}>Usar baralho</button></div>
 </div>
}
function DeckArt({card}:{card:Card}){
 const src=cardArt(card)
 const {x,y,zoom}=card.deckFocus??{x:0,y:0,zoom:0}
 if(![x,y,zoom].every(Number.isFinite)||x<0||x>100||y<0||y>100||zoom<100||zoom>400)
  return <img alt="" src={src}/>
 return <span className="dbCrop"><img alt="" src={src} style={{
  width:zoom+'%',left:Math.max(100-zoom,Math.min(0,74-x*zoom/100))+'%',
  transform:'translateY(clamp(50cqh - 100%, -'+y+'%, -50cqh))'
 }}/></span>
}
