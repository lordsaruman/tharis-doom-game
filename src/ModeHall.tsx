import {useState} from 'react'
import './modes.css'

const halls={
 PvP:{title:'Salão de Duelos',options:[
  ['Partida casual','Encontrar um adversário para um duelo.'],
  ['Sala privada','Jogar com um amigo por convite.']
 ]},
 PvE:{title:'Salão de Aventuras',options:[
  ['Campanhas','Avançar pela história em batalhas contra a máquina.'],
  ['Desafios','Enfrentar a máquina em cenários com objetivos específicos.']
 ]}
}

export function ModeHall({mode}:{mode:keyof typeof halls}){
 const {title,options}=halls[mode]
 const [choice,select]=useState(0)
 return <>
  <h2>{title}</h2>
  <div role="group" aria-label="Modalidade">
   {options.map(([name],index)=>
    <button key={name} aria-pressed={choice===index} onClick={()=>select(index)}>{name}</button>
   )}
  </div>
  <p role="status">{options[choice][1]}</p>
  <p className="availability">Em preparação · Partidas ainda indisponíveis</p>
 </>
}
