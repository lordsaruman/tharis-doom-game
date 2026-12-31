import './guard.css'
import {useRef,useEffect} from 'react'

const modes = [
 ['Sentinela','Impede ataques diretos ao castelo.'],
 ['Protetor','Usa a Defesa para reduzir o dano ao castelo.'],
 ['Vingador','Retalia com a Defesa quando o castelo é atacado.']
] as const

export function GuardChoice({active,busy,message,choose,cancel,deploy,hasSpace}:{
 deploy?:()=>void,hasSpace?:boolean,active?:string|null,busy:boolean,message?:string|null,
 choose:(mode:typeof modes[number][0])=>void,cancel:()=>void
}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const el=dialog.current!
  el.showModal()
  return ()=>el.close()
 },[])
 return <dialog ref={dialog} className="guardChoice" aria-labelledby="guardTitle"
   onCancel={event=>{event.preventDefault();if(!busy)cancel()}}>
  <h2 id="guardTitle">Guarnição</h2>
  {deploy?'Escolha a ação do guardião':'Escolha a postura do guardião'}
  {message&&<div role="alert">{message}</div>}
  <div className="guardModes">
   {modes.map(([mode,description],index)=>
    <button key={mode} disabled={busy||active===mode} style={{backgroundPosition:index*50+'% center'}}
     onClick={()=>choose(mode)}>
     <b>{mode}</b><span>{description}</span>
    </button>)}
  </div>
  {deploy&&<button className="guardDeploy" disabled={busy||!hasSpace} onClick={deploy}>
   {hasSpace?'Mover para o campo':'Campo cheio'}
  </button>}
  <button className="guardCancel" disabled={busy} onClick={cancel}>Cancelar</button>
 </dialog>
}
