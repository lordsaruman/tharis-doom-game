import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'

const art='/menu/GAME-ART-004.'
const names=['Jogar','Campanha','Coleção','Baralhos','Loja','Ranking','Missões','Social']
const shortcuts=['Pacotes','Recompensas','Biblioteca']
const slug=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const demo={name:'Guardião de Tharis',level:24,xp:65,resources:{Ouro:'1.250',Cristais:80,Energia:10,Vales:2}}
const states=['normal','hover','pressionado','selecionado','desabilitado']

function App(){
 const [page,open]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const [motion,setMotion]=useState(false)
 const [progress,advance]=useState(1)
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
   <section className="profile" aria-label="Perfil demonstrativo">
    <img src="/menu/06-simbolo-oficial.png" alt="Tharis Doom"/>
    <strong>{demo.name}</strong><small>Nível {demo.level} · Veterano</small>
    <progress aria-label="Experiência" value={demo.xp} max="100"/>
   </section>
   <div className="resources">{Object.entries(demo.resources).map(([key,v])=>
    <div key={key} style={{backgroundImage:'url('+art+'3/'+slug(key)+'.png)'}}><span className="sr">{key} </span>{v}</div>)}</div>
   <button className="motion" aria-label="Animação" aria-pressed={motion} title={motion?'Pausar animação':'Ativar animação'} onClick={()=>setMotion(!motion)}>{motion?'Ⅱ':'▶'}</button>
  </header>
  <div className={motion?"scene animated":"scene"} aria-label="Tharis Doom" role="img">
   <img src="/menu/fundo-v3.png" alt=""/>
   <img className="flag left" src="/menu/bandeira-esquerda.png" alt=""/><img className="flag right" src="/menu/bandeira-direita.png" alt=""/>
  </div>
  <nav aria-label="Navegação principal">{names.map(n=>
    <button key={n} aria-label={n} aria-pressed={page===n} onClick={()=>open(n)}>
     {states.map(s=><img key={s} className={s} alt="" src={art+'1/'+slug(n)+'/'+s+'.png'}/>)}
    </button>)}</nav>
  <aside>
   <section aria-label="Missões"><img src={art+'4/cabecalho.png'} alt="Missões"/>
    <article><img src={art+'4/ilustracao_1.png'} alt=""/><strong>Treinamento</strong>
     <progress aria-label="Treinamento" value={progress} max="3"/>{progress}/3</article>
    <button disabled={progress===3} onClick={()=>advance(progress+1)}>{progress===3?'Concluído':'Simular progresso'}</button>
   </section>
   <section aria-label="Eventos"><img src={art+'5/cabecalho.png'} alt="Eventos"/>
    <img src={art+'5/arte.png'} alt=""/>
    <strong>Tempo restante · {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</strong>
    <button disabled={!seconds} onClick={()=>open('Eventos')}>Participar</button>
   </section>
  </aside>
  <footer>{shortcuts.map(n=><button key={n} aria-label={n} onClick={()=>open(n)}>
    <img src={art+'6/'+slug(n)+'/ilustracao.png'} alt=""/>{n}</button>)}</footer>
  <small className="beta">Beta · Dados demonstrativos</small>
  <dialog ref={dialog} aria-labelledby="title" onClose={()=>open('')}>
   <h1 id="title">{page}</h1><p>Módulo em preparação. Nenhuma operação real de jogo ou economia disponível nesta Beta.</p>
   <form method="dialog"><button>Voltar ao menu</button></form>
  </dialog>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)

