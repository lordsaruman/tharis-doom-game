import {Metal} from './Metal'
import type {Progress} from './identity'

type Frame=Progress & {points:number}
declare const __PROFILE_TRIAL__:Record<string,Frame>|null
export const frames=__PROFILE_TRIAL__
export type Match={id:string,mode:'PvP'|'PvE',result:string,rounds:number}
export function sequence(matches:Match[]){
 return matches.map(m=>m.mode==='PvP'?'1':'0').join('')
}
// Arena history v1. Retain only the fields used by the trial.
export function consume(history:Match[],row:any):Match[]{
 const s=row?.summary
 if(history.length>=4||!['free','pvp'].includes(row?.mode)||typeof row.id!=='string'||
  !/^[a-zA-Z0-9_-]{1,100}$/.test(row.id)||history.some(m=>m.id===row.id)||
  typeof row.finishedAt!=='string'||!Number.isFinite(Date.parse(row.finishedAt))||
  (row.phase!==undefined&&row.phase!=='finished')||
  !['elimination','round_limit'].includes(s?.reason)||!Number.isSafeInteger(s.rounds)||s.rounds<1||
  !['player','enemy',null].includes(s.winner))return history
 return [...history,{id:row.id,mode:row.mode==='free'?'PvE':'PvP',rounds:s.rounds,
  result:s.winner===null?'Empate':s.winner==='player'?'Vitória':'Derrota'}]
}
const rewards=[
 ['banner','Estandarte','Missão · 2 partidas'],
 ['badge','Insígnia','Conquista · 3 partidas'],
 ['frame','Moldura','Conta · nível 3']
]

export function TrialBody({frame,matches,tab}:{frame:Frame,matches:Match[],tab:number}){
 const step=matches.length,pvp=matches.filter(m=>m.mode==='PvP').length
 const mission=frame.missions!.goal,achievement=frame.achievements!.goal
 const earned=frame.cosmetics!
 const goals=[
  {title:'Missões',name:'Chamado às Armas',goal:2,count:mission,prize:'Estandarte'},
  {title:'Conquistas',name:'Conquistador',goal:3,count:achievement,prize:'Insígnia'}
 ]
 return <div className="pbody trialBody" aria-live="polite">
 {goals.map(({title,name,goal,count,prize},i)=>(tab===0||tab===3-i)&&
  <article key={title}><Metal/><h2>{title}</h2>
   <i aria-hidden="true" className={i?'trialBadge':'trialScroll'}/>
   <strong>{name}</strong><span>Complete {goal} partidas PvP ou PvE</span>
   <progress aria-label={name} value={count} max={goal}/>
   <b>{count} / {goal} · {count===goal?'Concluída':'Em andamento'}</b>
   <span>Recompensa · {prize}</span>
  </article>)}
 {(tab===0||tab===7)&&<article><Metal/><h2>Recompensas · {earned.length} / 3</h2>
  {rewards.map(([key,name,source])=><div key={key} className="prize" data-earned={earned.includes(key)}>
   <strong>{name}</strong> · {earned.includes(key)?'Disponível':'Pendente'}<br/>{source}
  </div>)}
 </article>}
 {tab===1&&<article><Metal/><h2>Estatísticas</h2><p>{pvp} PvP · {step-pvp} PvE · {frame.xp} XP</p>
 <p>{frame.ranking} pontos de ranking · {frame.points} pontos de conquista</p></article>}
 {tab===4&&<article><Metal/><h2>Histórico</h2>{step===0?'Nenhuma partida simulada':matches.map((m,i)=>
 <div key={m.id}>Partida {i+1} · {m.mode} · {m.result} · {m.rounds} rodadas · +{frames![sequence(matches.slice(0,i+1))].xp-frames![sequence(matches.slice(0,i))].xp} XP</div>)}</article>}
 {tab===5&&<article><Metal/><h2>Facções</h2>Vermelha · {frame.faction!.Vermelha} XP</article>}
 {tab===6&&<article><Metal/><h2>Temporadas</h2>Temporada de teste · {frame.season!['Temporada de teste']} XP</article>}
 </div>
}
