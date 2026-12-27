import {useEffect,useRef} from 'react'

// Keep the outgoing frame opaque beneath the incoming one. Mask the pair once.
export function Loop({stop}:{stop:(value:boolean)=>void}){
 const layer=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const root=layer.current!
  let [front,next]=root.querySelectorAll('video')
  let tick=0,blending=false,disposed=false
  const fail=()=>{if(!disposed)stop(false)}
  const play=(video:HTMLVideoElement)=>video.play().catch(fail)
  front.style.opacity='1'
  play(front)
  function draw(){
   if(front.readyState>=2 && front.currentTime>0)root.classList.add('playing')
   if(!blending && front.duration-front.currentTime<=.55){
    blending=true
    next.style.zIndex='1'
    play(next)
   }
   if(blending && next.readyState>=2){
    const t=Math.min(1,next.currentTime/.42)
    next.style.opacity=String(t*t*(3-2*t))
    if(t===1){
     front.pause()
     front.style.opacity='0'
     front.currentTime=0
     next.style.zIndex=''
     const previous=front
     front=next
     next=previous
     blending=false
    }
   }
   tick=requestAnimationFrame(draw)
  }
  draw()
  return ()=>{disposed=true;cancelAnimationFrame(tick);front.pause();next.pause()}
 },[stop])
 return <div className="loop" aria-hidden="true" ref={layer}>
  {[0,1].map(i=><video key={i} muted playsInline preload="auto" src="/scene-v3.webm" onError={()=>stop(false)}/>)}
 </div>
}
