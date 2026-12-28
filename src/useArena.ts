import {useEffect,useRef,useState} from 'react'
const origin='https://tharis-doom-player-beta-git-codex-player-beta-thilord10-1225.vercel.app'

export function useArena(active:boolean){
 const [status,set]=useState('')
 const link=useRef<{popup:Window,key:string}|null>(null)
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
    if(data.type==='arena.connected')set('Arena conectada')
    if(data.type==='arena.finished'){
     window.dispatchEvent(new CustomEvent('tharis:match-finished',{detail:data.row}))
    }
   }
  }
  window.addEventListener('message',receive)
  const timer=setInterval(()=>{
   if(link.current?.popup.closed){link.current=null;set('Arena fechada')}
  },1500)
  return ()=>{
   clearInterval(timer)
   window.removeEventListener('message',receive)
   disconnect()
  }
 },[active])
 return {status,openArena(){
  disconnect()
  const popup=window.open(origin+'/?profileTrial=1','_blank')
  if(!popup){set('Permita abrir a janela da Arena');return}
  link.current={popup,key:crypto.randomUUID()}
  set('Aguardando conexão com a Arena')
 }}
}
