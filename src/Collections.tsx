import {useRef,useState} from 'react'
import type {Card} from './catalog'
import './collections.css'

type SetInfo={name:string,cards:Card[]}
const samples=[
 ['Os Purificadores','Porta-Estandarte dos Purificadores','Capelão dos Purificadores','Inquisidor dos Purificadores','Templário dos Purificadores','Escudeiro dos Purificadores'],
 ['Heróis da Alvorada','Eutherpe','Lady Ellaria Rakaro','Ikaris Dawnstar'],
 ['Ecos das Marés','Elemental de Água',"Zyvia Ley'Fey",'Chanceler Liena Soth']
]
function fromForge(cards:Card[]){
 const groups=new Map<string,SetInfo>()
 for(const c of cards){
  if(typeof c.collectionName!=='string')continue
  const name=c.collectionName.trim().normalize('NFC').replace(/\s+/g,' ')
  if(!name)continue
  const key=name.toLocaleLowerCase('pt-BR')
  if(!groups.has(key))groups.set(key,{name,cards:[]})
  groups.get(key)!.cards.push(c)
 }
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
}
export function Collections({cards,owned}:{cards?:Card[],owned?:Record<string,number>}){
 const [preview,setPreview]=useState(false)
 const [choice,choose]=useState('')
 const [filter,apply]=useState(0)
 const [zoom,select]=useState<Card>()
 const modal=useRef<HTMLDialogElement>(null)
 if(!cards?.length)return <div className="singles">{cards?'Catálogo indisponível.':'Carregando coleções…'}</div>
 const published=fromForge(cards)
 const sample=!published.length&&preview
 const groups=sample?samples.map(([name,...names])=>({name,cards:cards.filter(c=>names.includes(c.name))})).filter(g=>g.cards.length):published
 const group=groups.find(g=>g.name===choice)??groups[0]
 if(!group)return <div className="singles setEmpty">Nenhuma carta publicada tem coleção cadastrada na Forja.
  {['localhost','127.0.0.1'].includes(location.hostname)&&!preview&&<button onClick={()=>setPreview(true)}>Explorar prévia ilustrativa</button>}
 </div>
 const inventory=sample?Object.fromEntries(groups.flatMap(g=>g.cards.map((c,i)=>[c.id,[2,0,1,1,0][i]]))):owned
 const count=(g:SetInfo)=>g.cards.filter(c=>(inventory?.[c.id]??0)>0).length
 const active=inventory?filter:0
 const shown=group.cards.filter(c=>!active||active===(inventory?.[c.id]?1:2))
 return <div className="singles sets">
  <div className="setStrip">{groups.map(g=><button key={g.name} title={g.name} aria-pressed={group===g}
   style={{backgroundImage:'linear-gradient(90deg,#090603fa,#0d0906c9 48%,#11080220),url(/catalog/'+g.cards[0].asset+'.png)'}}
   onClick={()=>{choose(g.name);apply(0)}}><strong>{g.name}</strong><small>{inventory?count(g)+' / ':''}{g.cards.length} {g.cards.length===1?'carta':'cartas'}</small></button>)}</div>
  <div className="setTools"><strong>{group.name}</strong>{['Todas','Obtidas','Faltantes'].map((name,i)=><button key={name} disabled={!!i&&!inventory} aria-pressed={active===i} onClick={()=>apply(i)}>{name}</button>)}</div>
  <div className="singleGrid setCards" key={group.name+':'+active} tabIndex={0} aria-label="Cartas da coleção">
   {shown.map(c=><button key={c.id} onClick={()=>{select(c);modal.current?.showModal()}}>
    <img src={'/catalog/'+c.asset+'.png'} alt=""/><strong title={c.name}>{c.name}</strong>
    <b className={inventory?.[c.id]?'held':''}>{!inventory?'Ver carta':inventory[c.id]?'✓ '+inventory[c.id]+(inventory[c.id]===1?' cópia':' cópias'):'Faltante'}</b>
   </button>)}
   {!shown.length&&<p>{active===1?'Você ainda não possui cartas desta coleção.':'Coleção completa!'}</p>}
  </div>
  <div className="setProgress">{inventory?<><strong>✦ Progresso</strong>Tenha uma cópia de cada carta distinta.<progress aria-label="Cartas obtidas" value={count(group)} max={group.cards.length}/>{count(group)} / {group.cards.length}</>:'Entre na sua conta para conferir as cartas obtidas e faltantes.'}
   {sample&&<button onClick={()=>{setPreview(false);apply(0);choose('')}}>Prévia ilustrativa · Sair</button>}
  </div>
  <dialog ref={modal} className="singleZoom" aria-label={zoom?.name} onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
   {zoom&&<img src={'/catalog/'+zoom.asset+'.png'} alt={zoom.name}/>}<button aria-label="Fechar carta" onClick={()=>modal.current?.close()}>×</button>
  </dialog>
 </div>
}
