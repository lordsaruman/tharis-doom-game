import {type PointerEvent,useEffect,useRef,useState} from 'react'
import type {Account} from './identity'
import {check,type Deck} from './decks'
import {catalog,fold,type Card} from './catalog'
import './library.css'

const views=['Acervo Geral','Minha Coleção','Adquirir Cartas','Meus Baralhos','Favoritas']
const fields={faction:'Facção',type:'Tipo',rarity:'Raridade'}
const keys=Object.keys(fields) as (keyof typeof fields)[]
const initial={faction:'',type:'',rarity:'',min:'',max:'',query:''}
function art(c:Card,lazy=false){return <img loading={lazy?'lazy':'eager'} src={'/catalog/'+c.asset+'.png'} alt={c.name}/>}
// Coordinates are measured on the homologated 1672 × 941 matrix.
// Only decorative regions are sampled. All control labels remain DOM text.
function detail(x:number,y:number,w:number,h:number){
 return <span aria-hidden="true" className="engraving" style={{
  backgroundSize:167200/w+'% '+94100/h+'%',
  backgroundPosition:100*x/(1672-w)+'% '+100*y/(941-h)+'%'
 }}/>
}
function trim(right=false){
 return <div aria-hidden="true" className="trim">{right?<>{detail(1151,209,498,38)}{detail(1151,247,26,552)}{detail(1624,247,25,552)}{detail(1151,803,498,34)}</>:<>{detail(89,185,249,50)}{detail(89,235,18,589)}{detail(317,235,21,589)}{detail(89,836,249,32)}</>}</div>
}
function plate(lit:boolean){
 const x=lit?360:581
 return <span className="plate" aria-hidden="true">{detail(x,207,22,60)}{detail(x+23,207,5,60)}{detail(lit?549:795,207,22,60)}</span>
}
const icons=[()=>detail(119,251,33,31),()=>detail(119,296,33,31),()=>detail(118,338,35,34),()=>detail(118,380,35,34),()=>detail(118,424,35,34)]

