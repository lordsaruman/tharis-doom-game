# Combate PvP doméstico • GAME-SPELLS-001

Prévia desktop para testes. Biblioteca 8193fd2, textos e artes da Forja, Manual V4.5 R01, R03–07 e decisões de Thiago. As interpretações abaixo aguardam homologação. A versão do cliente identifica cada efeito pelo ID em src/battleCards.json. A Biblioteca permanece intacta.

## Castelo e guarnição

Cada castelo começa com 50 de Vida. A queda do castelo encerra a partida, com empate se ambos caírem juntos. Sem placar na rodada 15. Se ninguém puder mais atacar ou causar dano, a partida pode ficar sem desfecho automático.

Escolha uma criatura na mão ou uma criatura disponível no campo e clique em Guarnecer. Da mão, pague o custo. Do campo, gaste a ação. Para trocar o modo ou sair para uma posição livre, selecione o guardião disponível. Bastião na vanguarda tem prioridade nos ataques convencionais.

- Sentinela bloqueia ataques diretos. O guardião enfrenta o atacante sem transferir excesso ao castelo.
- Protetor reduz o ataque ao castelo pela Defesa do guardião.
- Vingador permite o dano ao castelo e retalia pela Defesa. Atirador ignora a retaliação.

## Resolução por carta

| Carta | Custo | Regra na prévia |
|---|---:|---|
| Sono | 4 | O servidor rola 1d10. Escolha inimigos inteiros até gastar o orçamento pela Vida atual. Perdem o próximo turno de ação. Outra criatura pode gastar a ação para acordar um aliado. |
| Castigo Divino | 7 | Destrói criaturas, guarnições e construções dos dois lados. Preserva castelos. Destruição não é dano. Nome lido na arte por erro de reconhecimento do catálogo. |
| Resgate | 3 | Retira Sono, atordoamento, prisão e modificadores negativos. Para recuperar uma unidade controlada pelo rival é preciso espaço livre. O mecanismo geral da habilidade Controlar ainda não está completo. |
| Calamidade | 0 | Pendente. O sistema de calamidades ainda não foi definido. Excluída do treino e bloqueada na entrada do duelo. |
| Absorver Conhecimento | 4 | Escolha em privado uma magia do baralho para colocar no topo, sem comprá-la imediatamente. |
| Escudo de Lâminas | 3 | Concede +2 de Defesa enquanto a criatura permanecer em campo. |
| Magia Perfurante | 0 | O ataque atinge também a criatura visível logo atrás do alvo com a mesma força, sem segunda retaliação. Persiste em campo. |
| Barreira | 3 | Absorve uma ocorrência de dano positivo. Não acumula. |
| Domo de Platina | 5 | Impede todo dano ao castelo até o início do próximo turno próprio. |
| Animar os Mortos | 3 | Escolha até duas casas livres para Esqueletos 2/1/1 sem habilidades. Se houver uma só, entra um. A ficha reutiliza a arte da magia. |
| Raio de Gelo | 2 | Causa 2 de dano a uma criatura inimiga. Interpretação de “Cauda 2 de dano”. |
| Explosão de Gelo | 4 | Atordoa duas criaturas inimigas vizinhas na horizontal ou vertical pelo próximo turno delas. |
| Tempestade de Gelo | 6 | Causa 3 de dano a todas as criaturas inimigas, inclusive o guardião. |
| Doppelganger | 6 | Copia a carta base de uma criatura rival de custo até 6 em casa livre. O original fica impedido de agir até a cópia morrer ou ser libertado por Resgate. |
| Interceder aos Deuses | 7 | Com 8–10 no d10, destrua uma criatura ou construção inimiga ou compre uma carta específica do próprio baralho. Com 1–7 não há efeito. |
| Protetores do Bastião | 5 | Aplica uma Barreira temporária às criaturas presentes na vanguarda aliada até o próximo turno próprio. |
| Forte Radiante | 7 | +1 de Defesa às criaturas aliadas e +1 ao dano positivo contra criaturas de Sombra. |
| Santuário de Helm | 4 | +2 ao dano positivo contra criaturas de Sombra. Soma com o Forte. |

Cada lado comporta duas construções. Ativam na rodada seguinte. Sombra é o alinhamento para os bônus. A condição Sombras impede alvos diretos, mas permite efeitos de área. Barreira Mágica absorve uma magia nociva antes de Barreira. Escudo Divino restaura a Barreira no início do turno próprio.

## Escopo de validação

Use Monte Celéstia para testar as construções e Moiras para testar Animar os Mortos e Doppelganger. Protetores do Bastião requer compatibilidade com Kalassiria. A prévia empresta três exemplares por carta sem gravar inventário. Mantém baralhos curtos de treino e os filtros de facção e alinhamento. Não valida integralmente o formato competitivo de 40–100 cartas nem implementa todas as habilidades de criaturas.

Testes de servidor em server/spells.test.mjs e server/lobby.test.mjs. Fluxo de duas sessões em tests/duels.spec.ts. A versão é independente do Player Experience.
