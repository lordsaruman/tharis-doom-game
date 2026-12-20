import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import './panels.css'
import './profile.css'
import {Panels} from './Panels'

const art='/menu/GAME-ART-004.'
const names=['Jogar','Campanha','Coleção','Baralhos','Loja','Ranking','Missões','Social']
const shortcuts=['Pacotes','Recompensas','Biblioteca']
const slug=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const demo={name:'Guardião de Tharis',rank:'Veterano',level:24,xp:65,resources:{Ouro:'1.250',Cristais:80,Energia:10,Vales:2}}
const states=['normal','hover','pressionado','selecionado','desabilitado']

// Coordinates in the approved 1672 × 941 artwork. Each region can reflow independently.
function region(x:number,y:number,w:number,h:number):CSSProperties{
 return {backgroundImage:'url('+art+'8_V2.png)',backgroundSize:1672/w*100+'% '+941/h*100+'%',
  backgroundPosition:x/(1672-w)*100+'% '+y/(941-h)*100+'%',aspectRatio:w+'/'+h}
}
function App(){
 const [page,open]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const [motion,setMotion]=useState(false)
 useEffect(()=>{
   const q=matchMedia('(prefers-reduced-motion: reduce)')
   const change=()=>setMotion(!q.matches)
   change()
   q.addEventListener('change',change)
   return ()=>q.removeEventListener('change',change)
 },[])
 useEffect(()=>{if(page)dialog.current?.showModal()},[page])
 return <main aria-label="Beta demonstrativa">
  <header>
   <button className="profile" title="Ver perfil" onClick={()=>open('Perfil')}
    aria-label={'Perfil de '+demo.name+', '+demo.rank+', nível '+demo.level+', experiência '+demo.xp+'%'}>
    <span className="portrait-frame" aria-hidden="true"/>
    <span className="player-name">{demo.name}</span>
    <span className="rank">{demo.rank}</span>
    <b className="level">{demo.level}</b>
    <span className="xp-track"><span style={{width:demo.xp+'%'}}/></span>
    <span className="xp-value">{demo.xp}% XP</span>
    <span className="crest"><img alt="" src="/menu/06-simbolo-oficial.png"/></span>
   </button>
   <div className="resources">{Object.entries(demo.resources).map(([key,v])=>
    <button key={key} aria-label={key+' '+v} onClick={()=>open('Recursos')} title={key+' · '+v}><span>{v}</span></button>)}</div>
   <div className="tools">{['Amigos','Mensagens','Animação','Sessão'].map((n,i)=>
    <button key={n} style={region(1386+71*i,15,62,62)} aria-label={n} title={n==='Animação'?(motion?'Pausar animação':'Ativar animação'):n}
     aria-pressed={i===2?motion:undefined} onClick={()=>i===2?setMotion(!motion):open(n)}/>)}</div>
  </header>
  <div className={motion?'scene animated':'scene'} role="img" aria-label="Tharis Doom, castelo e estandartes" style={region(392,0,892,741)}>
   {motion&&<video muted autoPlay playsInline loop aria-hidden="true" src="/scene-v3.webm" onPlaying={e=>e.currentTarget.classList.add("playing")} onError={()=>setMotion(false)}/>}
  </div>
  <nav aria-label="Navegação principal">{names.map(n=>
    <button key={n} aria-label={n} aria-pressed={page===n} onClick={()=>open(n)}>
     {states.map(s=><img key={s} className={s} alt="" src={art+'1/'+slug(n)+'/'+s+'.png'}/>)}
    </button>)}</nav>
  <Panels open={open}/>
  <footer>{shortcuts.map((n,i)=><button key={n} aria-label={n} onClick={()=>open(n)}
   style={region(460+261*i,742,261,141)}/>)}</footer>
  <small>Beta · Dados demonstrativos</small>
  <dialog ref={dialog} aria-labelledby="title" onClose={e=>{if(!e.currentTarget.open)open('')}}>
   <h1 id="title">{page}</h1>
   {page==='Recursos'&&Object.entries(demo.resources).map(([k,v])=><p key={k}>{k} · {v}</p>)}
   {page==='Perfil'&&<p>{demo.name} · {demo.rank} · Nível {demo.level} · {demo.xp}% XP</p>}
   <p>Prévia demonstrativa. Nenhuma operação de jogo ou economia será realizada.</p>
   <form method="dialog"><button>Voltar ao menu</button></form>
  </dialog>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)