export function Library({account}:{account:Account|null}){
 const [all,set]=useState<Card[]>([]),[status,message]=useState('Carregando acervo…')
 const [view,change]=useState(0),[id,pick]=useState('')
 const [preview,showPreview]=useState('')
 const [filter,apply]=useState(initial),[sort,order]=useState('Custo crescente')
 const [refresh,again]=useState(0),[list,toggle]=useState(false)
 const profile=account?.profile,owned=profile?.inventory
 const [index,choose]=useState(0),[drafts,revise]=useState<Deck[]>(profile?.deckList??[])
 const deck=drafts[index]
 const storage=account?'tharis:favorites:'+account.id:''
 const [stars,save]=useState<string[]>(()=>{
  try{const s=JSON.parse(localStorage.getItem(storage)??'[]');return Array.isArray(s)?s:[]}catch{return []}
 })
 useEffect(()=>{
  let active=true
  catalog().then(r=>{if(active){set(r.cards);message(r.stale?'Acervo em cache · sem conexão':'')}})
   .catch(()=>{if(active)message('Acervo indisponível')})
  return ()=>{active=false}
 },[refresh])
 function favorite(key:string){
  const next=stars.includes(key)?stars.filter(x=>x!==key):[...stars,key]
  try{localStorage.setItem(storage,JSON.stringify(next));save(next)}catch{message('Não foi possível salvar neste dispositivo.')}
 }
 function navigate(i:number){change(i);showPreview('')}
 function update(k:string,v:string){apply({...filter,[k]:v})}
 const rows=all.filter(c=>(view!==1||!!owned?.[c.id])&&(view!==4||stars.includes(c.id))&&
  keys.every(k=>!filter[k]||filter[k]===c[k])&&(!filter.min||+c.cost>=+filter.min)&&(!filter.max||+c.cost<=+filter.max)&&
  fold(c.name+' '+c.effect).includes(fold(filter.query.trim())))
 .sort((a,b)=>(sort==='Nome'?0:(+a.cost- +b.cost)*(sort==='Custo crescente'?1:-1))||a.name.localeCompare(b.name,'pt-BR'))
 const selected=rows.find(c=>c.id===id)
 const card=selected??rows.find(c=>c.id===preview)??rows[0]
 const strip=useRef<HTMLDivElement>(null)
 const slider=useRef<HTMLInputElement>(null)
 useEffect(()=>{
  const el=strip.current
  if(!el)return
  el.scrollLeft=0
  const sync=()=>{
   const range=slider.current
   if(!range)return
   const limit=el.scrollWidth-el.clientWidth
   range.disabled=limit<=0
   range.value=String(limit?el.scrollLeft/limit*1000:0)
  }
  const observer=new ResizeObserver(sync)
  observer.observe(el)
  el.addEventListener('scroll',sync)
  sync()
  function wheel(e:WheelEvent){
   if(!el||e.ctrlKey||e.shiftKey||e.deltaX||!e.deltaY)return
   const max=el.scrollWidth-el.clientWidth
   if(e.deltaY>0?el.scrollLeft>=max-1:el.scrollLeft<=0)return
   e.preventDefault()
   el.scrollLeft+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?el.clientWidth:1)
  }
  el.addEventListener('wheel',wheel,{passive:false})
  return ()=>{
   observer.disconnect()
   el.removeEventListener('wheel',wheel)
   el.removeEventListener('scroll',sync)
  }
 },[view,filter,sort,list,all,rows.length])
 const quantity=(c:Card)=>owned?owned[c.id]??0:'—'
 const reason=card?check(deck,card,all,owned):''
 function include(){
  if(!card||reason||!deck.entries||status)return
  const entries={...deck.entries,[card.id]:(deck.entries[card.id]??0)+1}
  revise(drafts.map((d,i)=>i===index?{...deck,entries}:d))
 }
 const [filters,setFilters]=useState(()=>innerWidth>720)
 useEffect(()=>{
  const compact=matchMedia('(max-width:720px)')
  const adjust=()=>setFilters(!compact.matches)
  compact.addEventListener('change',adjust)
  return ()=>compact.removeEventListener('change',adjust)
 },[])
 return <div className="royal">
  <div className="crown">
   <h1><span className="read-label">Biblioteca Real</span></h1>
   <div className="crest" role="img" aria-label="Tharis Doom TCG"/>
   <div className="wallet">
    <span title="Ouro">{detail(1116,54,31,32)}{profile?.gold??'—'}</span>
    <span title="Cristais">{detail(1247,54,31,32)}—</span>
    <span title="Recurso indisponível">{detail(1367,54,31,32)}—</span>
    <form method="dialog"><button>Voltar ao menu</button></form>
   </div>
  </div>
  <div className="shelves">
   <div className="rail metal">
    {trim()}
    <div className="routes">{views.map((v,i)=><button key={v} aria-pressed={view===i} onClick={()=>navigate(i)}>{icons[i]()}<span>{v}</span></button>)}</div>
    <details open={filters} onToggle={e=>setFilters(e.currentTarget.open)}><summary><span className="filter-frame">{detail(95,480,25,46)}{detail(232,480,43,46)}{detail(197,480,30,46)}{detail(232,480,43,46)}{detail(302,480,27,46)}</span>Filtros</summary>
    {keys.map(k=><label key={k}>{fields[k]}<select value={filter[k]} onChange={e=>update(k,e.target.value)}>
     <option value="">{k==='type'?'Todos':'Todas'}</option>{[...new Set(all.map(c=>c[k]).filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}
    </select></label>)}
    <label>Custo</label><div className="costs">{(['min','max'] as const).map(k=><input key={k} aria-label={k==='min'?'Custo mínimo':'Custo máximo'} type="number" min="0" placeholder={k==='min'?'0':'Máx.'} value={filter[k]} onChange={e=>update(k,e.target.value)}/>)}</div>
    </details>
    <div className="lookup"><input type="search" aria-label="Buscar carta" placeholder="Buscar carta…" value={filter.query} onChange={e=>update('query',e.target.value)}/>{detail(277,749,24,24)}</div>
    <button className="reset" onClick={()=>{apply(initial)}}>{plate(true)}Limpar Filtros</button>
   </div>
   <div className="stacks">
    <div className="tabs">{['Acervo','Coleção Pessoal','Aquisição Individual'].map((t,i)=><button key={t} aria-pressed={view===i} onClick={()=>navigate(i)}>{plate(view===i)}{i===0?detail(405,220,39,32):i===1?detail(608,220,36,32):detail(863,220,35,32)}{t}</button>)}</div>
    <div className="search">
     <span>Exibindo:　<b>{view===0?(Object.values(filter).some(Boolean)?'Resultados':'Todas as cartas'):views[view]} ({rows.length})</b></span>
     <label>Ordenar por: <select aria-label="Ordenar" value={sort} onChange={e=>{order(e.target.value)}}>{['Custo crescente','Custo decrescente','Nome'].map(s=><option key={s}>{s}</option>)}</select></label>
     <button aria-label="Grade" aria-pressed={!list} onClick={()=>toggle(false)}>{detail(1033,278,43,31)}</button>
     <button aria-label="Lista" aria-pressed={list} onClick={()=>toggle(true)}>{detail(1079,278,44,31)}</button></div>
    {status&&<div role="status">{status} <button onClick={()=>again(refresh+1)}>Atualizar</button></div>}
    {view===3?<div className="deck-view"><h2>Meus Baralhos</h2>{drafts.map((d,i)=><div key={i}><button onClick={()=>{choose(i);navigate(0)}}>{d.name}</button>{Object.entries(d.entries??{}).map(([k,n])=><p key={k}>{all.find(c=>c.id===k)?.name??'Carta indisponível'} × {n}</p>)}</div>)}{!drafts.length&&'Nenhum baralho disponível.'}</div>:
     view===1&&!owned?<p>Coleção indisponível para esta sessão.</p>:<>
     {!rows.length&&!status&&<p>Nenhuma carta encontrada.</p>}
     <div ref={strip} className={list?'books listing':'books'} role="region" aria-label="Cartas · rolagem horizontal" tabIndex={0}
      onKeyDown={e=>{
       const el=e.currentTarget
       if(e.key==='Home'||e.key==='End'){
        e.preventDefault()
        const edge=e.key==='Home'?el.firstElementChild:el.lastElementChild
        if(edge instanceof HTMLElement)edge.focus()
       }else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault()
        const from=e.target as HTMLElement
        const step=list?6:2
        const index=Array.from(el.children).indexOf(from)
        const offset=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:e.key==='ArrowUp'?-1:1
        if(index>=0&&((e.key==='ArrowUp'&&index%step===0)||(e.key==='ArrowDown'&&index%step===step-1)))return
        const target=el.children[index<0?0:index+offset]
        if(target instanceof HTMLElement)target.focus()
       }
      }}>{rows.map(c=><button key={c.id} aria-pressed={selected===c} data-preview={card===c}
       onPointerEnter={e=>{if(!selected&&e.pointerType==='mouse')showPreview(c.id)}}
       onFocus={()=>{if(!selected)showPreview(c.id)}}
       onClick={()=>{pick(c.id);showPreview('');if(innerWidth<=1000)document.querySelector('.inspect')?.scrollIntoView()}}>
      {art(c,true)}{list&&<span>{c.name}</span>}{(owned||stars.includes(c.id))&&<strong className={owned?.[c.id]?'held':''}>{stars.includes(c.id)?'★ ':''}{owned&&'× '+quantity(c)}</strong>}</button>)}</div>
     <input ref={slider} type="range" aria-label="Rolar acervo" className="scroll-gold" min="0" max="1000" defaultValue="0"
      onInput={e=>{const el=strip.current;if(el)el.scrollLeft=(el.scrollWidth-el.clientWidth)*e.currentTarget.valueAsNumber/1000}}/>
    </>}
   </div>
   <div className="inspect metal">{trim(true)}{card&&view!==3?<div className="sheet" key={card.id}>
    <div className="folio"><CardPreview card={card}/><div className="facts"><div className="copy"><h2>{card.name}</h2>
     {keys.map(k=><p key={k}>{fields[k]}: <b>{card[k]||'—'}</b></p>)}<p>Custo: <b>{card.cost}</b></p>
     <hr/><p className={owned?.[card.id]?'owned':''}>Possuídas <b>×{quantity(card)}</b></p><p>No acervo: <b>{all.length}</b></p>
     <hr/><div className="rules">{card.effect}</div><i>{card.flavor}</i></div>
     <div className="offer"><button disabled>{plate(true)}Adquirir · sem oferta</button></div>
    <div className="actions"><button disabled={!!reason||!!status} onClick={include}>{plate(true)}{detail(405,220,39,32)}Incluir em rascunho</button>
    <button disabled={!account} aria-pressed={stars.includes(card.id)} onClick={()=>favorite(card.id)}>{plate(false)}★ {stars.includes(card.id)?'Remover favorita':'Favoritar'}</button></div>
    {deck&&<p>Rascunho · {deck.name} · × {deck.entries?.[card.id]??0} {reason}</p>}
    <p className="notice">{account?'Rascunhos locais são descartados ao sair da Biblioteca. Compras indisponíveis.':'Entre com sua conta para consultar dados pessoais.'}</p>
    </div></div>
   </div>:<p>Selecione uma carta no acervo.</p>}</div>
  </div>
 </div>
}

