import type {Progress} from './identity'

type Frame=Progress & {points:number}
declare const __PROFILE_TRIAL__:Frame[]|null
export const frames=__PROFILE_TRIAL__
const rewards=[
 ['banner','Estandarte','Missão · 2 partidas'],
 ['badge','Insígnia','Conquista · 3 partidas'],
 ['frame','Moldura','Conta · nível 3']
]

export function TrialBody({frame,step,tab}:{frame:Frame,step:number,tab:number}){
 const mission=frame.missions!.goal,achievement=frame.achievements!.goal
 const earned=frame.cosmetics!
 const goals=[
  {title:'Missões',name:'Chamado às Armas',goal:2,count:mission,prize:'Estandarte'},
  {title:'Conquistas',name:'Conquistador',goal:3,count:achievement,prize:'Insígnia'}
 ]
 return <div className="pbody trialBody" aria-live="polite">
 {goals.map(({title,name,goal,count,prize},i)=>(tab===0||tab===3-i)&&
  <article key={title}><h2>{title}</h2>
   <i aria-hidden="true" className={i?'trialBadge':'trialScroll'}/>
   <strong>{name}</strong><span>Complete {goal} partidas PvP</span>
   <progress aria-label={name} value={count} max={goal}/>
   <b>{count} / {goal} · {count===goal?'Concluída':'Em andamento'}</b>
   <span>Recompensa · {prize}</span>
  </article>)}
 {(tab===0||tab===7)&&<article><h2>Recompensas · {earned.length} / 3</h2>
  {rewards.map(([key,name,source])=><div key={key} className="prize" data-earned={earned.includes(key)}>
   <strong>{name}</strong> · {earned.includes(key)?'Disponível':'Pendente'}<br/>{source}
  </div>)}
 </article>}
 {tab===1&&<article><h2>Estatísticas</h2><p>{step} partidas PvP · {frame.xp} XP</p>
 <p>{frame.ranking} pontos de ranking · {frame.points} pontos de conquista</p></article>}
 {tab===4&&<article><h2>Histórico</h2>{step===0?'Nenhuma partida simulada':Array.from({length:step},(_,i)=>
 <div key={i}>Partida {i+1} · +{frames![i+1].xp-frames![i].xp} XP</div>)}</article>}
 {tab===5&&<article><h2>Facções</h2>Vermelha · {frame.faction!.Vermelha} XP</article>}
 {tab===6&&<article><h2>Temporadas</h2>Temporada de teste · {frame.season!['Temporada de teste']} XP</article>}
 </div>
}
