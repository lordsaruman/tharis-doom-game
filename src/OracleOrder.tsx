import {useState} from 'react'

export type Oracle={cards:{fieldImage:string,name:string}[],orders:number[][]}
type Props={oracle:Oracle,busy:boolean,message:string,confirm:(to:number)=>void}

export function OracleOrder({oracle:{cards,orders},busy,message,confirm}:Props){
 // Use deck positions as identities so duplicate copies remain distinct.
 const original=cards.map((_,i)=>i)
 const [order,setOrder]=useState(original)
 const [selected,select]=useState<number|null>(null)
 const [drag,dragging]=useState<number|null>(null)
 const [over,highlight]=useState<number|null>(null)
 const choice=orders.findIndex(row=>row.every((id,i)=>order[i]===id))
 function reset(){select(null);dragging(null);highlight(null)}
 function move(from:number,to:number,swap=false){
  if(busy||to<0||to>=order.length)return
  const next=[...order]
  if(swap)[next[from],next[to]]=[next[to],next[from]]
  else next.splice(to,0,...next.splice(from,1))
  setOrder(next)
  reset()
 }
 return <div className="uxVeil">
  <section className="openingHall oracleHall" role="dialog" aria-modal="true" aria-label="Oráculo do Pranto Eterno">
   <h2>Oráculo do Pranto Eterno</h2>
   <p>{cards.length===1?'Esta é a última carta do grimório.':'Arraste uma carta para a posição desejada ou clique em duas para trocá-las.'}</p>
   <div className="oracleRow" aria-live="polite">
    {order.map((id,i)=><div key={id}>
     <strong>{i===0?'1ª · Topo':(i+1)+'ª carta'}</strong>
     <button type="button" aria-label={(i+1)+'ª · '+cards[id].name} aria-pressed={selected===i}
      disabled={busy||order.length===1} draggable={!busy&&order.length>1}
      data-drop={over===i} data-drag={drag===i}
      onClick={()=>selected===null?select(i):move(selected,i,true)}
      onKeyDown={e=>{
       if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        move(i,i+(e.key==='ArrowLeft'?-1:1))
       }
       if(e.key==='Escape')reset()
      }}
      onDragStart={e=>{
       e.dataTransfer.effectAllowed='move'
       e.dataTransfer.setData('text/plain',String(i))
       select(null);dragging(i)
      }}
      onDragOver={e=>{if(drag!==null){e.preventDefault();highlight(i)}}}
      onDrop={e=>{e.preventDefault();if(drag!==null)move(drag,i)}}
      onDragEnd={reset}>
      <img draggable={false} src={'/catalog/'+cards[id].fieldImage+'.png'} alt={cards[id].name}/>
     </button>
     <small>{cards[id].name}</small>
    </div>)}
   </div>
   {message&&<div role="alert">{message}</div>}
   {cards.length>1&&<button className="oracleReset" disabled={busy||order.every((id,i)=>id===i)} onClick={()=>{setOrder(original);reset()}}>Restaurar ordem</button>}
   <button className="uxGold" disabled={busy||choice<0} onClick={()=>confirm(choice)}>Confirmar ordem</button>
  </section>
 </div>
}
