import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import './panels.css'
import './profile.css'
import './shortcuts.css'
import './scenery.css'
import {Hall,Vista} from './Scenery'
import {Shortcuts} from './Shortcuts'
import {Panels} from './Panels'

const art='/menu/GAME-ART-004.'
const names=['Jogar','Campanha','Coleção','Baralhos','Loja','Ranking','Missões','Social']

const slug=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const demo={name:'Guardião de Tharis',rank:'Veterano',level:24,xp:65,resources:{Ouro:'1.250',Cristais:80,Energia:10,Vales:2}}
const states=['normal','hover','pressionado','selecionado','desabilitado']

// Coordinates in the approved 1672 × 941 artwork. Each region can reflow independently.
function region(x:number,y:number,w:number,h:number):CSSProperties{
 return {backgroundImage:'url('+art+'8_V2.png)',backgroundSize:1672/w*100+'% '+941/h*100+'%',
  backgroundPosition:x/(1672-w)*100+'% '+y/(941-h)*100+'%',aspectRatio:w+'/'+h}
}
// Outer tips and gold rails in V2. Keep the same artwork across input states.
const plates:[number,number,number,number][]=[
 [110,210,265,71],[103,281,282,70],[103,351,282,69],[103,420,282,70],
 [103,490,282,68],[103,558,282,68],[103,626,282,69],[103,695,282,66]
]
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
  <Hall/>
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
    <button key={key} aria-label={key+' '+v} onClick={()=>open('Recursos')} title={key+' · '+v}><img alt="" src={art+'3/'+slug(key)+'.png'}/><span>{v}</span></button>)}</div>
   <div className="tools">{['Amigos','Mensagens','Animação','Sessão'].map((n,i)=>
    <button key={n} style={region(1386+71*i,15,62,62)} aria-label={n} title={n==='Animação'?(motion?'Pausar animação':'Ativar animação'):n}
     aria-pressed={i===2?motion:undefined} onClick={()=>i===2?setMotion(!motion):open(n)}/>)}</div>
  </header>
  <div className={motion?'scene animated':'scene'} role="img" aria-label="Tharis Doom, castelo e estandartes">
   <Vista/>
   {motion&&<video muted autoPlay playsInline loop aria-hidden="true" src="/scene-v3.webm" onPlaying={e=>e.currentTarget.classList.add("playing")} onError={()=>setMotion(false)}/>}
   {motion&&<><i className="fire west"/><i className="fire east"/></>}
  </div>
  <nav aria-label="Navegação principal">{names.map((n,i)=>
    <button key={n} aria-label={n} aria-pressed={page===n} onClick={()=>open(n)}>
     {states.map(s=><span key={s} className={s} aria-hidden="true" style={region(...plates[i])}/>)}
    </button>)}</nav>
  <Panels open={open}/>
  <Shortcuts open={open}/>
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


