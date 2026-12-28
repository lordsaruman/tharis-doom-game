import {useState, type ReactNode} from 'react'
import './arena-lobby.css'

const modes = [
 {name:'Duelo casual', art:'casual', detail:'Encontre um adversário', action:'Buscar duelo'},
 {name:'Sala privada', art:'privada', detail:'Jogue com um amigo', action:'Criar sala'}
]

export function ArenaLobby({children}:{children:ReactNode}){
 const [selected,select] = useState(0)
 return <>
  <span id="title" hidden>PvP</span>
  {children}
  <section className="duelView">
   <img className="duelLogo" src="/pvp/logo.png" alt="Tharis Doom"/>
   <h1>Arena PvP</h1>
   <div role="group" aria-label="Modalidade" className="duelChoices">
    {modes.map(({name,art,detail,action},i)=>
     <section className={'duelCard '+art} key={art}>
      <button className="duelChoice" aria-pressed={selected===i} onClick={()=>select(i)}>{name}</button>
      <strong>{detail}</strong>
      <button className="duelAction" disabled>{action}</button>
      {i===1&&<button className="duelCode" disabled>Entrar com código</button>}
     </section>
    )}
   </div>
   <div role="status">{selected?'Sala privada por convite':'Partida casual'} · Em preparação · Partidas ainda indisponíveis</div>
  </section>
  <form method="dialog" className="duelBar">
   <button aria-label="Voltar ao menu" autoFocus>Voltar</button>
   <button type="button" disabled>Selecionar baralho</button>
  </form>
 </>
}
