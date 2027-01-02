import {desktopFlow,opening,type Deal} from './combatFlow'
import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {Healing} from './Enchantments'
import {fieldArt} from './fieldArt'
import {useLayoutEffect,useRef,type RefObject} from 'react'
import {controller,drawFrames,summonFrames} from './pe-combat.js'

export type CombatEvent={id:number,round:number,type:string,own:boolean,text:string,hp?:number,slot?:number,from?:number,to?:number|'castle',amount?:number,image?:string}
export type Speed='normal'|'fast'|'instant'
const timing:Record<string,number>={CARD_DRAWN:400,MATCH_STARTED:300,SUMMON:450,MOVE:300,ATTACK_RESOLVED:550,RETALIATE:250,DAMAGE:400,CASTLE_HEALED:450,CASTLE_DAMAGE_APPLIED:400,HEALED:450,DESTROYED:650,QUICK_RESOLVED:600,RUNE_BROKEN:750,TURN_STARTED:500,BUILD:450,SPELL:300,ATTACK_CANCELLED:300,PREVENTED:250}

// Adapted from PE arena-session dispatch and arena-controller visual.
// React always paints the server snapshot. The queue owns only disposable effects.
export function useCombatEvents(ref:RefObject<HTMLElement|null>,events:CombatEvent[],version:number,speed:Speed,sound:boolean){
 const active=useRef(new Set<()=>void>())
 useLayoutEffect(()=>()=>{for(const stop of active.current)stop();active.current.clear()},[ref,speed,sound])
 const deal=useRef<Deal[]>([])
 const cursor=useRef<{version:number,id:number}|null>(null)
 useLayoutEffect(()=>{
  const scene=ref.current,prev=cursor.current
  const id=events.at(-1)?.id??0
  cursor.current={version,id}
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const desktop=matchMedia('(min-width:841px) and (orientation:landscape)').matches
  const prior=deal.current
  deal.current=scene&&desktop?opening(scene):[]
  const initial=desktop&&deal.current.length&&!prior.length
  if(!scene||(!initial&&(!prev||prev.version>=version||id<=prev.id))||speed==='instant'||media.matches||!scene.animate)return
  const fx=controller(scene)
  const nodes=new Set<HTMLElement>(),animations=new Set<Animation>()
  let stopped=false,complete:(()=>void)|undefined
  const cancel=()=>{
   stopped=true
   fx.cancelFlight()
   complete?.()
   animations.forEach(a=>a.cancel())
   nodes.forEach(n=>n.remove())
   scene.querySelectorAll('.td-b01-response').forEach(n=>n.remove())
  }
  const find=(sel:string)=>scene.querySelector<HTMLElement>(sel)
  const field=(own:boolean,slot?:number|string)=>find('[data-side="'+(own?'self':'other')+'"][data-place="'+slot+'"]')
  function make(tag:string,rect:DOMRect){
   const el=document.createElement(tag)
   el.className='uxFlight'
   el.setAttribute('aria-hidden','true')
   Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
   nodes.add(el);scene!.append(el)
   return el
  }
  async function run(el:HTMLElement,frames:Keyframe[],ms:number){
   const a=el.animate(frames,{duration:ms,easing:'ease-out'})
   animations.add(a)
   try{await a.finished}finally{animations.delete(a)}
  }
  async function animate(e:CombatEvent){
   const ms=(desktop&&e.type==='RUNE_BROKEN'?640:timing[e.type]*(desktop?1.65:1))*(speed==='fast'?.45:1)
   if(!ms)return
   const hand=find(e.own?'.battleHand':'.backs')
   const keep=field(e.own,'castle')
   const at=field(e.own,e.slot)
   if(e.type==='ATTACK_RESOLVED'){
    const owner=field(e.own,e.from),target=field(!e.own,e.to)
    if(!owner||!target)return
    const source=owner.querySelector('img')||make('img',owner.getBoundingClientRect()) as HTMLImageElement
    if(!source.getAttribute('src'))source.src=fieldArt(e.image!)
    try{
     await new Promise<void>(done=>{
      const timer=setTimeout(()=>{fx.cancelFlight();done()},ms+120)
      complete=()=>{clearTimeout(timer);done()}
      fx.strike(owner,source,target,ms,sound,complete)
     })
    }finally{complete?.();if(nodes.has(source))source.remove()}
    return
   }
   if(['SUMMON','MOVE','CARD_DRAWN'].includes(e.type)){
    const draw=e.type==='CARD_DRAWN'
    const origin=draw?find(e.own?'.personal .deck':'.opposing .deck'):e.type==='MOVE'?field(e.own,e.from):hand
    const dest=draw?hand?.lastElementChild:at
    if(!origin||!dest)return
    const b=dest.getBoundingClientRect(),a=origin.getBoundingClientRect()
    const saved=e.own&&scene?.dataset.handOrigin
    const start=e.type!=='SUMMON'?a:saved?new DOMRect(...JSON.parse(saved)):
     new DOMRect(a.left+(a.width-b.width)/2,e.own?a.bottom-b.height:a.top,b.width,b.height)
    if(e.own&&e.type==='SUMMON'&&scene)delete scene.dataset.handOrigin
    const dx=b.left+b.width/2-start.left-start.width/2,dy=b.top+b.height/2-start.top-start.height/2
    const ghost=make('img',start) as HTMLImageElement
    ghost.src=draw?'/arena/arena-verso-carta-v3.webp':fieldArt(e.image!)
    const scale=Math.min(b.width/start.width,b.height/start.height)
    try{await run(ghost,draw?drawFrames(dx,dy):summonFrames(dx,dy,scale),ms)}finally{ghost.remove()}
    return
   }
   const dest=at??(e.type==='TURN_STARTED'?find('.turnPanel'):e.type==='QUICK_RESOLVED'||e.type==='SPELL'?find('.battleNote'):keep)
   if(!dest)return
   if(e.type==='HEALED'&&at&&e.amount&&matchMedia('(min-width:841px) and (orientation:landscape)').matches){
    const rect=at.getBoundingClientRect()
    const bloom=make('div',rect)
    bloom.classList.add('healBurst')
    bloom.style.setProperty('--healTime',ms+'ms')
    const root=createRoot(bloom)
    root.render(createElement('svg',{viewBox:'0 0 100 200'},createElement(Healing)))
    void run(bloom,[{opacity:1},{opacity:1,offset:.75},{opacity:0}],ms).catch(()=>{}).finally(()=>{
     root.unmount()
     bloom.remove()
    })
  }
   if(e.type==='PREVENTED'&&at&&matchMedia('(min-width:841px) and (orientation:landscape)').matches){
    const rect=at.getBoundingClientRect()
    const burst=make('div',rect)
    burst.classList.add('wardBurst')
    const shards=Array.from({length:12},(_,i)=>{
     const angle=i*Math.PI/6
     const x=Math.cos(angle),y=Math.sin(angle)
     const piece=document.createElement('i')
     Object.assign(piece.style,{position:'absolute',left:45+40*x+'%',top:43+39*y+'%',
      width:'12%',height:'15%',background:'linear-gradient(120deg,#e4faff,#42bfff 60%,#0953cb)',
      clipPath:'polygon(0 24%,78% 0,100% 40%,36% 100%)'})
     burst.append(piece)
     return run(piece,[{opacity:1,transform:'rotate('+i*30+'deg)'},
      {opacity:0,transform:'translate('+x*rect.width*.62+'px,'+(y*.32+.13)*rect.height+'px) rotate('+(i*30+145)+'deg) scale(.2)'}],ms)
    })
    try{await Promise.all([...shards,run(at,[{filter:'brightness(1.8) drop-shadow(0 0 9px #39afff)'},{filter:'brightness(1)'}],ms*.6)])}
    finally{burst.remove()}
    return
   }
   if(e.type==='RUNE_BROKEN'){
    const rune=find('[data-rune="'+(e.own?'self':'other')+e.hp+'"]')
    if(!rune)return
    const layer=make('div',rune.getBoundingClientRect())
    layer.classList.add('runeBurst')
    const tasks:Promise<void>[]=[]
    function part(name:string,frames:Keyframe[]){
     const img=document.createElement('img')
     img.src='/uxb/rune_'+name+'.png'
     layer.append(img)
     tasks.push(run(img,frames,ms))
    }
    part('fracture',[{opacity:1},{filter:'brightness(2.4)',offset:.2},{opacity:0,offset:.38}])
    part('energy_flash',[{opacity:0},{opacity:1,transform:'scale(3)',offset:.25},{opacity:0}])
    part('energy_ring',[{transform:'scale(.4)'},{transform:'scale(4)',opacity:0}])
    for(let i=0;i<6;i++){
     const x=(i%2?1:-1)*(55+10*i),y=(Math.floor(i/2)-1)*90
     const fly=[{opacity:0},{opacity:1,offset:.23,transform:'none'},{opacity:0,transform:'translate('+x+'%,'+y+'%) rotate('+x+'deg)'}]
     part('fragment_0'+(i+1),fly)
     part('energy_particle',fly.map(k=>({...k,transform:(k.transform==='none'?'':k.transform??'')+' scale(.21)'})))
    }
    try{await Promise.all(tasks)}finally{layer.remove()}
    return
   }
   if(e.type==='CASTLE_DAMAGE_APPLIED'||e.type==='CASTLE_HEALED'){
    const bar=dest.querySelector('.castleGauge')
    const flash=e.type==='CASTLE_HEALED'?'heal':'hit'
    bar?.classList.add(flash)
    const remove=()=>bar?.classList.remove(flash)
    setTimeout(remove,ms)
   }
   if(e.type==='CASTLE_DAMAGE_APPLIED')void run(dest,[{filter:'brightness(2.2)'},{filter:'brightness(1)'}],ms).catch(()=>{})
   if(e.type==='DESTROYED'||e.amount){
    const dead=e.type==='DESTROYED'
    const ghost=make(dead?'img':'strong',dest.getBoundingClientRect())
    if(dead)(ghost as HTMLImageElement).src=fieldArt(e.image!)
    else{
     ghost.textContent=(e.type.endsWith('HEALED')?'+':'−')+e.amount
     ghost.style.color=e.type.endsWith('HEALED')?'#62ffb6':'#ff795b'
    }
    try{await run(ghost,[{opacity:1},{transform:dead?'scale(.65) rotate(9deg)':'translateY(-60%) scale(1.35)',opacity:0}],ms)}finally{ghost.remove()}
   }else{
    if(e.type==='QUICK_RESOLVED'||e.type==='SPELL')fx.ambientResponse('spell',dest)
    await run(dest,[{filter:'brightness(1)'},{filter:'brightness(1.85) drop-shadow(0 0 7px #ffd773)'},{filter:'brightness(1)'}],ms)
   }
  }
  if(desktop){
   const fresh=prev?events.filter(e=>e.id>prev.id):[]
   const dispose=desktopFlow(scene,fresh,prior,speed==='fast'?.45:1,animate,target=>{fx.ambientResponse('impact',target);if(sound)fx.impact(sound)})
   const clear=()=>{dispose();cancel();media.removeEventListener('change',clear)}
   media.addEventListener('change',clear)
   return clear
  }
  if(!prev)return
  const stop=()=>{media.removeEventListener('change',cancel);cancel()}
  active.current.add(stop)
  media.addEventListener('change',cancel)
  void (async()=>{
   for(const e of events){
    if(stopped)return
    if(e.id<=prev.id)continue
    try{
     // A paired heal belongs to the same impact, before the rune and draw sequence.
     if(e.type==='CASTLE_HEALED'&&events.some(x=>x.id>prev.id&&x.type==='CASTLE_DAMAGE_APPLIED'))continue
     const heal=e.type==='CASTLE_DAMAGE_APPLIED'&&events.find(x=>x.id>prev.id&&x.type==='CASTLE_HEALED')
     if(heal)await Promise.all([animate(e),animate(heal)])
     else await animate(e)
    }catch{fx.cancelFlight()}
   }
  })().finally(()=>{active.current.delete(stop);media.removeEventListener('change',cancel)})
 },[ref,version,speed,sound])
}
