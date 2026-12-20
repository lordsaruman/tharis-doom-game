import {useEffect,useState} from 'react'

const icons={
 Ouro:[1340,749,39,27], Cristais:[1392,744,38,34], Carta:[1447,744,36,36],
 Vales:[1501,744,38,37], Energia:[1496,418,25,25]
} as const
type Reward=[keyof typeof icons,number?]
type Mission={title:string,description:string,progress:number,goal:number,rewards:Reward[]}
type Schedule={labels:Record<"missions"|"events"|"reward"|"remaining"|"ended",string>,missions:Mission[],event:{title:string,description:string,duration:number,rewards:Reward[],action:string}}

function Rewards({items}:{items:Reward[]}){
 return <div className="prizes">{items.map(([kind,amount],i)=>{
  const [x,y,w,h]=icons[kind]
  const label=[amount,kind].filter(v=>v!==undefined).join(' ')
  return <div key={i} title={label} aria-label={label} role="img">
   <i style={{backgroundSize:1672/w*100+'% '+941/h*100+'%',backgroundPosition:x/(1672-w)*100+'% '+y/(941-h)*100+'%',aspectRatio:w+'/'+h}}/>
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
   <h2>{labels.missions}</h2>
   {missions.map(({title,description,goal,progress,rewards},i)=>
    <button key={i} style={{top:(25.6+i*19.65)+'%'}} aria-label={title+' '+progress+'/'+goal}
     aria-description={description+' Recompensas: '+rewards.map(([k,v])=>[v,k].join(' ')).join(', ')}
     title={title+' — '+description+' · '+(progress===goal?'Concluído':'Simular progresso')} disabled={progress===goal}
     onClick={()=>setData({...data,missions:missions.map((m,j)=>i===j?{...m,progress:m.progress+1}:m)})}>
     <strong>{title}</strong><small>{description}</small>
     <span><em style={{width:progress/goal*100+'%'}}/>{progress}/{goal}</span>
     <div className="loot"><div className="caption">{labels.reward}</div><Rewards items={rewards}/></div>
    </button>)}
  </section>
  <section className="events" aria-label={labels.events}>
   <h2>{labels.events}</h2>
   <h3>{event.title}</h3><p>{event.description}</p>
   <time aria-label={labels.remaining+" em "+event.title}><b>{labels.remaining}</b>{clock}</time>
   <Rewards items={event.rewards}/>
   <button disabled={!seconds} onClick={()=>open(event.title)}><span>{seconds?event.action:labels.ended}</span></button>
  </section>
 </aside>
}
