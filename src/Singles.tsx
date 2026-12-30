import {cardArt} from './catalog'
import {useRef,useState} from 'react'
import {fold,type Card} from './catalog'
import './singles.css'

const featured=['Chanceler Liena Soth','Eutherpe','Lady Ellaria Rakaro','Elemental de Água','Ikaris Dawnstar',"Zyvia Ley'Fey"]
const rank=(c:Card)=>{const n=featured.indexOf(c.name);return n<0?featured.length:n}
const rarity=['Bronze','Cobre','Prata','Ouro','Platina']
const perPage=6
const faction=(c:Card)=>c.faction||'Sem facção'
const alphabetical=(a:string,b:string)=>a.localeCompare(b,'pt-BR')

export function Singles({cards}:{cards?:Card[]}){
 const [query,search]=useState('')
 const [group,setGroup]=useState('')
 const [tier,setTier]=useState('')
 const [kind,setKind]=useState('')
 const [order,sort]=useState('')
 const [page,go]=useState(1)
 const [selected,select]=useState<Card>()
 const modal=useRef<HTMLDialogElement>(null)
 if(!cards)return <div className="singles">Carregando cartas…</div>
 if(!cards.length)return <div className="singles">Catálogo indisponível.</div>
 const names=(values:string[])=>Array.from(new Set(values)).sort(alphabetical)
 const term=fold(query.trim())
 const result=cards.filter(c=>fold(c.name).includes(term)&&(!group||faction(c)===group)&&(!tier||tier===c.rarity)&&(!kind||kind===c.type))
 result.sort((a,b)=>{
  if(!order)return rank(a)-rank(b)
  const delta=order==='Raridade'?rarity.indexOf(b.rarity)-rarity.indexOf(a.rarity):order==='Custo'?Number(a.cost)-Number(b.cost):0
  return delta||alphabetical(a.name,b.name)
 })
 const pages=Math.ceil(result.length/perPage)
 const start=(page-1)*perPage
 function filter(label:string,values:string[],value:string,set:(s:string)=>void){
  return <select aria-label={label} value={value} onChange={e=>{set(e.target.value);go(1)}}>
   <option value="">{label}</option>
   {values.map(v=><option key={v}>{v}</option>)}
  </select>
 }
 return <section className="singles" aria-label="Cartas Avulsas">
  <h2>Cartas Avulsas</h2>
  <div className="singleFilters">
   <input type="search" placeholder="Buscar por nome" aria-label="Buscar por nome" value={query} onChange={e=>{search(e.target.value);go(1)}}/>
   {filter('Todas as facções',names(cards.map(faction)),group,setGroup)}
   {filter('Todas as raridades',rarity,tier,setTier)}
   {filter('Todos os tipos',names(cards.map(c=>c.type)),kind,setKind)}
   {filter('Ordenar por destaque',['Nome','Raridade','Custo'],order,sort)}
  </div>
  <div className="singleGrid">
   {result.slice(start,start+perPage).map(c=><button key={c.id} aria-haspopup="dialog" aria-label={'Ver carta '+c.name}
    onClick={()=>{select(c);modal.current?.showModal()}}>
    <img src={cardArt(c)} alt=""/>
    <strong title={c.name}>{c.name}</strong><span>{faction(c)} · {c.rarity}</span><b>Ver carta</b>
   </button>)}
   {!result.length&&<p>Nenhuma carta encontrada.</p>}
  </div>
  <div className="singlePages">
   <span aria-live="polite">{result.length?start+1:0}–{Math.min(start+perPage,result.length)} de {result.length} cartas</span>
   <button aria-label="Anterior" disabled={page<=1} onClick={()=>go(page-1)}>‹</button>
   {Array.from({length:pages},(_,i)=>i+1).map(n=>Math.abs(n-page)<=2||n===1||n===pages?
    <button key={n} aria-current={page===n?'page':undefined} onClick={()=>go(n)}>{n}</button>:Math.abs(n-page)===3?<i key={n}>…</i>:null)}
   <button aria-label="Próxima" disabled={page>=pages} onClick={()=>go(page+1)}>›</button>
   <button className="clearSingles" onClick={()=>{search('');setGroup('');setTier('');setKind('');sort('');go(1)}}>Limpar filtros</button>
  </div>
  <dialog ref={modal} className="singleZoom" aria-label={selected?.name} onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
   {selected&&<img key={selected.id} src={cardArt(selected)} alt={selected.name}/>}
   <button aria-label="Fechar carta" onClick={()=>modal.current?.close()}>×</button>
  </dialog>
 </section>
}
