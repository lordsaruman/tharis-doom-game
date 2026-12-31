import {Enchantments} from './Enchantments'
import './traitFx.css'

// The seal identifies a printed trait. Only public states drive ongoing effects.
export const traitGlyphs:Record<string,[string,string]>={
 SACRIFICIO:['#ff8271','M4 14Q12 29 20 14H4M12 3Q5 12 12 12T12 3'],
 CONVOCAR:['#a7ceff','M4 20V10A8 8 0 0 1 20 10V20M12 20V9M8 13L12 9L16 13'],
 INDOMAVEL:['#ffac60','M4 5L6 16L12 21L18 16L20 5L15 10L12 3L9 10Z'],
 SILENCIAR:['#cea8ff','M3 12Q12 2 21 12Q12 22 3 12ZM4 21L20 3'],
 HERANCA:['#ffe6a2','M12 21V5M12 15Q3 16 3 8Q11 8 12 15M12 11Q21 11 21 3Q13 3 12 11'],
 ATIRADOR:['#aef7d3','M3 4Q20 5 20 21L3 4M4 20L20 4M14 4H20V10'],
 'GENERAL I':['#ffe08c','M3 7L7 17H17L21 7L15 11L12 4L9 11ZM8 21H16'],
 'GENERAL II':['#ffb62f','M3 5L7 14H17L21 5L15 9L12 2L9 9ZM7 17H17M7 21H17'],
 DEBILITAR:['#df99ff','M4 5L12 12L20 5M4 13L12 20L20 13'],
 'ESCUDO DIVINO':['#ffdf83','M4 6L12 3L20 6Q20 17 12 21Q4 17 4 6ZM12 7V16M8 11H16'],
 ATORDOAR:['#ffd759','M14 2L4 14H11L9 22L20 9H13Z'],
 INVESTIDA:['#ff924f','M4 4L12 12L4 20M12 4L20 12L12 20'],
 CONTROLAR:['#e2a1ff','M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12'],
 AUXILIAR:['#84ffca','M3 12L8 17H16L21 12M12 3V13M7 8H17M7 21H17'],
 EVOLUIR:['#8dffba','M4 19L12 11L20 19M4 11L12 3L20 11'],
 ARMAR:['#ffce9c','M4 20L17 7M10 4L15 2L22 9L18 13ZM3 21H10'],
 'MULT-ATAQUE':['#ff9970','M3 3L17 17M13 19L19 13M17 17L21 21M21 3L7 17M5 13L11 19M7 17L3 21'],
 GUARDIAO:['#8fccff','M3 5V18H21V5L17 9L12 4L7 9ZM9 18V13H15V18'],
 CURAR:['#80ffaf','M9 3H15V9H21V15H15V21H9V15H3V9H9Z'],
 FERIR:['#ff7669','M4 19L15 4M10 20L21 5M2 13L9 3'],
 FORTALECER:['#ffb568','M5 20V10L12 3L19 10V20L12 13Z'],
 REGENERACAO:['#60ffb0','M19 8A8 8 0 1 0 19 16M19 3V8H14M12 9V15M9 12H15'],
 PURIFICAR:['#ccfffb','M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z']
}
export const traitKey=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
export function TraitFx({traits,states,art}:{art?:string,traits:string[],states:string[]}){
 const keys=traits.map(traitKey).filter(t=>Object.hasOwn(traitGlyphs,t))
 const magic=states.includes('Barreira mágica')
 return <>
  {magic&&<g className="arcaneRing" fill="none" stroke="#e998ff">
   <ellipse cx="50" cy="99" rx="44" ry="87" strokeWidth="3" strokeDasharray="9 5"/>
   <path d="M50 12L88 142H12ZM50 186L88 56H12Z" opacity=".6"/>
  </g>}
  <Enchantments states={states} art={art}/>
  {keys.map((key,i)=>{
   const [color,path]=traitGlyphs[key]
   return <g key={key} transform={'translate(4 '+(65+i*32)+') scale(1.15)'} color={color}>
    <g className="traitSeal">
     <circle className="sealHalo" cx="12" cy="12" r="12" stroke="currentColor" fill="none" opacity="0"/>
     <circle cx="12" cy="12" r="13" fill="#100d12" stroke="currentColor" strokeWidth="1.5"/>
     <path d={path} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round"/>
    </g>
   </g>
  })}
 </>
}
