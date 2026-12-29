import {useEffect,useState} from 'react'
import {catalog,fold,type Card} from './catalog'
import {lockReason} from './forgeRules'
import type {Account} from './identity'
import './preparation.css'
import {DeckEditor} from './DeckEditor'

export type Draft={name:string,entries:Record<string,number>}

export function Preparation({hud,account,draft,save,back}:{hud:React.ReactNode,account:Account|null,draft?:Draft,save:(draft:Draft)=>void,back:()=>void}){
 const [desktop,setDesktop]=useState(()=>matchMedia('(min-width:841px) and (orientation:landscape)').matches)
 useEffect(()=>{
  const media=matchMedia('(min-width:841px) and (orientation:landscape)')
  const sync=()=>setDesktop(media.matches)
  media.addEventListener('change',sync)
  return ()=>media.removeEventListener('change',sync)
 },[])
 const [all,load]=useState<Card[]|null>(null)
 const [failed,fail]=useState(false)
 const [text,search]=useState('')
 const [name,rename]=useState(draft?.name??'Meu baralho')
 const [entries,edit]=useState(draft?.entries??{})
 const [only,filter]=useState(false)
 useEffect(()=>{
  let live=true
  catalog().then(({cards})=>{
   if(live)load(cards.filter(c=>c.type==='Criatura').sort((a,b)=>Number(a.cost)-Number(b.cost)))
  }).catch(()=>{if(live)fail(true)})
  return ()=>{live=false}
 },[])
 const owned=(c:Card)=>account?account.profile?.inventory?.[c.id]??0:1
 const cards=(all??[]).filter(c=>owned(c)>0)
 const chosen=cards.filter(c=>entries[c.id]>0)
 const total=chosen.reduce((n,c)=>n+entries[c.id],0)
 const visible=cards.filter(c=>(!only||entries[c.id])&&fold([c.name,c.faction,c.alignment].join(' ')).includes(fold(text.trim())))
 function change(c:Card,delta:number){
  const next={...entries},qty=(next[c.id]??0)+delta
  if(qty>owned(c)||qty<0||delta>0&&lockReason(chosen,c))return
  if(qty)next[c.id]=qty
  else delete next[c.id]
  edit(next)
 }
 function fill(){
  const next={...entries},included=[...chosen]
  for(const c of cards){
   if(next[c.id]||lockReason(included,c))continue
   next[c.id]=1
   included.push(c)
  }
  edit(next)
 }
 if(desktop)return <DeckEditor {...{hud,cards,chosen,entries,total,owned,change,fill,name,rename,back,text,search}}
  status={failed?'Catálogo indisponível.':!all?'Carregando criaturas…':!cards.length?'Nenhuma criatura disponível nesta coleção.':''}
  clear={()=>edit({})} save={()=>save({name:name.trim(),entries:Object.fromEntries(chosen.map(c=>[c.id,entries[c.id]]))})}/>
 return <section className="prepare">
  <span id="title" hidden>PvP</span>
  <div className="prepareHead">
   <button onClick={back}>Voltar</button>
   <h1>Preparar baralho</h1>
   <button disabled={!total||!name.trim()} onClick={()=>save({name:name.trim(),entries:Object.fromEntries(chosen.map(c=>[c.id,entries[c.id]]))})}>Usar baralho</button>
  </div>
  <p>{account?'Minha coleção':'Coleção de teste'} · Apenas criaturas · Válido nesta sessão</p>
  <div className="draftTools">
   <input aria-label="Nome do baralho" value={name} maxLength={32} onChange={e=>rename(e.target.value)}/>
   <input aria-label="Pesquisar criaturas" placeholder="Nome, facção ou alinhamento" value={text} onChange={e=>search(e.target.value)}/>
   <button onClick={fill} disabled={!cards.length}>Completar</button>
   <button aria-pressed={only} onClick={()=>filter(!only)}>{only?'Ver coleção':'No baralho'} ({total})</button>
   <button onClick={()=>{edit({});filter(false)}}>Limpar</button>
  </div>
  <div className="draftGrid">
   {!visible.length&&<p role="status">{failed?'Catálogo indisponível.':!all?'Carregando criaturas…':!cards.length?'Nenhuma criatura disponível nesta coleção.':'Nenhuma carta neste filtro.'}</p>}
   {visible.map(c=>{
    const qty=entries[c.id]??0,reason=lockReason(chosen,c)
    return <article key={c.id} data-added={!!qty}>
     <button className="draftArt" aria-label={'Adicionar '+c.name} title={reason||c.name} disabled={!!reason||qty>=owned(c)} onClick={()=>change(c,1)}>
      <img loading="lazy" alt="" src={'/catalog/'+c.asset+'.png'}/>
     </button>
     <strong>{c.name}</strong>
     <div><button aria-label={'Retirar '+c.name} disabled={!qty} onClick={()=>change(c,-1)}>−</button>
      <span>{qty} / {owned(c)}</span>
      <button aria-label={'Incluir '+c.name} disabled={!!reason||qty>=owned(c)} onClick={()=>change(c,1)}>+</button></div>
     {reason&&<p>{reason}</p>}
    </article>
   })}
  </div>
 </section>
}
