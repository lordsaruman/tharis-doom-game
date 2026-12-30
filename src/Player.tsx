import {useState,useEffect} from 'react'
import {useArena} from './useArena'
import {Metal} from './Metal'
import type {Account,Progress,Source} from './identity'
import './player.css'
import {frames,TrialBody,consume,sequence,type Match} from './TrialBody'

const tabs=['Visão Geral','Estatísticas','Conquistas','Missões','Histórico','Facções','Temporadas','Personalização']
const unavailable=['','','Sem conquistas disponíveis','Sem missões disponíveis','Histórico de partidas indisponível','Maestria de facções indisponível','Sem temporada disponível','Personalização indisponível']
function sprite(x:number,y:number,w:number,h:number){
 return {backgroundImage:'url(/profile-v01.png)',backgroundSize:167200/w+'% '+94100/h+'%',backgroundPosition:100*x/(1672-w)+'% '+100*y/(941-h)+'%',aspectRatio:w+'/'+h}
}
const icons=[[137,545],[337,542],[530,542],[135,710],[334,708],[528,710]]
export function Player({account,open}:{account:Account,open:(page:string)=>void}){
 const [tab,select]=useState(0)
 const [broken,fail]=useState(false)
 const p=account.profile
 const [owner,allow]=useState(false)
 const [panel,show]=useState<Source[]|'loading'|'denied'|null>(null)
 async function creator(){
  if(!owner||!p?.loadCreator)return
  show('loading')
  try{show(await p.loadCreator())}catch{show('denied')}
 }
 const [trial,move]=useState<Match[]|null>(null)
 const matches=trial??[],step=matches.length
 const frame=trial&&p?.loadProgress?frames?.[sequence(matches)]:null
 const [feedback,report]=useState('')
 useEffect(()=>{move(null);report('')},[p])
 const active=!!frame
 const {status:arenaStatus,openArena}=useArena(active,matches)
 useEffect(()=>{
  if(!active)return
  function finished(e:Event){
   const row=(e as CustomEvent).detail
   move(old=>old&&consume(old,row))
  }
  window.addEventListener('tharis:match-finished',finished)
  return ()=>window.removeEventListener('tharis:match-finished',finished)
 },[active])
 function simulate(mode:string){
  // Reduced results of the Arena asymmetric AI matches, alternating decks.
  window.dispatchEvent(new CustomEvent('tharis:match-finished',{detail:{
   id:crypto.randomUUID(),mode,finishedAt:new Date().toISOString(),
   summary:{reason:'round_limit',rounds:15,winner:step%2?'player':'enemy'}
  }}))
  report('')
 }
 const [saved,set]=useState<Progress|null>(null)
 const [status,notice]=useState(p?.loadProgress?'Carregando progressão…':'XP indisponível')
 useEffect(()=>{
  if(!p?.loadProgress)return
  let active=true
  p.loadProgress().then(result=>{
   if(active){allow(result.creatorAvailable);set(result.progress);notice(result.progress?'XP experimental desativado':'Sem progressão registrada')}
  }).catch(()=>{if(active)notice('Erro ao consultar progressão')})
  return ()=>{active=false}
 },[p])
 const data=frame??saved
 const level=data?1+Math.floor((Math.sqrt(9+4*data.xp/25)-3)/2):0
 const rows=(map?:Record<string,number>)=>Object.entries(map??{}).map(([name,n])=>name+' · '+n)
 const lists=[[],[],rows(data?.achievements),rows(data?.missions),data?.history??[],rows(data?.faction),rows(data?.season),data?.cosmetics??[]]
 const stats={'Partidas':data?.matches??'—','Vitórias':data?.wins??'—','Taxa de vitória':data?.matches&&data.wins!=null?(data.wins/data.matches).toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:1}):'—','Cartas únicas':p?.inventory?Object.values(p.inventory).filter(n=>n>0).length:'—',Baralhos:p?.decks??'—',Conquistas:'—'}
 return <section className="player">
 <div className="pnav"><strong aria-label="Tharis Doom TCG" style={sprite(60,0,195,75)}/>{['Jogar','Biblioteca','Baralhos','Loja','Perfil'].map(n=>
 <button key={n} aria-current={n==='Perfil'} onClick={()=>n==='Perfil'?select(0):open(n)}>{n==='Perfil'&&<Metal kind="active"/>}{n==='Biblioteca'?'Coleção':n==='Baralhos'?'Decks':n}</button>)}
 <form method="dialog"><button>Voltar ao menu</button></form></div>
 {frames&&p?.loadProgress&&<section className="trialBar" aria-label="Simulação de progressão">
 {frame?<><div role="status"><strong>Simulação · {step} / 4 partidas</strong><br/>
 XP real desativado · Nada será salvo na conta</div>
 <button disabled={step===4} onClick={()=>simulate('pvp')}>Simular PvP</button>
 <button disabled={step===4} onClick={()=>simulate('free')}>Simular PvE</button>
 <button disabled={step===4} onClick={openArena}>Abrir Arena Beta</button>
 {arenaStatus&&<span role="status">{arenaStatus}</span>}
 <label className="arenaImport"><Metal kind="tile"/>
 <i aria-hidden="true" style={sprite(713,777,32,32)}/>Importar histórico (.json)
 <input type="file" accept=".json" disabled={step===4} aria-describedby="importResult" onChange={async e=>{
  const input=e.currentTarget
  const file=input.files?.[0]
  e.target.value=''
  if(!file)return
  try{
   if(file.size>512000)throw Error()
   const rows=JSON.parse(await file.text())
   if(!input.isConnected)return
   const next=(Array.isArray(rows)?rows:[rows]).reduce<Match[]>(consume,matches)
   move(old=>old===trial?next:old)
   const count=next.length-step
   report(file.name+' · '+(count===1?'1 partida importada':count+' partidas importadas'))
  }catch{if(input.isConnected)report(file.name+' · Histórico inválido ou maior que 512 KB')}
 }}/></label>
 <span id="importResult" role="status" dir="auto">{feedback}</span>
 <button disabled={step===0} onClick={()=>{move([]);report('')}}>Reiniciar</button>
 <button onClick={()=>{move(null);report('');select(0)}}>Sair da simulação</button></>:
 <button disabled={panel!==null} onClick={()=>{move([]);select(0)}}>Simular progressão</button>}
 </section>}
 <div className="phero">
 <div className="face" style={sprite(90,100,290,277)}><span>{p?.avatar&&!broken?<img alt="" referrerPolicy="no-referrer" src={p.avatar} onError={()=>fail(true)}/>:null}</span></div>
 <div className="identity"><div className="profileCrest"><span>Nível <b>{level||'—'}</b></span></div><h1 id="title">{account.name}</h1><hr/><span role="status">{frame?'XP simulado':status}</span>
 {data&&<div>{data.xp} XP <progress value={data.xp-25*(level-1)*(level+2)} max={100+50*(level-1)}/></div>}</div>
 <i style={sprite(858,106,157,270)}/>
 <article><Metal/>Classe Ranqueada<i style={sprite(1110,176,133,100)}/>{data?.ranking!=null?data.ranking+' pontos':'Sem classificação disponível'}</article>
 <article><Metal/>Maestria de Facções<div className="medals">{[1349,1421,1493,1565].map(x=><i key={x} style={sprite(x,186,63,93)}/>)}</div>{lists[5][0]??'Indisponível'}</article>
 </div>
 {owner&&!frame&&<aside className="creator">
 {panel===null?<button onClick={creator}>Painel do Criador</button>:<>
 <h2>Painel do Criador</h2>
 {panel==='loading'?<p role="status">Verificando acesso…</p>:panel==='denied'?<p role="alert">Não foi possível autorizar o acesso.</p>:<>
 <p>Somente leitura · XP experimental desativado</p>
 <ul>{panel.map(source=><li key={source.id}>{source.id} · v{source.version} · Inativa</li>)}</ul></>}
 <button disabled={panel==='loading'} onClick={()=>show(null)}>Fechar painel</button></>}
 </aside>}
 <div className="ptabs">{tabs.map((n,i)=><button key={n} aria-pressed={tab===i} onClick={()=>select(i)}><Metal kind={tab===i?'active':'tab'}/>{frame&&i===7?'Recompensas':n}</button>)}</div>
 {frame?<TrialBody frame={frame} matches={matches} tab={tab}/>:<>
 <div className="pbody" aria-live="polite">
 {tab<2?<><article><Metal/><h2>Estatísticas do jogador</h2><div className="metrics">{Object.entries(stats).map(([label,value],i)=>
 <div key={label}><Metal kind="tile"/><i style={sprite(icons[i][0],icons[i][1],66,57)}/><b>{value}</b>{label}</div>)}</div></article>
 {tab===0?<><div><article><Metal/><h2>Progressão da Conta</h2><i className="profileProgressGlyph" aria-hidden="true"/>Próxima recompensa indisponível</article>
 <article><Metal/><h2>Fontes de Experiência</h2>{['PvP Ranqueado','PvE','Missões','Colecionismo'].map((n,i)=><div className="source" key={n}><i style={sprite(713,705+i*36,32,32)}/>{n}<span>—</span></div>)}</article></div>
 <div><article><Metal/><h2>Conquistas em Destaque</h2><div className="medals">{[1155,1311,1474].map(x=><i key={x} style={sprite(x,521,139,108)}/>)}</div>{lists[2][0]??unavailable[2]}</article>
 <article><Metal/><h2>Missão em Andamento</h2><div className="missionSheet"><i className="scrollIcon" style={sprite(1150,737,89,108)}/><strong>{lists[3][0]??unavailable[3]}</strong></div></article></div></>:<article><Metal/><h2>Coleção</h2><button onClick={()=>open('Biblioteca')}>Abrir Biblioteca</button></article>}</>:<article><Metal/><h2>{tabs[tab]}</h2>{lists[tab].length?lists[tab].map((row,i)=><div key={i}>{row}</div>):unavailable[tab]}</article>}
 </div>
 <div className="account-detail">{p?<dl>{Object.entries({'Ouro':p.gold,'Ouro recebido':p.earned,'Ouro gasto':p.spent,'Baralhos':p.decks??'—'}).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>:'Dados do gerenciador indisponíveis'}</div>
 </>}
 </section>
}
