import type {CombatEvent} from './combatEvents'
import {fieldArt} from './fieldArt'

export type Deal={src:string,rect:DOMRect}
export function opening(scene:HTMLElement):Deal[]{
 return Array.from(scene.querySelectorAll<HTMLImageElement>('.openingCards button img'),img=>({src:img.src,rect:img.getBoundingClientRect()}))
}

// Prepare all destinations before paint. Only disposable copies move, never the live buttons.
export function desktopFlow(scene:HTMLElement,events:CombatEvent[],previous:Deal[],rate:number,
 animate:(e:CombatEvent)=>Promise<void>,impact:()=>void){
 const box=scene.getBoundingClientRect()
 const find=(s:string)=>scene.querySelector<HTMLElement>(s)
 const field=(own:boolean,i?:number|string)=>find('[data-side="'+(own?'self':'other')+'"][data-place="'+i+'"]')
 const deck=(own:boolean)=>find(own?'.personal .deck':'.opposing .deck')?.getBoundingClientRect()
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
 function fly(dest:HTMLElement,start:DOMRect|undefined,src:string,delay:number,show=false){
  if(!start||!start.width)return
  const end=dest.getBoundingClientRect()
  if(!end.width)return
  hide(dest)
  const ghost=layer(end,src)
  const h=box.height*.49,w=h*.503
  const face=pose(end,new DOMRect(box.x+(box.width-w)/2,box.y+box.height*.21,w,h))
  play(ghost,[
   {opacity:1,transform:pose(end,start)+' rotate(-7deg)',easing:'cubic-bezier(.2,.75,.32,1)'},
   ...show?[{opacity:1,offset:.34,transform:face},{opacity:1,offset:.69,transform:face,easing:'ease-in-out'}]:[],
   {opacity:1,transform:'none'}
  ],show?960:365,delay,dest)
 }
 const choices=scene.querySelectorAll<HTMLElement>('.openingCards button')
 const hand=scene.querySelectorAll<HTMLElement>('.battleHand button')
 if(choices.length){
  choices.forEach((dest,i)=>{
   const src=dest.querySelector('img')!.src
   if(previous[i]?.src!==src)fly(dest,deck(true),src,i*105)
  })
 }else if(previous.length){
  hand.forEach((dest,i)=>{
   const src=dest.querySelector('img')!.src
   const same=previous[i]?.src===src
   fly(dest,same?previous[i].rect:deck(true),src,i*80,!same)
  })
 }
 const strike=events.find(e=>e.type==='ATTACK_RESOLVED')
 const hit=strike?190:0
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
  play(ghost,[{opacity:1,transform:'none',easing:'ease-in'},
   {opacity:1,offset:dead?1:.5,transform:pose(a,contact),easing:'ease-out'},
   ...dead?[]:[{opacity:1,transform:'none'}]],dead?hit:hit*2,0,source)
  later(hit,impact)
 }
 function burst(r:DOMRect){
  const flash=layer(r)
  flash.classList.add('impactBlast')
  for(let i=0;i<16;i++){
   const shard=document.createElement('i')
   flash.append(shard)
   shard.animate([{transform:'rotate('+i*22.5+'deg)'},{transform:'rotate('+i*22.5+'deg) translateY(-'+(r.width*(.6+i%5*.2))+'px) scale(.2)'}],{duration:310*rate,easing:'ease-out',fill:'forwards'})
  }
  play(flash,[{opacity:1,transform:'scale(.45)'},{opacity:1,offset:.22,transform:'scale(1.45)'},{opacity:0,transform:'scale(1.6)'}],330)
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
   if(dest)fly(dest,deck(e.own),e.own?dest.querySelector('img')!.src:'/arena/arena-verso-carta-v3.webp',hit+140+(e.own?draws++*710:0),e.own)
  }else if((e.type==='SUMMON'||e.type==='MOVE')&&at){
   const saved=e.own&&scene.dataset.handOrigin
   const start=e.type==='MOVE'?field(e.own,e.from)?.getBoundingClientRect():saved?new DOMRect(...JSON.parse(saved)):deck(e.own)
   if(e.own&&e.type==='SUMMON')delete scene.dataset.handOrigin
   if(e.type==='MOVE'){
    const other=field(e.own,e.from),img=other?.querySelector('img')
    if(other&&img)fly(other,at.getBoundingClientRect(),img.src,0)
   }
   fly(at,start,fieldArt(e.image!),0)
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
   play(label,[{opacity:1,transform:'translate('+x+',0)'},{opacity:1,offset:.72,transform:'translate('+x+',-20%)'},{opacity:0,transform:'translate('+x+',-35%)'}],680,hit)
  }else if(e.type!=='RETALIATE'){
   later(hit,()=>void animate(e).catch(()=>{}))
  }
 }
 return ()=>{
  timers.forEach(t=>clearTimeout(t))
  hidden.forEach(reveal)
  ghosts.forEach(n=>{n.getAnimations().forEach(a=>a.cancel());n.remove()})
 }
}
