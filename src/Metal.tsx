// PROFILE-V01. Stretch only the rails between the original engraved corners.
export function Metal({kind='panel'}:{kind?:'panel'|'tile'|'tab'|'active'}){
 const [x,y,w,h,c]={
  panel:[1034,109,290,262,25],tile:[71,535,192,147,14],
  tab:[275,389,190,51,11],active:[60,382,209,61,12]
 }[kind]
 const edge=kind==='panel'?'1.2em':kind==='tile'?'.78em':'.55em'
 const tracks=edge+' 1fr '+edge
 return <span aria-hidden="true" className="profileMetal" style={{gridTemplateColumns:tracks,gridTemplateRows:tracks}}>
  {[0,1,2].flatMap(j=>[0,1,2].map(i=>{
   const a=i===1?w-2*c:c,b=j===1?h-2*c:c
   const left=x+[0,c,w-c][i],top=y+[0,c,h-c][j]
   return <span key={j*3+i} style={i===1&&j===1?{}:{
    backgroundImage:'url(/profile-v01.png)',backgroundSize:167200/a+'% '+94100/b+'%',
    backgroundPosition:100*left/(1672-a)+'% '+100*top/(941-b)+'%'
   }}/>
  }))}
 </span>
}
