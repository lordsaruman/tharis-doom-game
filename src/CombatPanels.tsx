import {useState} from 'react'
import type {Battle,Card,Play} from './BattleBoard'
import type {CombatEvent} from './combatEvents'

const image=(c:Card)=>'/catalog/'+c.fieldImage+'.png'
type Close={close:()=>void}
export function Opening({game,pending,send,inspect,message}:{game:Battle,pending:boolean,send:(play:Play)=>void,inspect:(card:Card)=>void,message:string}){
 const [selected,choose]=useState<number[]>([])
 const {confirmed,other,limit}=game.opening!
 return <div className="openingShade"><div className="openingHall" role="dialog" aria-label="Mão inicial">
  <h2>Mão inicial</h2>
  <p>{confirmed?'Mão confirmada. Aguardando o adversário…':limit===0?'Não há cartas de reserva. Confirme sua mão.':
   'Selecione até '+limit+' para trocar ou mantenha sua mão.'}</p>
  <div className="openingCards">{game.hand.map((c,i)=>{
   const chosen=selected.includes(i)&&!confirmed
   return <button key={i} aria-label={c.name} aria-pressed={chosen}
    onContextMenu={e=>{e.preventDefault();inspect(c)}} disabled={pending||confirmed||!chosen&&selected.length>=limit}
    onClick={()=>choose(chosen?selected.filter(j=>j!==i):[...selected,i])}>
     <img src={image(c)} alt={c.name}/>{chosen&&<span>Trocar</span>}
   </button>
  })}</div>
  <p aria-live="polite">{message||(other?'Adversário pronto':'Adversário escolhendo')}</p>
  {!confirmed&&<button className="uxGold" disabled={pending} onClick={()=>send({move:'mulligan',indices:selected})}>
   {selected.length?'Trocar e confirmar ('+selected.length+')':'Manter e confirmar'}</button>}
 </div></div>
}
export function Chronicles({events,close}:Close&{events:CombatEvent[]}){
 const [filter,change]=useState('all')
 const items=events.filter(e=>filter==='all'||filter===String(e.round))
 return <aside className="uxHistory" aria-label="Crônicas da Batalha">
  <header><b>Crônicas da Batalha</b><button onClick={close} aria-label="Fechar crônicas">×</button></header>
  <select aria-label="Filtrar rodada" value={filter} onChange={e=>change(e.target.value)}>
   <option value="all">Todas as rodadas</option>
   {[...new Set(events.map(e=>e.round))].map(r=><option key={r} value={r}>Rodada {r}</option>)}
  </select>
  <ol>{items.slice().reverse().map(e=><li key={e.id} data-own={e.own}>
   <small>R{e.round} · {['MATCH_INITIALIZED','MATCH_STARTED','MATCH_ENDED'].includes(e.type)?'Arena':e.own?'Você':'Rival'}</small>
   {e.text}
  </li>)}</ol>
 </aside>
}
export function Inspection({card:c,close,title,transient}:Close&{transient?:boolean,card:Card,title?:string}){
 const base=c.base??c
 const signed=(n:number)=>n>0?'+'+n:String(n)
 return <div className="uxVeil" onClick={close}><section className="uxInspect" role="dialog" aria-label="Inspeção de carta" onClick={e=>e.stopPropagation()}>
  <img src={image(c)} alt={c.name}/>
  <div>{!transient&&<button className="uxGold" onClick={close} autoFocus>Fechar inspeção</button>}
   {title&&<strong>{title}</strong>}
   <h2>{c.name}</h2><p>Custo {c.cost}</p>
   {c.kind==='creature'||c.base?<table><thead><tr><th>Atributo</th><th>Base</th><th>Atual</th></tr></thead><tbody>
    {(['attack','defense','life'] as const).map((k,i)=><tr key={k}><td>{['Ataque','Defesa','Vida'][i]}</td><td>{base[k]}</td><td>{c[k]}{k==='life'&&c.maxLife?' / '+c.maxLife:''}</td></tr>)}
   </tbody></table>:null}
   {!!c.states?.length&&<p>{c.states.join(' · ')}</p>}
   {!!c.traits?.filter(Boolean).length&&<p>{c.traits.join(' · ')}</p>}
   {c.modifiers?.map((m,i)=><p key={i}>Modificador · {signed(m.attack??0)} / {signed(m.defense??0)} / {signed(m.life??0)}</p>)}
   <p>{c.description}</p>
  </div>
 </section></div>
}
