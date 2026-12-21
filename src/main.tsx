import {Access} from './Access'
import type {Account} from './identity'
import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import './panels.css'
import './profile.css'
import {Library} from './Library'
import './shortcuts.css'
import './scenery.css'
import {Loop} from './Loop'
import {Hall,Vista} from './Scenery'
import {Shortcuts} from './Shortcuts'
import {Panels} from './Panels'

const art='/menu/GAME-ART-004.'
const names=['Jogar','Campanha','Biblioteca','Baralhos','Loja','Ranking','Missões','Social']

const slug=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const demo={name:'Guardião de Tharis',rank:'Veterano',level:24,xp:65,resources:{Ouro:'1.250',Cristais:80,Energia:10,Vales:2}}


// Coordinates in the approved 1672 × 941 artwork. Each region can reflow independently.
function region(x:number,y:number,w:number,h:number):CSSProperties{
 return {backgroundImage:'url('+art+'8_V2.png)',backgroundSize:1672/w*100+'% '+941/h*100+'%',
  backgroundPosition:x/(1672-w)*100+'% '+y/(941-h)*100+'%',aspectRatio:w+'/'+h}
}
// Independent transparent sprites. Each interval ends in the clear gutter.
const plateRows=[27,258,484,702,921,1134,1335,1540,1752]
function plate(i:number):CSSProperties{
 const y=plateRows[i],height=plateRows[i+1]-y
 return {backgroundSize:'100% '+177400/height+'%',backgroundPosition:'center '+100*y/(1774-height)+'%'}
}
function Portrait({src,name}:{src?:string,name:string}){
 const [broken,fail]=useState(false)
 return <span className="account-avatar" aria-hidden="true">{src&&!broken?
  <img src={src} referrerPolicy="no-referrer" alt="" onError={()=>fail(true)}/>:Array.from(name)[0]}</span>
}
function App({account,leave}:{account:Account|null,leave:()=>Promise<void>}){
 const player=account?.name??demo.name
 const profile=account?.profile
 const resources=account?{Ouro:profile?.gold??'—',Cristais:'—',Energia:'—',Vales:'—'}:demo.resources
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
    aria-label={account?'Perfil de '+player:'Perfil de '+player+', '+demo.rank+', nível '+demo.level+', experiência '+demo.xp+'%'}>
    <span className="portrait-frame" aria-hidden="true"/>
    {account&&<Portrait src={profile?.avatar} name={player}/>}
    <span className="player-name"><span>{player}</span></span>
    <span className="rank">{account?profile?.role??'Jogador':demo.rank}</span>
    <b className="level">{account?'—':demo.level}</b>
    <span className="xp-track"><span style={{width:account?'0%':demo.xp+'%'}}/></span>
    <span className="xp-value">{account?'XP —':demo.xp+'% XP'}</span>
    <span className="crest"><img alt="" src="/menu/06-simbolo-oficial.png"/></span>
   </button>
   <div className="resources">{Object.entries(resources).map(([key,v])=>
    <button key={key} aria-label={key+' '+v} onClick={()=>open('Recursos')} title={key+' · '+v}><img alt="" src={art+'3/'+slug(key)+'.png'}/><span>{v}</span></button>)}</div>
   <div className="tools">{['Amigos','Mensagens','Animação','Sessão'].map((n,i)=>
    <button key={n} style={region(1386+71*i,15,62,62)} aria-label={n} title={n==='Animação'?(motion?'Pausar animação':'Ativar animação'):n}
     aria-pressed={i===2?motion:undefined} onClick={()=>i===2?setMotion(!motion):open(n)}/>)}</div>
  </header>
  <div className={motion?'scene animated':'scene'} role="img" aria-label="Tharis Doom, castelo e estandartes">
   <Vista/>
   {motion&&<Loop stop={setMotion}/>}
   {motion&&<><i className="fire west"/><i className="fire east"/></>}
  </div>
  <nav aria-label="Navegação principal">{names.map((n,i)=>
    <button key={n} aria-label={n} aria-pressed={page===n} onClick={()=>open(n)}>
     <span aria-hidden="true" style={plate(i)}>
      {n==='Biblioteca'&&<svg className="library-label" viewBox="0 0 887 218" preserveAspectRatio="none">
       <defs>
        <linearGradient id="library-gold" x2="0" y2="1">
         <stop stopColor="#fffce2"/><stop offset=".45" stopColor="#ffdb80"/>
         <stop offset=".73" stopColor="#df8c20"/><stop offset="1" stopColor="#ffe09c"/>
        </linearGradient>
       </defs>
       <svg x="341" y="47" width="430" height="112" viewBox="345 519 420 20" preserveAspectRatio="none">
        <image href="/navigation-v1.png" width="887" height="1774"/>
       </svg>
       <text x="555" y="129" textAnchor="middle" textLength="420" lengthAdjust="spacingAndGlyphs" fill="url(#library-gold)" stroke="#ffd281" strokeWidth="1" fontFamily="Times New Roman, serif" fontSize="81">{n.toUpperCase()}</text>
      </svg>}
     </span>
    </button>)}</nav>
  <Panels open={open}/>
  <Shortcuts open={open}/>
  <small>{account?'Beta · Missões e eventos demonstrativos':'Beta · Dados demonstrativos'}</small>
  <dialog className={page==='Biblioteca'?'library':''} ref={dialog} aria-labelledby="title" onClose={e=>{if(!e.currentTarget.open)open('')}}>
   {page==='Biblioteca'?<><span id="title" hidden>Biblioteca</span><Library account={account}/></>:<>
   <h1 id="title">{page}</h1>
   {page==='Recursos'&&Object.entries(resources).map(([k,v])=><p key={k}>{k} · {v}</p>)}
   {page==='Perfil'&&account&&<div className="account-detail">
    <Portrait src={profile?.avatar} name={player}/>
    <h2>{player}</h2>
    {profile&&<><p>{profile.role}</p>
     <dl>{Object.entries({'Ouro':profile.gold,'Ouro recebido':profile.earned,'Ouro gasto':profile.spent,'Baralhos':profile.decks??'—'}).map(([label,value])=>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
     <p>Dados do gerenciador na entrada desta sessão.</p></>}
   </div>}
   {page==='Perfil'&&!account&&<p>{player} · {demo.rank} · Nível {demo.level} · {demo.xp}% XP</p>}
   {(!account||!['Perfil','Recursos','Sessão'].includes(page))&&<p>Prévia demonstrativa. Nenhuma operação de jogo ou economia será realizada.</p>}
   {page==='Sessão'&&<p><button onClick={leave}>{account?'Sair desta conta':'Encerrar demonstração'}</button></p>}
   <form method="dialog"><button>Voltar ao menu</button></form></>}
  </dialog>
 </main>
}
createRoot(document.getElementById('root')!).render(<Access>{(account,leave)=><App key={account?.id} account={account} leave={leave}/>}</Access>)


