// Only scenery fragments enter this layer. All interactive artwork belongs to its control.
const matrix='/menu/GAME-ART-004.8_V2.png'
type Rect=[number,number,number,number]
function Piece({from,to=from,source='#architecture'}:{from:Rect,to?:Rect,source?:string}){
 const [x,y,width,height]=to
 return <svg x={x} y={y} width={width} height={height} viewBox={from.join(' ')} overflow="hidden" preserveAspectRatio="none">
  <use href={source}/>
 </svg>
}

export function Hall(){
 return <svg className="hall" viewBox="0 0 1672 941" aria-hidden="true">
  <defs>
   <image id="architecture" href={matrix} width="1672" height="941"/>
   <image id="marble" href="/menu/GAME-ART-004.3/matriz.png" width="2172" height="724"/>
   <linearGradient id="recess">
    <stop stopColor="#000" stopOpacity=".85"/><stop offset=".55" stopColor="#110902" stopOpacity=".25"/>
    <stop offset="1" stopColor="#000" stopOpacity=".82"/>
   </linearGradient>
   <linearGradient id="mist" x2="0" y2="1">
    <stop stopColor="#17130f" stopOpacity=".08"/><stop offset=".65" stopColor="#0c0907" stopOpacity=".9"/>
    <stop offset="1" stopColor="#080503"/>
   </linearGradient>
   <linearGradient id="fade-down" x2="0" y2="1">
    <stop stopColor="white"/><stop offset="1" stopColor="black"/>
   </linearGradient>
   <linearGradient id="arch-light" x2="0" y2="1">
    <stop stopColor="#fff" stopOpacity=".3"/><stop offset=".6" stopColor="#fff"/><stop offset="1" stopColor="#000"/>
   </linearGradient>
   <mask id="vault-fade"><rect width="400" height="265" fill="url(#arch-light)"/></mask>
   <mask id="feet"><rect y="763" width="400" height="122" fill="white"/><rect y="650" width="400" height="115" fill="url(#fade-down)" transform="translate(0 1415) scale(1 -1)"/></mask>
   <mask id="statue"><rect y="131" width="110" height="62" fill="url(#fade-down)" transform="translate(0 324) scale(1 -1)"/><rect y="192" width="110" height="574" fill="white"/></mask>
   <mask id="ledge"><rect x="433" y="770" width="820" height="60" fill="url(#fade-down)" transform="translate(0 1600) scale(1 -1)"/></mask>
   <linearGradient id="pillar-light">
    <stop stopColor="#090603" stopOpacity=".15"/><stop offset=".45" stopColor="#cc9046" stopOpacity=".25"/><stop offset="1" stopColor="#120c07" stopOpacity=".96"/>
   </linearGradient>
   <g id="arcade">
    <Piece source="#marble" from={[421,103,390,163]} to={[0,0,395,815]}/>
    <rect width="395" height="790" fill="url(#recess)"/>
    <g mask="url(#vault-fade)">
     <g transform="translate(395 0) scale(-1 1)">
      <Piece from={[1285,80,387,96]} to={[0,0,395,265]}/>
     </g>

    </g>
    <g mask="url(#feet)">
     <Piece from={[106,764,281,59]} to={[101,650,288,173]}/>
     <Piece from={[104,822,283,63]} to={[101,822,289,63]}/>
    </g>
    <g mask="url(#statue)"><Piece from={[0,132,102,632]} to={[0,132,103,633]}/></g>
    <Piece from={[0,762,105,123]}/>

    <rect x="379" y="0" width="16" height="765" fill="url(#pillar-light)"/>
    <Piece from={[387,742,71,144]}/>
   </g>
  </defs>
  <rect width="1672" height="941" fill="#0f0a06"/>
  <Piece from={[0,885,1672,56]}/>
  <Piece from={[461,885,778,55]} to={[443,822,800,65]}/>
  <g transform="translate(0 1478) scale(1 -1)">
   <Piece from={[436,654,796,87]}/>
  </g>
  <rect x="427" y="740" width="820" height="89" fill="url(#mist)"/>
  <g mask="url(#ledge)"><Piece from={[456,886,780,52]} to={[440,770,802,60]}/></g>
  <use href="#arcade"/>
  <use href="#arcade" transform="translate(1672 0) scale(-1 1)"/>
 </svg>
}

export function Vista(){
 return <svg className="vista" viewBox="0 0 892 741" aria-hidden="true">
  <defs>
   <image id="castle" href={matrix} width="1672" height="941"/>
   <linearGradient id="sky-fade" x2="0" y2="1">
    <stop offset=".59" stopColor="white"/><stop offset="1" stopColor="black"/>
   </linearGradient>
   <linearGradient id="sky-edge">
    <stop offset=".75" stopColor="white"/><stop offset="1" stopColor="black"/>
   </linearGradient>
   <linearGradient id="inner-arch"><stop offset=".23" stopColor="black"/><stop offset=".36" stopColor="white"/></linearGradient>
   <mask id="arch"><rect width="370" height="127" fill="url(#inner-arch)"/></mask>
   <mask id="sky"><rect width="370" height="127" fill="url(#sky-fade)"/></mask>
   <mask id="seam"><rect width="370" height="127" fill="url(#sky-edge)"/></mask>
  </defs>
  <Piece source="#castle" from={[392,0,616,741]} to={[0,0,616,741]}/>
  <Piece source="#castle" from={[1007,75,277,666]} to={[615,75,277,666]}/>
  <g transform="translate(892 0) scale(-1 1)" mask="url(#sky)">
   <g mask="url(#seam)">
    <Piece source="#castle" from={[392,0,370,37]} to={[0,0,370,127]}/>
    <g mask="url(#arch)">
     <Piece source="#castle" from={[514,0,248,126]} to={[79,0,291,127]}/>
    </g>
   </g>
  </g>
 </svg>
}