// Measure the stationary button, so rotation never feeds back into pointer coordinates.
function tilt(e:PointerEvent<HTMLButtonElement>){
 if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const el=e.currentTarget
 const rect=el.getBoundingClientRect()
 const x=(e.clientX-rect.left)/rect.width-.5
 const y=(e.clientY-rect.top)/rect.height-.5
 el.style.setProperty('--pitch',(-y*14)+'deg')
 el.style.setProperty('--yaw',(x*20)+'deg')
}
function level(el:HTMLButtonElement){
 el.style.removeProperty('--pitch')
 el.style.removeProperty('--yaw')
}
function CardPreview({card}:{card:Card}){
 const viewer=useRef<HTMLDialogElement>(null)
 const full=useRef<HTMLButtonElement>(null)
 const reset=(e:PointerEvent<HTMLButtonElement>)=>level(e.currentTarget)
 const motion={onPointerMove:tilt,onPointerLeave:reset,onPointerCancel:reset}
 return <>
  <button className="tilt-card inspect-card" aria-label={'Ampliar '+card.name} aria-haspopup="dialog"
   {...motion} onClick={e=>{level(e.currentTarget);viewer.current?.showModal()}}>{art(card)}</button>
  <dialog ref={viewer} className="card-viewer" aria-label={card.name+' em tela cheia'}
   onClose={e=>{e.stopPropagation();if(full.current)level(full.current)}}
   onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
   <button className="exit-viewer" onClick={()=>viewer.current?.close()}>Fechar ×</button>
   <button ref={full} className="tilt-card full-card" aria-label="Voltar à Biblioteca" {...motion}
    onClick={()=>viewer.current?.close()}>{art(card)}</button>
  </dialog>
 </>
}
