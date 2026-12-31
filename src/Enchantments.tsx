import {useId} from 'react'

const star='M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10'
const shield='M50 14 Q61 24 78 23 L76 44 Q73 65 50 76 Q27 65 24 44 L22 23 Q39 24 50 14Z'
const links=Array.from({length:9},(_,i)=>i)
const sparks=Array.from({length:8},(_,i)=>i)

export function Enchantments({states,art}:{states:string[],art?:string}){
 const id=useId().replaceAll(':','')
 const paint=(name:string)=>'url(#'+id+name+')'
 const bound=states.includes('Presa'), asleep=states.includes('Sono'), stunned=states.includes('Atordoada')
 const protectedCard=states.includes('Protegido'),copy=states.includes('Cópia'),pierce=states.includes('Perfurante')
 const heal=states.includes('Cura')
 if(!(bound||asleep||stunned||protectedCard||copy||pierce||heal))return null
 return <>
  <defs>
   <linearGradient id={id+'steel'} x2="100%" y2="20%">
    {['#41352f','#fff6cf','#a89880','#363643','#e5e5de','#5f524c'].map((c,i)=><stop key={i} offset={i/5} stopColor={c}/>)}
   </linearGradient>
   <linearGradient id={id+'gold'} x2="30%" y2="100%">
    {['#fffbda','#e29a38','#7f3716','#ffca62','#fff8dd'].map((c,i)=><stop key={i} offset={i/4} stopColor={c}/>)}
   </linearGradient>
   <linearGradient id={id+'night'} x2="0" y2="100%">
    <stop stopColor="#050737" stopOpacity=".92"/><stop offset=".82" stopColor="#4734b1" stopOpacity="0"/>
   </linearGradient>
   <radialGradient id={id+'glass'}>
    <stop stopColor="#64eaff" stopOpacity=".08"/><stop offset=".76" stopColor="#1366bb" stopOpacity=".29"/><stop offset="1" stopColor="#83f4ff" stopOpacity=".8"/>
   </radialGradient>
   <linearGradient id={id+'trail'} x2="0" y2="100%">
    <stop stopColor="#fffdeb"/><stop offset=".26" stopColor="#ffa02f"/><stop offset="1" stopColor="#fa3700" stopOpacity="0"/>
   </linearGradient>
  </defs>
  {copy&&<g className="specter">
   {[-1,1].map(n=><g key={n} transform={'translate('+n*6+' 0)'}>
    <g className={n===1?'mirrorRight':'mirrorLeft'}>
     <image href={art} x="10" y="14" width="80" height="172" preserveAspectRatio="xMidYMid slice" opacity=".52"/>
     <path d="M11 15H88V185H11Z" fill="#933bff" fillOpacity=".1" stroke="#d7abff" strokeWidth="2"/>
    </g>
   </g>)}
   <path className="mirrorRay" d="M6 17L92 -3" stroke="#f8e3ff" strokeWidth="3"/>
  </g>}
  {asleep&&<g className="slumber">
   <rect x="6" y="6" width="88" height="180" fill={paint('night')}/>
   <g transform={stunned&&bound?'translate(19 49) scale(.58)':stunned?'translate(35 57) scale(.68)':'translate(31 1) scale(.68)'}>
    <path className="lunar" d="M56 18A22 22 0 1 0 78 50Q44 54 56 18Z" fill="#d7e6ff" stroke="#fff"/>
    {sparks.map(i=><g key={i} transform={'translate('+(17+i*29%68)+' '+(25+i*17%62)+') scale('+(.32+i%3*.18)+')'}>
     <path d={star} className="stardust" fill="#e5ebff" style={{animationDelay:-i*.47+'s'}}/>
    </g>)}
   </g>
   <path className="sleepWave" d="M-40 114 Q-10 84 20 114T80 114T140 114T200 114" fill="none" stroke="#9990ff" strokeWidth="13" opacity=".55" filter="blur(6px)"/>
  </g>}
  {protectedCard&&<g transform={(stunned||asleep)&&bound?'translate(29 119) scale(.42)':stunned||asleep?'translate(19 93) scale(.62)':'translate(17 0) scale(.66)'}>
   <g className="aegis">
    <path d={shield} fill={paint('glass')} stroke={paint('steel')} strokeWidth="5"/>
    <path className="edgeLight" d={shield} fill="none" stroke="#bfffff" strokeWidth="2" pathLength="100" strokeDasharray="17 33"/>
    <path d="M50 18V70M26 29L50 41L74 29" fill="none" stroke="#cbf9ff" opacity=".8" strokeWidth="2"/>
    <path d="M50 29L57 40L50 54L43 40Z" fill="#419be0" stroke="#e7ffff" strokeWidth="2"/>
   </g>
  </g>}
  {bound&&<g className="restraint">
   {[-1,1].map(n=><g key={n} transform={'rotate('+n*45+' 50 105)'}>
    <g className={n===1?'chainA':'chainB'}>
     {links.map(i=><g key={i} transform={'translate(50 '+(45+15*i)+') scale('+(i%2?.52:1)+' 1)'}>
      <rect x="-6" y="-11" width="12" height="22" rx="6" fill="none" stroke="#17131b" strokeWidth="8"/>
      <rect x="-6" y="-11" width="12" height="22" rx="6" fill="none" stroke={paint('steel')} strokeWidth="5"/>
     </g>)}
    </g>
   </g>)}
   <g className="padlock">
    <path d="M41 103V94A9 9 0 0 1 59 94V103" fill="none" stroke={paint('steel')} strokeWidth="5"/>
    <rect x="35" y="99" width="30" height="24" rx="4" fill={paint('gold')} stroke="#3a2017" strokeWidth="2"/>
    <path d="M48 111A4 4 0 1 1 52 111L54 118H46Z" fill="#1c0b02"/>
   </g>
  </g>}
  {stunned&&<g className="vertigo">
   <ellipse cx="50" cy="40" rx="38" ry="13" stroke="#ffa628" strokeWidth="2" fill="none"/>
   <path className="shock" d="M40 16L29 33H39L33 50L55 26H44L53 16Z" fill="#fff7a5"/>
   {[0,1,2].map(i=><path key={i} className="orbitSpark" d={star} fill="#fff7b2" stroke="#ffc02b" transform={'translate('+(12+38*i)+' '+(i===1?27:40)+')'} style={{animationDelay:-i*.8+'s'}}/>)}
  </g>}
  {pierce&&<g className="lance">
   <path d="M70 51L92 51L81 126Z" fill={paint('trail')}/>
   <path d="M81 24L95 65L81 54L67 65Z" fill={paint('gold')} stroke="#fff1a0" strokeWidth="1.5"/>
   <path d="M81 27V88" stroke="#fffbd4" strokeWidth="2"/>
   {[-1,1].map(n=><path key={n} d={'M'+(81+n*10)+' 78v39'} stroke="#ffb750" strokeWidth="2"/>)}
  </g>}
  {heal&&<Healing/>}
 </>
}

export function Healing(){
 return <g className="healing" fill="#acffcb">
  <g className="lifeCross">
   <circle cx="50" cy="93" r="31" stroke="#c4ffca" fill="#0a503e" fillOpacity=".42" strokeWidth="2" strokeDasharray="13 3"/>
   <path d="M50 65L59 74L55 87L69 84L78 93L69 102L55 99L59 112L50 121L41 112L45 99L31 102L22 93L31 84L45 87L41 74Z" stroke="#fff" strokeWidth="2"/>
   <path d="M50 80L57 93L50 106L43 93Z" fill="#018669" stroke="#ffe395" strokeWidth="2"/>
  </g>
  {sparks.map(i=><g key={i} transform={'translate('+(15+i*29%74)+' '+(116+i*21%62)+')'}>
   <path d={star} className="lifeSpark" style={{animationDelay:i*.055+'s'}}/>
  </g>)}
 </g>
}
