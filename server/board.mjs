// Stable physical coordinates preserve old replays and column targeting.
// 2 and 7 are reserved in V6. Guard actions keep their existing address 10.
const classic=[0,1,2,3,4]
const v6=[0,1,3,4]
export function layout(version){
 if(!['V6','classic'].includes(version))throw Error('Tabuleiro inválido')
 const front=version==='V6'?v6:classic
 return {version,front,slots:[...front,...front.map(i=>i+5)],quick:version==='V6'?2:3,construction:2}
}
export const position=(p,i)=>p.board.front.indexOf(i%5)+1
export const isSlot=(p,i)=>p.board.slots.includes(i)
