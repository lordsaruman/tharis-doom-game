import {useId} from 'react'

const shortcuts=[
 {name:'Pacotes',file:'pacotes',action:'Ver pacotes'},
 {name:'Recompensas',file:'recompensas',action:'Resgatar'},
 {name:'Biblioteca',file:'biblioteca',action:'Acessar'}
]

// The approved vertical panels share a 591 × 887 design grid.
// Slice only the frame, keeping the illustrations and lettering undistorted.
function ShortcutArt({file}:{file:string}){
 const id=useId().replace(/:/g,'')
 const root='/menu/GAME-ART-004.6/'+file+'/'
 return <svg className="shortcut-art" viewBox="0 0 520 280" aria-hidden="true">
  <defs>
   <image id={id+'frame'} href={root+'painel.png'} width="591" height="887" preserveAspectRatio="none"/>
   <clipPath id={id+'shape'}>
    <path d="M5 35 L17 27 22 12 28 25 Q44 31 62 23 Q132 13 208 24 Q242 48 269 30 Q302 8 322 20 Q362 0 408 20 Q436 12 466 31 Q480 39 493 24 L499 12 505 28 515 35 Q506 43 508 128 L515 139 508 150 508 228 515 248 Q488 254 481 270 Q475 259 290 267 L260 280 230 267 Q52 259 39 270 Q32 254 5 248 L12 228 12 149 5 139 12 128 Q15 45 5 35Z"/>
   </clipPath>
   <linearGradient id={id+'gold'} x2="0" y2="1">
    <stop stopColor="#fff0af"/><stop offset=".32" stopColor="#b16720"/>
    <stop offset=".55" stopColor="#512506"/><stop offset=".82" stopColor="#ffcc6e"/>
    <stop offset="1" stopColor="#69350e"/>
   </linearGradient>
   <linearGradient id={id+'fade'}>
    <stop offset="0.73" stopColor="white"/><stop offset="1" stopColor="black"/>
   </linearGradient>
   <mask id={id+'blend'}><rect width="253" height="280" fill={'url(#'+id+'fade)'}/></mask>
  </defs>
  <g clipPath={'url(#'+id+'shape)'}>
   <rect width="520" height="280" fill="#130d09"/>
   <svg x="0" y="0" width="520" height="280" viewBox="85 60 335 130" preserveAspectRatio="none">
    <image href="/menu/GAME-ART-004.3/ouro.png" x="-320" width="958" height="266"/>
   </svg>
   <g mask={'url(#'+id+'blend)'}>
    <image x="18" y="17" width="235" height="228" href={root+'ilustracao.png'} preserveAspectRatio="xMidYMid slice"/>
   </g>
   <path d="M14 34 Q34 43 62 27 Q132 17 205 28 Q228 43 249 42" fill="none" stroke="#2b1304" strokeWidth="16"/>
   <path d="M14 34 Q34 43 62 27 Q132 17 205 28 Q228 43 249 42" fill="none" stroke={'url(#'+id+'gold)'} strokeWidth="9"/>
   <path d="M14 29 Q34 38 62 22 Q132 12 205 23 Q228 38 249 37" fill="none" stroke="#e5b459" strokeWidth="1.8"/>
   <image x="226" y="15" width="275" height="118" href={root+'cabecalho.png'} preserveAspectRatio="none"/>
   <image className="shortcut-action" x="230" y="157" width="263" height="57" href={root+'botao.png'} preserveAspectRatio="none"/>
   <svg x="0" y="34" width="27" height="210" viewBox="0 110 53 590" preserveAspectRatio="none">
    <use href={'#'+id+'frame'}/>
   </svg>
   <svg x="493" y="34" width="27" height="208" viewBox="538 110 53 590" preserveAspectRatio="none">
    <use href={'#'+id+'frame'}/>
   </svg>
   <svg x="0" y="232" width="520" height="48" viewBox="0 797 591 90" preserveAspectRatio="none">
    <use href={'#'+id+'frame'}/>
   </svg>
  </g>
 </svg>
}

export function Shortcuts({open}:{open:(name:string)=>void}){
 return <footer aria-label="Atalhos">
  {shortcuts.map(({name,file,action})=>
   <button key={name} title={action} aria-label={name} onClick={()=>open(name)}>
    <ShortcutArt file={file}/>
   </button>)}
 </footer>
}
