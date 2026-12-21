export function Hall(){
 return <img className="hall" src="/hall-v1.png" alt="" fetchPriority="high"/>
}

// Keep the original crest and banners. The upper right of V2 contains the HUD.
export function Vista(){
 return <svg className="vista" viewBox="392 0 892 741" aria-hidden="true">
  <defs>
   <linearGradient id="sky-edge" x2="0" y2="1">
    <stop offset="0" stopColor="black"/><stop offset="1" stopColor="white"/>
   </linearGradient>
   <linearGradient id="sky-side">
    <stop stopColor="white"/><stop offset="1" stopColor="black"/>
   </linearGradient>
   <mask id="vista-mask">
    <rect x="392" width="566" height="741" fill="white"/>
    <rect x="958" width="50" height="741" fill="url(#sky-side)"/>
    <rect x="950" y="75" width="334" height="42" fill="url(#sky-edge)"/>
    <rect x="950" y="117" width="334" height="624" fill="white"/>
   </mask>
  </defs>
  <image href="/hall-v1.png" width="1672" height="941"/>
  <image href="/menu/GAME-ART-004.8_V2.png" width="1672" height="941" mask="url(#vista-mask)"/>
 </svg>
}
