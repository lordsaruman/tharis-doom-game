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
 return <div className="royal">
  <div className="crown"><h1>Biblioteca Real</h1><img src="/menu/06-simbolo-oficial.png" alt="Tharis Doom"/>
   <span>◉ Ouro　{profile?.gold??'—'}</span><form method="dialog"><button>Voltar ao menu</button></form></div>
  <div className="shelves">
   <div className="rail metal">
    {views.map((v,i)=><button key={v} aria-pressed={view===i} onClick={()=>navigate(i)}>{['▤','✥','⚖','▥','★'][i]}　{v}</button>)}
    <details open={!matchMedia('(max-width: 800px)').matches}><summary>Filtros</summary>
    {keys.map(k=><label key={k}>{fields[k]}<select value={filter[k]} onChange={e=>update(k,e.target.value)}>
     <option value="">Todos</option>{[...new Set(all.map(c=>c[k]).filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}
    </select></label>)}
    <div className="costs">{(['min','max'] as const).map(k=><label key={k}>Custo {k==='min'?'mín.':'máx.'}<input type="number" min="0" value={filter[k]} onChange={e=>update(k,e.target.value)}/></label>)}</div>
    <button onClick={()=>{apply(initial);go(0)}}>Limpar filtros</button></details>
   </div>
   <div className="stacks">
    <div className="tabs">{['Acervo','Coleção Pessoal','Aquisição Individual'].map((t,i)=><button key={t} aria-pressed={view===i} onClick={()=>navigate(i)}>{t}</button>)}</div>
    <div className="search"><input type="search" aria-label="Buscar carta" placeholder="Buscar carta…" value={filter.query} onChange={e=>update('query',e.target.value)}/>
     <span>{rows.length} cartas</span><select aria-label="Ordenar" value={sort} onChange={e=>{order(e.target.value);go(0)}}>{['Custo crescente','Custo decrescente','Nome'].map(s=><option key={s}>{s}</option>)}</select>
     <button aria-label="Alternar lista" onClick={()=>toggle(!list)}>{list?'▦':'☷'}</button></div>
    {status&&<div role="status">{status} <button onClick={()=>again(refresh+1)}>Atualizar</button></div>}
    {view===3?<div className="metal"><h2>Meus Baralhos</h2>{drafts.map((d,i)=><div key={i}><button onClick={()=>{choose(i);navigate(0)}}>{d.name}</button>{Object.entries(d.entries??{}).map(([k,n])=><p key={k}>{all.find(c=>c.id===k)?.name??'Carta indisponível'} × {n}</p>)}</div>)}{!drafts.length&&'Nenhum baralho disponível.'}</div>:
     view===1&&!owned?<p>Coleção indisponível para esta sessão.</p>:<>
     {!rows.length&&!status&&<p>Nenhuma carta encontrada.</p>}
     <div className={list?'books listing':'books'}>{visible.map(c=><button key={c.id} aria-pressed={card===c} onClick={()=>{pick(c.id);if(innerWidth<=800)document.querySelector('.inspect')?.scrollIntoView()}}>
      {art(c)}{list&&c.name}<strong>{stars.includes(c.id)?'★ ':''}× {quantity(c)}</strong></button>)}</div>
     <div className="pages"><button disabled={!current} onClick={()=>go(0)}>«</button><button disabled={!current} onClick={()=>go(current-1)}>Anterior</button>
      {current+1} / {last+1}<button disabled={current===last} onClick={()=>go(current+1)}>Próxima</button><button disabled={current===last} onClick={()=>go(last)}>»</button></div></>}
   </div>
   <div className="inspect metal">{card&&view!==3?<>
    <div className="folio">{art(card)}<div><h2>{card.name}</h2>
    {keys.map(k=><p key={k}>{fields[k]} · {card[k]||'—'}</p>)}<p>Custo · {card.cost}</p><p>Na coleção · {quantity(card)}</p>
    <button disabled={!account} aria-pressed={stars.includes(card.id)} onClick={()=>favorite(card.id)}>★ {stars.includes(card.id)?'Remover favorita':'Favoritar'}</button></div></div>
    <p>{card.effect}</p><i>{card.flavor}</i>
    <hr/><button disabled>Adquirir · sem oferta</button> {deck&&<p>Rascunho · {deck.name} · × {deck.entries?.[card.id]??0}</p>}
    <button disabled={!!reason||!!status} onClick={include}>Incluir em rascunho</button>
    {deck&&<p>{reason}</p>}
    <p>{account?'Rascunhos locais são descartados ao sair da Biblioteca. Compras indisponíveis.':'Entre com sua conta para consultar dados pessoais.'}</p>
   </>:<p>Selecione uma carta no acervo.</p>}</div>
  </div>
 </div>
}
