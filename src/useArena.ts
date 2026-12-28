import {useEffect,useRef,useState} from 'react'
const origin='https://tharis-doom-player-beta-git-codex-player-beta-thilord10-1225.vercel.app'

export function useArena(active:boolean,matches:{id:string}[]){
 const [status,set]=useState('')
 const link=useRef<{popup:Window,key:string,deadline:number}|null>(null)
 const [pending,queue]=useState<{id:string,key:string}[]>([])
 const seen=useRef(new Set<string>())
 useEffect(()=>{
  const peer=link.current
  for(const {id,key} of pending){
   if(!peer||key!==peer.key)continue
   const accepted=!seen.current.has(id)&&matches.some(m=>m.id===id)
   if(accepted)seen.current.add(id)
   peer.popup.postMessage({type:'profile.receipt',key,id,accepted,full:matches.length===4},origin)
  }
  seen.current=new Set(matches.map(m=>m.id))
  if(pending.length)queue([])
 },[matches,pending])
 function disconnect(){
  const peer=link.current
  peer?.popup.postMessage({type:'profile.close',key:peer.key},origin)
  link.current=null
 }
 useEffect(()=>{
  set('')
  if(!active)return
  function receive({source,origin:sender,data}:MessageEvent){
   const peer=link.current
   if(!peer||source!==peer.popup||sender!==origin)return
   if(data?.type==='arena.ready'){
    peer.popup.postMessage({type:'profile.connect',key:peer.key},origin)
   }else if(data?.key===peer.key){
    if(data.type==='arena.connected'){peer.deadline=Infinity;set('Arena conectada')}
    if(data.type==='arena.finished'&&typeof data.row?.id==='string'){
     queue(prev=>[...prev,{id:data.row.id,key:peer.key}])
     window.dispatchEvent(new CustomEvent('tharis:match-finished',{detail:data.row}))
    }
   }
  }
  window.addEventListener('message',receive)
  window.addEventListener('pagehide',disconnect)
  const timer=setInterval(()=>{
   if(link.current&&Date.now()>link.current.deadline){disconnect();set('Sem resposta. Abra a Arena novamente.')}
   if(link.current?.popup.closed){link.current=null;set('Arena fechada')}
  },1500)
  return ()=>{
   clearInterval(timer)
   window.removeEventListener('pagehide',disconnect)
   window.removeEventListener('message',receive)
   disconnect()
  }
 },[active])
 return {status,openArena(){
  disconnect()
  const popup=window.open(origin+'/?profileTrial=1','_blank')
  if(!popup){set('Permita abrir a janela da Arena');return}
  link.current={popup,key:crypto.randomUUID(),deadline:Date.now()+45000}
  set('Aguardando conexão com a Arena')
 }}
}
