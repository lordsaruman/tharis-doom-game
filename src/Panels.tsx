import {useEffect,useState,useRef} from 'react'

// Bounds in the original reward strips, excluding the printed quantities.
const icons={
 Ouro:[19,18,135,100], Cristais:[229,4,125,128], Carta:[439,4,139,133],
 Vales:[639,4,161,132], Energia:[15,50,93,93]
} as const
type Reward=[keyof typeof icons,number?]
type Mission={title:string,description:string,progress:number,goal:number,rewards:Reward[]}
type Schedule={labels:Record<"missions"|"events"|"reward"|"remaining"|"ended",string>,missions:Mission[],event:{title:string,description:string,duration:number,rewards:Reward[],action:string}}

function Rewards({items}:{items:Reward[]}){
 return <div className="prizes">{items.map(([kind,amount],i)=>{
  const [x,y,w,h]=icons[kind]
  const [width,height,strip]=kind==='Energia'?[246,186,'4/recompensas_3']:[810,144,'5/recompensas']
  const label=[amount,kind].filter(v=>v!==undefined).join(' ')
  return <div key={i} title={label} aria-label={label} role="img">
   <i className={kind} style={{backgroundImage:'url(/menu/GAME-ART-004.'+strip+'.png)',backgroundSize:width/w*100+'% '+height/h*100+'%',backgroundPosition:x/(width-w)*100+'% '+y/(height-h)*100+'%',aspectRatio:w+'/'+h}}/>
   {amount!==undefined&&<b>{amount}</b>}
  </div>
 })}</div>
}

function valid(data:Schedule){
 const rewards=(r:Reward[],limit:number)=>Array.isArray(r)&&r.length<=limit&&r.every(item=>Array.isArray(item)&&Object.hasOwn(icons,item[0])&&(item[1]===undefined||Number.isFinite(item[1])))
 const text=(v:string)=>typeof v==='string'&&v.trim().length>0
 return [data.labels.missions,data.labels.events,data.labels.reward,data.labels.remaining,data.labels.ended].every(text)&&data.missions.length===3&&data.missions.every(m=>text(m.title)&&text(m.description)&&Number.isInteger(m.progress)&&Number.isInteger(m.goal)&&m.goal>0&&m.progress>=0&&m.progress<=m.goal&&rewards(m.rewards,2))
  &&text(data.event.title)&&text(data.event.description)&&text(data.event.action)&&rewards(data.event.rewards,4)&&Number.isInteger(data.event.duration)&&data.event.duration>=0
}

export function Panels({open}:{open:(title:string)=>void}){
 const reader=useRef<HTMLDialogElement>(null)
 const [reading,read]=useState<'missions'|'events'|null>(null)
 const show=(name:'missions'|'events')=>{read(name);reader.current?.showModal()}
 const [data,setData]=useState<Schedule>()
 const [seconds,tick]=useState(0)
 const [failed,fail]=useState(false)
 useEffect(()=>{
  const controller=new AbortController()
  let timer:number|undefined
  fetch('/panels.json',{signal:controller.signal,cache:'no-cache'}).then(r=>r.json()).then((model:Schedule)=>{
   if(controller.signal.aborted)return
   if(!valid(model))throw Error('Dados inválidos')
   setData(model)
   tick(model.event.duration)
   const end=Date.now()+model.event.duration*1000
   timer=window.setInterval(()=>tick(Math.max(0,Math.ceil((end-Date.now())/1000))),1000)
  }).catch(()=>{if(!controller.signal.aborted)fail(true)})
  return ()=>{controller.abort();clearInterval(timer)}
 },[])
 if(!data)return <aside className="loading" role="status">{failed?'Painéis indisponíveis':'Carregando…'}</aside>
 const {missions,event,labels}=data
 const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
 return <aside>
  <section className="missions" aria-label={labels.missions}>
   <h2><button aria-label={'Ampliar '+labels.missions} aria-haspopup="dialog" title="Ampliar leitura" onClick={()=>show('missions')}>{labels.missions}</button></h2>
   {missions.map(({title,description,goal,progress,rewards},i)=>
    <button className="quest" key={i} style={{top:(25.6+i*19.65)+'%'}} aria-label={title+' '+progress+'/'+goal}
     aria-description={description+' Recompensas: '+rewards.map(([k,v])=>[v,k].join(' ')).join(', ')}
     title={title+' — '+description+' · '+(progress===goal?'Concluído':'Simular progresso')} disabled={progress===goal}
     onClick={()=>setData({...data,missions:missions.map((m,j)=>i===j?{...m,progress:m.progress+1}:m)})}>
     <strong>{title}</strong><small>{description}</small>
     <span><em style={{width:progress/goal*100+'%'}}/>{progress}/{goal}</span>
     <div className="loot"><div className="caption">{labels.reward}</div><Rewards items={rewards}/></div>
    </button>)}
  </section>
  <section className="events" aria-label={labels.events}>
   <h2><button aria-label={'Ampliar '+labels.events} aria-haspopup="dialog" title="Ampliar leitura" onClick={()=>show('events')}>{labels.events}</button></h2>
   <h3>{event.title}</h3><p>{event.description}</p>
   <time aria-label={labels.remaining+" em "+event.title}><b>{labels.remaining}</b><span>{clock}</span></time>
   <Rewards items={event.rewards}/>
   <button className="participate" disabled={!seconds} onClick={()=>open(event.title)}><span>{seconds?event.action:labels.ended}</span></button>
  </section>
  <dialog className="reader" ref={reader} onClose={e=>{if(!e.currentTarget.open)read(null)}} aria-label={reading?labels[reading]:undefined}>
   {reading&&<>
   <h2>{labels[reading]}</h2>
   {(reading==='missions'?missions:[event]).map((item,i)=>
    <article key={i}>
     <h3>{item.title}</h3>
     <p>{item.description}</p>
     <p>{'progress' in item ? item.progress+' / '+item.goal : labels.remaining+' · '+clock}</p>
     <b>{labels.reward}</b>
     <ul>{item.rewards.map(([kind,n],j)=><li key={j}>{n} {kind}</li>)}</ul>
    </article>)}
   <form method="dialog"><button>Voltar ao menu</button></form>
   </>}
  </dialog>
 </aside>
}

