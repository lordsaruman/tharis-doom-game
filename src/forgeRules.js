// Verbatim validator from manager ce1084510468f11044c26690d11cc06e8dafe23c
export function lockReason(existing,candidate){
 const activePlayerDeckId='draft'
 const cachedPlayerDecks=[{id:activePlayerDeckId,cards:existing.map(c=>({card_id:c.id}))}]
 const deckCardById=id=>existing.find(c=>c.id===id)
 return deckCardLockReason(candidate)
function normalizedDeckValue(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('pt-BR')}
function deckAlignment(card){
 const value=normalizedDeckValue(card?.alignment||'');
 if(value.includes('sombra'))return 'Sombra';
 if(value.includes('luz'))return 'Luz';
 return 'Neutro';
}
function deckFaction(card){
 const value=String(card?.faction??'').trim();
 return !value||['neutro','sem faccao','nenhuma','nenhum'].includes(normalizedDeckValue(value))?'Neutro':value;
}
function deckRulesForCurrent(){
 const deck=cachedPlayerDecks.find(item=>item.id===activePlayerDeckId),cardsInDeck=(deck?.cards||[]).map(item=>deckCardById(item.card_id)).filter(Boolean);
 return {alignments:new Set(cardsInDeck.map(deckAlignment).filter(value=>value!=='Neutro')),factions:new Set(cardsInDeck.map(deckFaction).filter(value=>value!=='Neutro'))};
}
function deckCardLockReason(card){
 const rules=deckRulesForCurrent(),alignment=deckAlignment(card),faction=deckFaction(card);
 if(alignment!=='Neutro'&&rules.alignments.size&&!rules.alignments.has(alignment))return rules.alignments.has('Luz')?'Este deck já utiliza Luz. Cartas de Sombras não podem ser adicionadas.':'Este deck já utiliza Sombras. Cartas de Luz não podem ser adicionadas.';
 if(faction!=='Neutro'&&rules.factions.size&&!rules.factions.has(faction))return 'Este deck já utiliza a facção '+[...rules.factions].join(', ')+'. Apenas cartas dessa facção e neutras são permitidas.';
 return '';
}

}
