import expansion from './summons.json' with {type:'json'}
export const summons=new Map(expansion.map(c=>[c.name,{
 id:c.id,name:c.name,kind:'creature',cost:+c.cost,attack:+c.power,defense:+c.defense,life:+c.life,
 traits:c.trait?[c.trait]:[],faction:c.faction,alignment:c.alignment,fieldImage:c.asset,description:c.effect
}]))
