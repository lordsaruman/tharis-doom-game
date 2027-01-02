import './privateRoom.css'
import './solo.css'
import {Preparation,type Draft} from './Preparation'
import {watchCatalog,playable,type Card} from './catalog'
import {practice,practiceDecks,copies} from './practice'
import {BattleBoard,type Battle,type Play} from './BattleBoard'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import type {Account} from './identity'
import './arena-lobby.css'

const modes = [
 {name:'Duelo casual', art:'casual', detail:'Encontre um adversário', action:'Buscar duelo'},
 {name:'Sala privada', art:'privada', detail:'Jogue com um amigo', action:'Criar sala'}
]

type Encounter={
 invite?:string
 isHost?:boolean
 peerReady?:boolean
 phase:'idle'|'queue'|'room'|'offer'|'confirmed'
 battle?:Battle
 alias?:string
 opponent?:string
 match?:string
 ready?:boolean
 remaining?:number
 code?:string
}
type Action='solo'|'play'|'status'|'leave'|'confirm'|'queue'|'join'|'create'
const idle:Encounter={phase:'idle'}

function newSession(){
 return Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
}

export function ArenaLobby({solo=false,children,account,nickname,draft,save}:{solo?:boolean,children:ReactNode,account:Account|null,nickname:string,draft?:Draft,save:(d:Draft)=>void}){
 const [editing,prepare]=useState(false)
 const decks:{name:string,slot:number,entries?:Record<string,number>}[]=account?(account.profile?.deckList??[]).map((d,slot)=>({...d,slot})).filter(d=>d.entries&&Object.values(d.entries).some(n=>n>0)):
  [{name:'Vorrus · Demonstração',slot:0},{name:'Nimui · Demonstração',slot:1}]
 if(draft&&draft.slot===undefined)decks.push({...draft,slot:9999})
 const [bot,setBot]=useState(0)
 const resumeKey=(solo?'tharis:solo:':'tharis:duel:')+(account?'uid:'+account.id:'guest:'+nickname)
 const [resume]=useState(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(resumeKey)??'null')
   if(saved&&Date.now()-saved.at<45000&&/^[a-f0-9]{64}$/.test(saved.session))return String(saved.session)
  }catch{}
  return null
 })
 const hosted=import.meta.env.VITE_HOSTED_DUELS==='1'
 const lastVersion=useRef<number|undefined>(undefined)
 async function headers():Promise<Record<string,string>>{
  const h:Record<string,string>={'Content-Type':'application/json'}
  if(hosted)h.Authorization='Bearer '+await account?.duelToken?.()
  return h
 }
 const [session]=useState(()=>resume??newSession())
 const connected=useRef(false)
 const gap=useRef(false)
 const [epoch,reconnect]=useState(0)
 const [selected,select]=useState(0)
 const [deck,choose]=useState(draft?String(draft.slot??9999):practice?'9000':'')
 const [presets,setPresets]=useState<ReturnType<typeof practiceDecks>>([])
 decks.unshift(...presets)
 const [cards,setCards]=useState<Map<string,Card>>()
 const [code,edit]=useState('')
 const [joining,showCode]=useState(false)
 const [state,update]=useState<Encounter>(idle)
 const [message,report]=useState('')
 const [pending,wait]=useState(false)
 const current=useRef<AbortController|null>(null)
 const [copied,copyStatus]=useState('')
 const desktop=()=>matchMedia('(min-width:841px) and (orientation:landscape)')
 const [wide,setWide]=useState(()=>desktop().matches)
 useEffect(()=>{
  const media=desktop(),sync=()=>setWide(media.matches)
  media.addEventListener('change',sync)
  return ()=>media.removeEventListener('change',sync)
 },[])
 const privateRoom=wide&&!solo&&!!state.invite
 async function copyCode(){
  const value=state.invite!
  try{
   if(navigator.clipboard)await navigator.clipboard.writeText(value)
   else{
    const range=document.createRange()
    range.selectNodeContents(document.querySelector('.prCode output')!)
    const selection=window.getSelection()!
    selection.removeAllRanges();selection.addRange(range)
    if(!document.execCommand('copy'))throw Error()
    selection.removeAllRanges()
   }
   copyStatus('Código copiado')
  }catch{copyStatus('Selecione o código e use Ctrl+C')}
 }
 const active=state.phase!=='idle'
 useEffect(()=>{
  if(active||editing)return
  return watchCatalog(list=>{
   setCards(new Map(list.map(c=>[c.id,c])))
   if(practice)setPresets(practiceDecks(list))
  },()=>report('Catálogo indisponível.'))
 },[active,editing])
 const selectedDeck=decks.find(d=>String(d.slot)===deck)
 const unavailableCard=cards&&Object.entries(selectedDeck?.entries??{}).find(([id,n])=>{
  const c=cards.get(id)
  return n>0&&(!c||!playable(c))
 })
 const blockedName=unavailableCard&&cards?.get(unavailableCard[0])?.name
 const unavailable=pending||(!cards&&!!selectedDeck?.entries)||!selectedDeck||!!unavailableCard
 const hint=unavailableCard?(blockedName??'Carta fora da Biblioteca')+' indisponível. Revise o baralho em Preparar baralho.':
  !decks.length?'Nenhum baralho com cartas disponível no perfil.':
  (selected?'Sala privada por convite':'Partida casual')+' · '+(deck?'Pronto para buscar um encontro':'Selecione um baralho')

 async function send(action:Action,play?:Play){
  if(current.current&&action==='status')return
  const starting=['create','queue','join','solo'].includes(action)
  const chosen=decks.find(d=>String(d.slot)===deck)
  const entries=(starting||(privateRoom&&action==='confirm'))&&chosen?.entries?Object.fromEntries(Object.entries(chosen.entries).filter(([,n])=>n>0)):undefined
  if(entries&&Object.entries(entries).some(([id,n])=>n>copies(account?account.profile?.inventory?.[id]??0:1))){
   report('Confira as quantidades na sua coleção.');return
  }
  current.current?.abort()
  const controller=new AbortController()
  current.current=controller
  const timeout=window.setTimeout(()=>controller.abort(),8000)
  if(action!=='status')wait(true)
  try{
   const response=await fetch('/api/duels',{
    method:'POST',redirect:'error',cache:'no-store',credentials:hosted?'same-origin':'omit',
    headers:await headers(),signal:controller.signal,
    body:JSON.stringify({session,action,changeDeck:privateRoom&&action==='confirm'||undefined,known:action==='status'?lastVersion.current:undefined,bot,entries,nickname:starting&&nickname?nickname:undefined,...play,version:state.battle?.version,deck:deck?Number(deck):undefined,code,match:state.match})
   })
   if(response.status===204){
    if(current.current===controller)sessionStorage.setItem(resumeKey,JSON.stringify({session,at:Date.now()}))
    return
   }
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error()
   const result=await response.json()
   if(current.current!==controller)return
   if(!response.ok){
    if(typeof result.error!=='string')throw Error()
    report(result.error)
    if(response.status===409&&action!=='status'){current.current=null;void send('status')}
    return
   }
   if(!['idle','queue','room','offer','confirmed'].includes(result.phase))throw Error()
   if(result.phase!=='idle'&&(!result.invite||!privateRoom||result.ready))choose(String(result.deck))
   if(!result.invite){copyStatus('');if(state.invite)prepare(false)}
   if(gap.current){gap.current=false;reconnect(n=>n+1)}
   connected.current=result.phase!=='idle'
   try{
    if(result.battle)sessionStorage.setItem(resumeKey,JSON.stringify({session,at:Date.now()}))
    else if(result.phase==='idle')sessionStorage.removeItem(resumeKey)
   }catch{}
   lastVersion.current=result.battle?.version
   update(result)
   if(result.phase!=='idle'||action==='leave'){showCode(false);edit('')}
   if(result.phase!=='idle'||action!=='status')report('')
   else if(active)report('Encontro encerrado ou expirado.')
  }catch{
   if(current.current===controller){
    gap.current=true
    report('Sem resposta do servidor de duelos. Tente novamente.')
    if(action!=='status'){current.current=null;void send('status')}
   }
  }finally{
   clearTimeout(timeout)
   if(current.current===controller){current.current=null;wait(false)}
  }
 }

 useEffect(()=>{
  if(!active||(hosted&&state.battle?.result))return
  const timer=setInterval(()=>void send('status'),hosted?(solo?2000:3000):solo?800:1500)
  return ()=>clearInterval(timer)
 },[active,state.battle?.result,privateRoom,state.invite])
 useEffect(()=>{
  if(resume)void send('status')
  return ()=>{
  current.current?.abort()
  current.current=null
  if(!connected.current)return
  void headers().then(h=>fetch('/api/duels',{method:'POST',keepalive:true,credentials:hosted?'same-origin':'omit',redirect:'error',
   headers:h,body:JSON.stringify({session,action:'leave'})})).catch(()=>{})
  }
 },[session])

 if(editing)return <>{privateRoom&&state.phase==='offer'&&<button className="prReturn" onClick={()=>prepare(false)}>Voltar à sala · {state.remaining} s</button>}<Preparation hud={children} account={account} draft={selectedDeck?.entries?{name:selectedDeck.name,entries:selectedDeck.entries,slot:selectedDeck.slot===9999||presets.some(p=>p.slot===selectedDeck.slot)?undefined:selectedDeck.slot}:undefined} back={()=>prepare(false)} save={d=>{
  save(d);choose(String(d.slot??9999));report(d.slot!==undefined?'Baralho salvo na conta.':'');prepare(false)
 }}/></>
 if(state.battle)return <BattleBoard key={state.match+'-'+epoch} game={state.battle}
  opponent={state.opponent??'Rival'} pending={pending} message={message}
  leave={()=>send('leave')} send={play=>send('play',play)}/>
 if(privateRoom){
  const host=state.isHost,waiting=state.phase==='room',locked=!!state.ready||pending
  const banner=(red:boolean)=>{
   const me=host===red,vacant=!red&&waiting
   const name=vacant?'Vaga livre':me?account?.name||nickname||state.alias:state.opponent
   const photo=me?account?.profile?.avatar:undefined
   const ready=me?state.ready:state.peerReady
   return <section key={vacant?'waiting':red?'host':'visitor'} className={red?'prRed':'prBlue'}>
    {!vacant&&<span className={'prFace '+(red?'prHost':'prGuest')}>
      {photo&&<img key={photo} src={photo} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>}
    </span>}
    <strong title={name} style={{fontSize:(name?.length??0)>16?'1.02cqw':undefined}}>{name}</strong>
    <small>{vacant?'⌛ Aguardando jogador':(red?'♛ Anfitrião':'Convidado')+(me?' · Você':'')+(ready?' ✓':'')}</small>
   </section>
  }
  return <div className="privateRoom" data-waiting={waiting}>
   <h1 id="title" hidden>Sala privada</h1>
   {children}
   <img className="prLogo" src="/pvp/logo.png" alt="Tharis Doom"/>
   {banner(true)}{banner(false)}
   <div className="prCode"><output aria-label="Código da sala">{state.invite}</output>
    <button aria-label="Copiar convite" onClick={copyCode}>⧉</button>
   </div>
   <select aria-label="Meu baralho" className="prDeck" disabled={locked} value={deck} onChange={e=>{choose(e.target.value);report('');copyStatus('')}}>
    {decks.map(d=><option key={d.slot} value={d.slot}>{d.name}</option>)}
   </select>
   <button className="prPrepare" disabled={locked} onClick={()=>prepare(true)}><span>Preparar batalha</span></button>
   <button className="prExit" disabled={pending} onClick={()=>send('leave')}><span>Sair da sala</span></button>
   <button className="prCopy" onClick={copyCode}><span>Copiar código</span></button>
   <button className="prStart" disabled={waiting||locked||unavailable||state.phase!=='offer'} onClick={()=>send('confirm')}>
    <span data-ready={state.ready||undefined}>{state.ready?'Pronto ✓':waiting?'Iniciar duelo':'Confirmar duelo'}</span>
   </button>
   <div className="prStatus" role="status">{message||(unavailableCard?hint:copied)}{!waiting&&<b>{state.ready?'Aguardando confirmação':state.peerReady?'Adversário pronto':'Confirme o duelo'} · {state.remaining} s</b>}</div>
  </div>
 }
 if(solo)return <section className="soloHall" aria-label="Salão de Aventuras">
   <span id="title" hidden>PvE</span><h1 hidden>Salão de Aventuras</h1>
   <form method="dialog"><button className="soloExit">‹ Menu principal</button></form>
   <aside><strong>Duelo de IA</strong><span>Treino livre</span><hr/>Escolha seu baralho e enfrente a IA nas regras da Arena.<hr/>As demais modalidades estão em preparação.</aside>
   <div className="soloRules">Board V6　 ◆　 50 de Vida　 ◆　 Mão inicial de 3 cartas</div>
   <div className="soloReward">Treino sem recompensas ou classificação</div>
   <article>
    <label>Oponente (IA)<select value={bot} onChange={e=>setBot(Number(e.target.value))}><option value="0">Arquimago de Tharis</option><option value="1">Nimui</option></select></label>
    <div>Estratégia · Criaturas<br/>Dificuldade · Normal</div>
    <label>Baralho selecionado<select value={deck} onChange={e=>choose(e.target.value)}><option disabled value="">Escolha um baralho</option>{decks.map(d=><option key={d.slot} value={d.slot}>{d.name}</option>)}</select></label>
    <button onClick={()=>prepare(true)}>Preparar baralho</button>
    <small role="status">{message||(unavailable&&!pending?hint:'' )}</small>
   </article>
   <button className="soloStart" disabled={unavailable} onClick={()=>send('solo')}>Iniciar Batalha</button>
   <footer>Salão de Aventuras　 ◆　 PvE　 ◆　 Duelo de treinamento</footer>
  </section>
 return <>
  <span id="title" hidden>PvP</span>
  {children}
  <section className="duelView">
   <img className="duelLogo" src="/pvp/logo.png" alt="Tharis Doom"/>
   <h1>Arena PvP</h1>
   {!active&&!joining?<div role="group" aria-label="Modalidade" className="duelChoices">
    {modes.map(({name,art,detail,action},i)=>
     <section className={'duelCard '+art} key={art}>
      <button className="duelChoice" aria-pressed={selected===i} onClick={()=>select(i)}>{name}</button>
      <strong>{detail}</strong>
      <button className="duelAction" disabled={unavailable} onClick={()=>{select(i);void send(i?'create':'queue')}}>{action}</button>
      {i===1&&<button className="duelCode" disabled={unavailable} onClick={()=>{select(1);report('');showCode(true)}}>Entrar com código</button>}
     </section>
    )}
   </div>:<section className="duelMeeting">
    {joining?<form onSubmit={e=>{e.preventDefault();void send('join')}}>
     <label>Código da sala
      <input autoFocus required minLength={6} maxLength={6} autoComplete="off" value={code}
       onChange={e=>edit(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/>
     </label>
     <button disabled={pending||code.length!==6}>Entrar na sala</button>
    </form>:<>
     {state.phase==='queue'&&<h2>Buscando adversário…</h2>}
     {state.phase==='room'&&<><h2>Compartilhe o código</h2><output>{state.code}</output><p>Aguardando convidado…</p></>}
     {state.phase==='offer'&&<>
      <h2>{state.opponent} · {state.remaining} s</h2>
      {state.ready?<p>Aguardando confirmação…</p>:<button disabled={pending} onClick={()=>send('confirm')}>Confirmar duelo</button>}
     </>}
     {state.phase==='confirmed'&&<><h2>Encontro confirmado</h2><p>{state.opponent} · Combate em preparação</p></>}
    </>}
    <button disabled={pending} onClick={()=>{if(joining){showCode(false);edit('');report('')}else void send('leave')}}>
     {state.phase==='offer'?'Recusar':state.phase==='confirmed'?'Sair do encontro':'Cancelar'}
    </button>
   </section>}
   <div role="status">{message&&unavailableCard?message+' '+hint:message||(active?state.alias+' · Encontro de teste':joining?'Digite os seis caracteres do convite':hint)}</div>
  </section>
  <form method="dialog" className="duelBar">
   <button aria-label="Voltar ao menu" autoFocus>Voltar</button>
   <label className="deckPicker">
    <select aria-label="Selecionar baralho" disabled={active||pending||joining||!decks.length} value={deck}
     onChange={event=>{choose(event.target.value);report('')}}>
     <option value="" disabled>Selecionar baralho</option>
     {decks.map(d=><option key={d.slot} value={d.slot}>{d.name}</option>)}
    </select>
   </label>
   {!active&&!joining&&<button type="button" className="prepareOpen" disabled={pending} onClick={()=>prepare(true)}>Preparar baralho</button>}
  </form>
 </>
}
