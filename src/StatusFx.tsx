import {TraitFx} from './TraitFx'
import './statusFx.css'

export function StatusFx({states=[],traits=[],art}:{art?:string,states?:string[],traits?:string[]}){
 const veil=states.includes('Sombras'),ward=states.includes('Barreira')
 return <svg aria-hidden="true" className="statusFx" viewBox="0 0 100 200" preserveAspectRatio="none">
  <g className="shadeMist" data-visible={veil}>
   <path d="M0 200V0H22Q-6 36 22 69T14 128Q5 159 48 200Z M100 0V200H71Q106 155 78 128T90 56Q99 31 56 0Z" fill="#17092f" opacity=".77"/>
   <path className="wisp" d="M17 200C-10 131 60 130 20 80S38 19 26 -12 M90 210C43 161 113 120 83 75S70 18 92 -9"/>
   <path className="wisp fine" d="M29 208C71 143 -1 155 25 87S5 32 35 -18 M71 210C120 136 56 123 78 86S99 30 70 -12"/>
  </g>
  {ward&&<g className="wardShell">
   <path fill="#087aff24" stroke="#45bcff" strokeWidth="2" d="M50 9L88 34 96 100 88 166 50 191 12 166 4 100 12 34Z"/>
   <path fill="none" stroke="#97ddff" opacity=".75" d="M12 34L30 55H70L88 34M30 55L20 100 30 145H70L80 100 70 55M4 100H20M80 100H96M12 166L30 145M88 166L70 145M50 9V28L30 55M50 28L70 55M50 191V172L30 145M50 172L70 145"/>
   <path className="wardGlint" fill="none" stroke="#e4faff" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray="10 40" d="M50 9L88 34 96 100 88 166 50 191 12 166 4 100 12 34Z"/>
  </g>}
  <TraitFx art={art} traits={traits} states={states}/>
 </svg>
}
