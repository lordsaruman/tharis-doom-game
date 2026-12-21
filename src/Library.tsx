import {useEffect,useState} from 'react'
import type {Account} from './identity'
import {check,type Deck} from './decks'
import {catalog,fold,type Card} from './catalog'
import './library.css'

const views=['Acervo Geral','Minha Coleção','Adquirir Cartas','Meus Baralhos','Favoritas']
const fields={faction:'Facção',type:'Tipo',rarity:'Raridade'}
const keys=Object.keys(fields) as (keyof typeof fields)[]
const initial={faction:'',type:'',rarity:'',min:'',max:'',query:''}
function art(c:Card){return <img src={'/catalog/'+c.asset+'.png'} alt={c.name}/>}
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
 const [view,change]=useState(0),[page,go]=useState(0),[id,pick]=useState('')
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
 function navigate(i:number){change(i);go(0);pick('')}
 function update(k:string,v:string){apply({...filter,[k]:v});go(0)}
 const rows=all.filter(c=>(view!==1||!!owned?.[c.id])&&(view!==4||stars.includes(c.id))&&
  keys.every(k=>!filter[k]||filter[k]===c[k])&&(!filter.min||+c.cost>=+filter.min)&&(!filter.max||+c.cost<=+filter.max)&&
  fold(c.name+' '+c.effect).includes(fold(filter.query.trim())))
 .sort((a,b)=>(sort==='Nome'?0:(+a.cost- +b.cost)*(sort==='Custo crescente'?1:-1))||a.name.localeCompare(b.name,'pt-BR'))
 const last=Math.max(0,Math.ceil(rows.length/8)-1),current=Math.min(page,last)
 const visible=rows.slice(current*8,current*8+8),card=visible.find(c=>c.id===id)??visible[0]
 const quantity=(c:Card)=>owned?owned[c.id]??0:'—'
 const reason=card?check(deck,card,all,owned):''
 function include(){
  if(!card||reason||!deck.entries||status)return
  const entries={...deck.entries,[card.id]:(deck.entries[card.id]??0)+1}
  revise(drafts.map((d,i)=>i===index?{...deck,entries}:d))
 }
 const start=Math.max(0,Math.min(current-2,last-4))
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
    <button className="reset" onClick={()=>{apply(initial);go(0)}}>{plate(true)}Limpar Filtros</button>
   </div>
   <div className="stacks">
    <div className="tabs">{['Acervo','Coleção Pessoal','Aquisição Individual'].map((t,i)=><button key={t} aria-pressed={view===i} onClick={()=>navigate(i)}>{plate(view===i)}{i===0?detail(405,220,39,32):i===1?detail(608,220,36,32):detail(863,220,35,32)}{t}</button>)}</div>
    <div className="search">
     <span>Exibindo:　<b>{view===0?(Object.values(filter).some(Boolean)?'Resultados':'Todas as cartas'):views[view]} ({rows.length})</b></span>
     <label>Ordenar por: <select aria-label="Ordenar" value={sort} onChange={e=>{order(e.target.value);go(0)}}>{['Custo crescente','Custo decrescente','Nome'].map(s=><option key={s}>{s}</option>)}</select></label>
     <button aria-label="Grade" aria-pressed={!list} onClick={()=>toggle(false)}>{detail(1033,278,43,31)}</button>
     <button aria-label="Lista" aria-pressed={list} onClick={()=>toggle(true)}>{detail(1079,278,44,31)}</button></div>
    {status&&<div role="status">{status} <button onClick={()=>again(refresh+1)}>Atualizar</button></div>}
    {view===3?<div className="deck-view"><h2>Meus Baralhos</h2>{drafts.map((d,i)=><div key={i}><button onClick={()=>{choose(i);navigate(0)}}>{d.name}</button>{Object.entries(d.entries??{}).map(([k,n])=><p key={k}>{all.find(c=>c.id===k)?.name??'Carta indisponível'} × {n}</p>)}</div>)}{!drafts.length&&'Nenhum baralho disponível.'}</div>:
     view===1&&!owned?<p>Coleção indisponível para esta sessão.</p>:<>
     {!rows.length&&!status&&<p>Nenhuma carta encontrada.</p>}
     <div className={list?'books listing':'books'}>{visible.map(c=><button key={c.id} aria-pressed={card===c} onClick={()=>{pick(c.id);if(innerWidth<=1000)document.querySelector('.inspect')?.scrollIntoView()}}>
      {art(c)}{list&&c.name}<strong className={owned?.[c.id]?'held':''}>{stars.includes(c.id)?'★ ':''}× {quantity(c)}</strong></button>)}</div>
     <div className="pages">
      <button disabled={!current} aria-label="Primeira" onClick={()=>go(0)}>{detail(540,820,30,39)}</button>
      <button disabled={!current} onClick={()=>go(current-1)}>{detail(570,820,30,39)}<span className="arrow-label">Anterior</span></button>
      {Array.from({length:Math.min(5,last+1)},(_,i)=>start+i).map(i=><button key={i} aria-current={current===i?'page':undefined} onClick={()=>go(i)}>{i+1}</button>)}
      {start+4<last&&<>…<button onClick={()=>go(last)}>{last+1}</button></>}
      <span className="read-label">{current+1} / {last+1}</span>
      <button disabled={current===last} onClick={()=>go(current+1)}>{detail(911,819,30,40)}<span className="arrow-label">Próxima</span></button>
      <button disabled={current===last} aria-label="Última" onClick={()=>go(last)}>{detail(941,819,30,40)}</button>
     </div></>}
   </div>
   <div className="inspect metal">{trim(true)}{card&&view!==3?<div className="sheet" key={card.id}>
    <div className="folio">{art(card)}<div className="facts"><h2>{card.name}</h2>
     {keys.map(k=><p key={k}>{fields[k]}: <b>{card[k]||'—'}</b></p>)}<p>Custo: <b>{card.cost}</b></p>
     <hr/><p className={owned?.[card.id]?'owned':''}>Quantidade possuída <b>×{quantity(card)}</b></p><p>No acervo: <b>{all.length}</b></p>
     <p>Na coleção: <b>{quantity(card)}</b></p><hr/><i>{card.flavor}</i>
    </div></div>
    <div className="rules">{card.effect}</div>
    <div className="offer"><span>Adquirir esta carta</span><button disabled>{plate(true)}{detail(1116,54,31,32)}Adquirir · sem oferta</button></div>
    <div className="actions"><button disabled={!!reason||!!status} onClick={include}>{plate(true)}{detail(405,220,39,32)}Incluir em rascunho</button>
    <button disabled={!account} aria-pressed={stars.includes(card.id)} onClick={()=>favorite(card.id)}>{plate(false)}★ {stars.includes(card.id)?'Remover favorita':'Favoritar'}</button></div>
    {deck&&<p>Rascunho · {deck.name} · × {deck.entries?.[card.id]??0} {reason}</p>}
    <p className="notice">{account?'Rascunhos locais são descartados ao sair da Biblioteca. Compras indisponíveis.':'Entre com sua conta para consultar dados pessoais.'}</p>
   </div>:<p>Selecione uma carta no acervo.</p>}</div>
  </div>
 </div>
}
