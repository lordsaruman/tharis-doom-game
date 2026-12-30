import {cardArt} from './catalog'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {catalog,type Card} from './catalog'
import './shop.css'
import {Collections} from './Collections'
import {Singles} from './Singles'

const packs=[
 ["Baldur's Gate",'baldurs',310],['Baator','baator',528],['Thay','thay',746],
 ['Caras Galadhon','caras-galadhon',964],['Monte Celéstia','monte-celestia',1182],
 ['Yalugoth','yalugoth',1400],['Kalassiria','kalassiria',310],['Moiras','moiras',746]
] as const
type Props={owned?:Record<string,number>,resourceBar:React.ReactNode,profileButton:React.ReactNode,player:string,gold:string|number,crystals:string|number,open:(page:string)=>void}
export function Shop({owned,resourceBar,profileButton,player,gold,crystals,open}:Props){
 const [tab,setTab]=useState(0)
 const collections=!!profileButton&&tab===2
 const singles=!!profileButton&&tab===1
 const [first,move]=useState(0)
 const [selected,select]=useState(0)
 const [cards,setCards]=useState<Card[]>()
 useEffect(()=>{
  let live=true
  let timer:number|undefined
  function refresh(){catalog().then(r=>{if(!live)return;setCards(r.cards);if(r.pending)timer=window.setTimeout(refresh,2500)}).catch(()=>{if(live)setCards([])})
  }
  refresh()
  return ()=>{live=false;clearTimeout(timer)}
 },[])
 const faction=packs[selected][0]
 const factionCards=cards?.filter(c=>c.faction===faction)
 const examples=factionCards?.slice(0,4)
 const preview=useRef<HTMLDialogElement>(null)
 function go(i:number){
  const next=(i+packs.length)%packs.length
  move(next)
  select(next)
 }
 return <div className="store">
  <span id="title" hidden>Loja</span>
  {profileButton??<button className="shopName" onClick={()=>open('Perfil')}>{player}</button>}
  {resourceBar??<button className="shopWallet" onClick={()=>open('Recursos')}>Ouro · {gold}　 Cristais · {crystals}</button>}
  <form method="dialog"><button className="shopExit" aria-label="Voltar ao menu">×</button></form>
  <div className="shopLinks">{['Início','Biblioteca','Baralhos','Forja','PvP','PvE','Loja','Eventos'].map((l,i)=>
   <button key={l} disabled={[3,6,7].includes(i)} aria-current={i===6?'page':undefined}
    onClick={e=>i?open(l):e.currentTarget.closest('dialog')?.close()}>{l}</button>)}</div>
  <div className="shopBanner"><strong>Loja</strong><span>{collections?'Explore cada coleção e descubra quais cartas faltam para completar seu conjunto.':singles?'Encontre uma carta pelo nome ou explore o catálogo por facção, raridade e tipo.':'Explore os pacotes das oito facções de Tharis Doom.'}</span></div>
  <div className={collections||singles?"shopTabs browsing":"shopTabs"}>{['Pacotes Temáticos','Cartas Avulsas','Coleções','Itens e Recursos','Personalização'].map((t,i)=>
   <button key={t} disabled={!profileButton||i>2} onClick={()=>setTab(i)} aria-current={i===(collections?2:singles?1:0)?'page':undefined}>{t}</button>)}</div>
  {profileButton&&<div className="shopBrand"><img src="/shop/official.png" alt="Tharis Doom"/></div>}
  {collections?<Collections cards={cards} owned={owned}/>:singles?<Singles cards={cards}/>:<>
  <h2 className="shopHeading">Pacotes Temáticos por Facção</h2>
  <div className="shelf" role="group" aria-label="Pacotes por facção">
   <button className="prevPack" aria-label="Anterior" onClick={()=>go(first-1)}/>
   {packs.map((_,offset)=>{
    const i=(first+offset)%packs.length
    const [name,icon,x]=packs[i]
    return <button className={profileButton?'fpack showcase':'fpack'} key={icon} aria-label={profileButton?'Ver cartas de '+name:undefined} aria-pressed={i===selected} aria-haspopup={profileButton?"dialog":undefined} onClick={()=>{select(i);preview.current?.showModal()}}
      style={{'--x':x} as CSSProperties}>
     {profileButton?<img className="tileArt" src={'/shop/vitrines/'+icon+'.png'} alt={name}/>:<>
      <img src={'/shop/'+icon+'.jpg'} alt=""/>
      <strong>{name}</strong><small>Pacote de Facção</small><span>Ver cartas</span>
     </>}
    </button>
   })}
   <button className="nextPack" aria-label="Próximo" onClick={()=>go(first+1)}/>
  </div>
  <div className="shopDots">{packs.map(([name],i)=><button key={name} aria-label={'Ir para '+name} aria-pressed={first===i} onClick={()=>go(i)}/>)}</div>
  {profileButton?<>


   <h2 className="offerHeading">Outros Pacotes e Ofertas</h2>
   <div className="shopOffers">
    {['Básico','Avançado','Épico','Lendário'].map((name,i)=>
     <div className="shopOffer" key={name}>
      <img src="/shop/ofertas-v1.png" alt={'Pacote '+name+' — Em breve'} style={{transform:'translateY(-'+i*25+'%)'}}/>
     </div>)}
   </div>
   <dialog ref={preview} className="shopCards" aria-labelledby="factionTitle">
    <div className="shopCardsHead">
     <h2 id="factionTitle">Cartas de {faction}</h2>
     <button aria-label="Fechar cartas" onClick={()=>preview.current?.close()}>×</button>
    </div>
    <div className="shopCardGrid">
     {factionCards?.length?factionCards.map(c=>
      <figure key={c.id}><img src={cardArt(c)} alt={c.name}/><figcaption>{c.name}</figcaption></figure>
     ):<p>{cards?'Sem cartas disponíveis':'Carregando cartas…'}</p>}
    </div>
   </dialog>
  </>:<>
  <h2 className="shopHeading samples" aria-live="polite">Cartas de {faction}</h2>
  <div className="sampleList">
   {examples?.length?examples.map(c=><button key={c.id} onClick={()=>open('Biblioteca')} title="Abrir Biblioteca">
    <img src={cardArt(c)} alt=""/><span>{c.name}<small>{c.type}</small></span>
   </button>):<span>{cards?'Sem cartas disponíveis':'Carregando cartas…'}</span>}
  </div>
  </>}
  </>}
 </div>
}
