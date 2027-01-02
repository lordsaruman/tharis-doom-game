import type {CombatEvent} from './combatEvents'
import {fieldArt} from './fieldArt'

export type Deal={src:string,rect:DOMRect}
export function opening(scene:HTMLElement):Deal[]{
 return Array.from(scene.querySelectorAll<HTMLImageElement>('.openingCards button img'),img=>({src:img.src,rect:img.getBoundingClientRect()}))
}

// Prepare all destinations before paint. Only disposable copies move, never the live buttons.
export function desktopFlow(scene:HTMLElement,events:CombatEvent[],previous:Deal[],rate:number,
 animate:(e:CombatEvent)=>Promise<void>,impact:(target:HTMLElement)=>void){
 const box=scene.getBoundingClientRect()
 const find=(s:string)=>scene.querySelector<HTMLElement>(s)
 const field=(own:boolean,i?:number|string)=>find('[data-side="'+(own?'self':'other')+'"][data-place="'+i+'"]')
 const deck=(own:boolean)=>find(own?'.personal .deck':'.opposing .deck')?.getBoundingClientRect()
 const effects=new Set<Animation>()
 function pulse(el:HTMLElement|null,frames:Keyframe[],duration:number){
  if(el)effects.add(el.animate(frames,{duration:duration*rate,easing:'ease-out'}))
 }
 const ghosts=new Set<HTMLElement>(),hidden=new Set<HTMLElement>(),timers:number[]=[]
 const later=(ms:number,fn:()=>void)=>timers.push(window.setTimeout(fn,ms*rate))
 function hide(el:HTMLElement){
  hidden.add(el)
  el.dataset.inFlight=''
 }
 function reveal(el:HTMLElement){
  hidden.delete(el)
  delete el.dataset.inFlight
 }
 function layer(r:DOMRect,src?:string){
  const el=document.createElement(src?'img':'div')
  if(src)(el as HTMLImageElement).src=src
  el.className='combatCopy'
  el.setAttribute('aria-hidden','true')
  Object.assign(el.style,{left:r.x-box.x+'px',top:r.y-box.y+'px',width:r.width+'px',height:r.height+'px'})
  scene.append(el)
  ghosts.add(el)
  return el
 }
 function play(el:HTMLElement,frames:Keyframe[],ms:number,delay=0,dest?:HTMLElement){
  const a=el.animate(frames,{duration:ms*rate,delay:delay*rate,fill:'forwards',easing:'linear'})
  el.style.opacity='0'
  a.onfinish=()=>{
   el.remove()
   ghosts.delete(el)
   if(dest)reveal(dest)
  }
 }
 const pose=(a:DOMRect,b:DOMRect)=>'translate('+(b.x-a.x+(b.width-a.width)/2)+'px,'+(b.y-a.y+(b.height-a.height)/2)+'px) scale('+b.width/a.width+','+b.height/a.height+')'
 function fly(dest:HTMLElement,start:DOMRect|undefined,src:string,delay:number,show=false,summon=false){
  if(!start||!start.width)return
  const end=dest.getBoundingClientRect()
  if(!end.width)return
  hide(dest)
  // Keep one portrait canvas throughout the flight, even for rotated fan slots.
  const h=box.height*.56,w=h*388/772
  const portrait=new DOMRect(box.x+(box.width-w)/2,box.y+box.height*.18,w,h)
  const ghost=layer(portrait,src)
  ghost.classList.add('fullFlight')
  const fit=(r:DOMRect)=>{
   const scale=Math.min(r.width/w,r.height/h)
   return pose(portrait,new DOMRect(r.x+(r.width-w*scale)/2,r.y+(r.height-h*scale)/2,w*scale,h*scale))
  }
  const face='translate(0px,0px) scale(1,1) rotate(0deg)'
  const glow='drop-shadow(0 0 12px #edb849a8)'
  const shadow='drop-shadow(0 6px 12px #130a04)'
  const landing=fit(end)+' rotate(0deg)'
  play(ghost,[
   {opacity:1,transform:fit(start)+' rotate(-6deg)',filter:shadow,easing:'cubic-bezier(.22,.65,.32,1)'},
   ...show?[
    {opacity:1,offset:.29,transform:face,filter:glow},
    {opacity:1,offset:.73,transform:face,filter:shadow,easing:'cubic-bezier(.55,0,.25,1)'}
   ]:summon?[
    {opacity:1,offset:.46,transform:fit(new DOMRect(end.x-end.width*.35,end.y-end.height*.15,end.width*1.7,end.height*1.7))+' rotate(2deg)',filter:glow,easing:'ease-in-out'},
    {opacity:1,offset:.88,transform:landing,filter:glow}
   ]:[],
   {opacity:1,transform:landing,filter:shadow}
  ],show?2050:summon?1050:760,delay,dest)
  if(summon)later(delay+1050,()=>pulse(dest,[{filter:'brightness(1.6) drop-shadow(0 0 9px gold)'},{filter:'brightness(1)'}],380))
 }
 const choices=scene.querySelectorAll<HTMLElement>('.openingCards button')
 const hand=scene.querySelectorAll<HTMLElement>('.battleHand button')
 if(choices.length){
  choices.forEach((dest,i)=>{
   const src=dest.querySelector('img')!.src
   if(previous[i]?.src!==src)fly(dest,deck(true),src,i*155)
  })
 }else if(previous.length){
  hand.forEach((dest,i)=>{
   const src=dest.querySelector('img')!.src
   const same=previous[i]?.src===src
   fly(dest,same?previous[i].rect:deck(true),src,i*130,false)
  })
 }
 const strike=events.find(e=>e.type==='ATTACK_RESOLVED')
 const hit=strike?440:0
 const source=field(!!strike?.own,strike?.from)
 const target=field(!strike?.own,strike?.to)
 const attacker=(e:CombatEvent)=>strike&&strike.own===e.own&&strike.from===e.slot
 let contact:DOMRect|undefined
 if(strike&&source&&target){
  const a=source.getBoundingClientRect(),b=target.getBoundingClientRect()
  contact=new DOMRect(a.x+(b.x+(b.width-a.width)/2-a.x)*.83,a.y+(b.y+(b.height-a.height)/2-a.y)*.78,a.width,a.height)
  const dead=events.some(e=>e.type==='DESTROYED'&&attacker(e))
  const ghost=layer(a,fieldArt(strike.image!))
  hide(source)
  const glow='drop-shadow(0 0 10px #ffc44a)'
  const at=pose(a,contact)+' rotate('+(strike.own?5:-5)+'deg)'
  const windup='translateY('+(strike.own?10:-10)+'%) scale(1.08)'
  play(ghost,[{opacity:1,transform:'none',filter:'none',easing:'ease-out'},
   {opacity:1,offset:dead?.4:.16,transform:windup,filter:glow,easing:'ease-in'},
   {opacity:1,offset:dead?1:.4,transform:at,filter:glow,easing:'ease-out'},
   ...dead?[]:[{opacity:1,offset:.78,transform:'translateY(-6%)',filter:glow,easing:'ease-in-out'},
    {opacity:1,transform:'none',filter:'none'}]],dead?hit:1100,0,source)
  for(let i=0;i<5;i++)later(245+i*37,()=>{
   const trail=layer(ghost.getBoundingClientRect(),fieldArt(strike.image!))
   play(trail,[{opacity:.32,filter:glow},{opacity:0,transform:'scale(.86)'}],215)
  })
  later(hit,()=>{
   impact(target)
   const castle=strike.to==='castle'
   pulse(find('.arenaScene'),[0,-9,8,-5,3,-1,0].map(v=>({translate:v*(castle?1:.38)+'px '+(castle?v*.32:0)+'px'})),castle?490:300)
   pulse(target,[{filter:'brightness(2.6)',translate:'6px'},{filter:'brightness(1)',translate:'0px'}],480)
   const x=b.x+b.width/2,y=b.y+b.height/2
   for(let i=0;i<22;i++){
    const angle=i*Math.PI/11,d=(.45+i%5*.18)*Math.min(b.width,b.height)
    const ember=layer(new DOMRect(x,y,5,5))
    ember.classList.add('impactEmber')
    play(ember,[{opacity:1,transform:'none',easing:'ease-out'},
     {opacity:0,transform:'translate('+Math.cos(angle)*d+'px,'+Math.sin(angle)*d+'px) scale(.25)'}],480+i%4*65)
   }
  })
 }
 function burst(r:DOMRect){
  const flash=layer(r)
  flash.classList.add('impactBlast')
  for(let i=0;i<16;i++){
   const shard=document.createElement('i')
   flash.append(shard)
   shard.animate([{transform:'rotate('+i*22.5+'deg)'},{transform:'rotate('+i*22.5+'deg) translateY(-'+(r.width*(.6+i%5*.2))+'px) scale(.2)'}],{duration:560*rate,easing:'ease-out',fill:'forwards'})
  }
  play(flash,[{opacity:1,transform:'scale(.45)'},{opacity:1,offset:.22,transform:'scale(1.45)'},{opacity:0,transform:'scale(1.6)'}],590)
 }
 let draws=0
 for(const [i,e] of events.entries()){
  const at=field(e.own,e.slot)
  if(e.type==='ATTACK_RESOLVED')continue
  if(e.type==='CARD_DRAWN'){
   if(e.own&&(previous.length||choices.length))continue
   const cards=e.own?hand:scene.querySelectorAll<HTMLElement>('.backs img')
   const remaining=events.slice(i).filter(x=>x.type==='CARD_DRAWN'&&x.own===e.own).length
   const dest=cards[cards.length-remaining]
   if(dest)fly(dest,deck(e.own),e.own?dest.querySelector('img')!.src:'/arena/arena-verso-carta-v3.webp',hit+310+(e.own?draws++*1650:0),e.own)
  }else if((e.type==='SUMMON'||e.type==='MOVE')&&at){
   const saved=e.own&&scene.dataset.handOrigin
   const start=e.type==='MOVE'?field(e.own,e.from)?.getBoundingClientRect():saved?new DOMRect(...JSON.parse(saved)):deck(e.own)
   if(e.own&&e.type==='SUMMON')delete scene.dataset.handOrigin
   if(e.type==='MOVE'){
    const other=field(e.own,e.from),img=other?.querySelector('img')
    if(other&&img)fly(other,at.getBoundingClientRect(),img.src,0)
   }
   const summon=e.type==='SUMMON'
   fly(at,start,summon?'/catalog/'+e.image+'.png':fieldArt(e.image!),0,false,summon)
  }else if(e.type==='DESTROYED'&&at){
   const r=attacker(e)&&contact?contact:at.getBoundingClientRect()
   const victim=hit&&!attacker(e)?layer(r,fieldArt(e.image!)):null
   later(hit,()=>{victim?.remove();burst(r)})
  }else if(e.type==='DAMAGE'&&at){
   const counter=attacker(e)&&events.some(x=>x.type==='RETALIATE')
   const r=counter&&contact?contact:at.getBoundingClientRect()
   const label=layer(r)
   label.classList.add('impactValue')
   label.textContent=(counter?'Retaliação ':'')+'−'+e.amount
   const x=counter?'-70%':'20%'
   play(label,[{opacity:1,transform:'translate('+x+',0)'},{opacity:1,offset:.72,transform:'translate('+x+',-20%)'},{opacity:0,transform:'translate('+x+',-35%)'}],1250,hit)
  }else if(e.type!=='RETALIATE'){
   later(hit,()=>void animate(e).catch(()=>{}))
  }
 }
 return ()=>{
  effects.forEach(a=>a.cancel())
  timers.forEach(t=>clearTimeout(t))
  hidden.forEach(reveal)
  ghosts.forEach(n=>{n.getAnimations().forEach(a=>a.cancel());n.remove()})
 }
}
