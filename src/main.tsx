import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'

const art='/menu/GAME-ART-004.'
const names=['Jogar','Campanha','Coleção','Baralhos','Loja','Ranking','Missões','Social']
const shortcuts=['Pacotes','Recompensas','Biblioteca']
const slug=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const demo={name:'Guardião de Tharis',level:24,xp:65,resources:{Ouro:'1.250',Cristais:80,Energia:10,Vales:2}}
const states=['normal','hover','pressionado','selecionado','desabilitado']
const missions=['Vitória no Campo','Expandir a Coleção','Missões Diárias']
const goals=['Vença 5 batalhas em qualquer modo.','Obtenha 10 novas cartas para sua coleção.','Complete 3 missões diárias.']

// Coordinates in the approved 1672 × 941 artwork. Each region can reflow independently.
function region(x:number,y:number,w:number,h:number):CSSProperties{
 return {backgroundImage:'url('+art+'8_V2.png)',backgroundSize:1672/w*100+'% '+941/h*100+'%',
  backgroundPosition:x/(1672-w)*100+'% '+y/(941-h)*100+'%',aspectRatio:w+'/'+h}
}
function App(){
 const [page,open]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const [motion,setMotion]=useState(false)
 const [progress,advance]=useState([3,6,3])
 const [seconds,tick]=useState(3600)
 useEffect(()=>{
   const q=matchMedia('(prefers-reduced-motion: reduce)')
   const change=()=>setMotion(!q.matches)
   change()
   q.addEventListener('change',change)
   const end=Date.now()+3600000
   const timer=setInterval(()=>tick(Math.max(0,Math.ceil((end-Date.now())/1000))),1000)
   return ()=>{q.removeEventListener('change',change);clearInterval(timer)}
 },[])
 useEffect(()=>{if(page)dialog.current?.showModal()},[page])
 return <main aria-label="Beta demonstrativa">
  <header>
   <button className="profile" style={region(14,10,360,120)} onClick={()=>open('Perfil')}
    aria-label={'Perfil de '+demo.name+', nível '+demo.level+', experiência '+demo.xp+'%'}>
    <span>{demo.name}</span><b>{demo.level}</b><i><em style={{width:demo.xp+'%'}}/>{demo.xp}% XP</i>
    <img alt="" src="/menu/06-simbolo-oficial.png"/>
   </button>
   <div className="resources">{Object.entries(demo.resources).map(([key,v])=>
    <button key={key} aria-label={key+' '+v} onClick={()=>open('Recursos')} style={{backgroundImage:'url('+art+'3/'+slug(key)+'.png)'}}>{v}</button>)}</div>
   <div className="tools">{['Amigos','Mensagens','Animação','Sessão'].map((n,i)=>
    <button key={n} style={region(1386+71*i,15,62,62)} aria-label={n} title={n==='Animação'?(motion?'Pausar animação':'Ativar animação'):n}
     aria-pressed={i===2?motion:undefined} onClick={()=>i===2?setMotion(!motion):open(n)}/>)}</div>
  </header>
  <div className={motion?'scene animated':'scene'} role="img" aria-label="Tharis Doom, castelo e estandartes" style={region(392,0,892,741)}>
   <div className="flag left" style={region(406,54,98,269)}/>
   <div className="flag right" style={region(1181,90,98,294)}/>
  </div>
  <nav aria-label="Navegação principal">{names.map(n=>
    <button key={n} aria-label={n} aria-pressed={page===n} onClick={()=>open(n)}>
     {states.map(s=><img key={s} className={s} alt="" src={art+'1/'+slug(n)+'/'+s+'.png'}/>)}
    </button>)}</nav>
  <aside>
   <section className="missions" aria-label="Missões" style={region(1287,180,307,337)}>
    {missions.map((n,i)=>{
     const max=[5,10,3][i],v=progress[i]
     return <button key={n} style={{top:(26+i*19.5)+'%'}} aria-label={n+' '+v+'/'+max}
      aria-description={goals[i]} title={v===max?'Concluído':'Simular progresso'} disabled={v===max}
      onClick={()=>advance(progress.map((p,j)=>j===i?p+1:p))}>
      <span><em style={{width:v/max*100+'%'}}/>{v}/{max}</span>
     </button>
    })}
   </section>
   <section className="events" aria-label="Eventos" style={region(1287,520,307,335)} aria-description="Cerco da Fortaleza. Participe do evento especial e contribua para a conquista da fortaleza inimiga.">
    <time aria-label="Tempo restante no Cerco da Fortaleza">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</time>
    <button disabled={!seconds} aria-label="Participar" onClick={()=>open('Cerco da Fortaleza')}/>
   </section>
  </aside>
  <footer>{shortcuts.map((n,i)=><button key={n} aria-label={n} onClick={()=>open(n)}
   style={region(460+261*i,742,261,141)}/>)}</footer>
  <small>Beta · Dados demonstrativos</small>
  <dialog ref={dialog} aria-labelledby="title" onClose={()=>open('')}>
   <h1 id="title">{page}</h1>
   {page==='Recursos'&&Object.entries(demo.resources).map(([k,v])=><p key={k}>{k} · {v}</p>)}
   {page==='Perfil'&&<p>{demo.name} · Nível {demo.level} · {demo.xp}% XP</p>}
   <p>Prévia demonstrativa. Nenhuma operação de jogo ou economia será realizada.</p>
   <form method="dialog"><button>Voltar ao menu</button></form>
  </dialog>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)

