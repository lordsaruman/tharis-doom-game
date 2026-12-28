# Encontros nativos do cliente

Para testar, rode npm run dev e abra o mesmo endereço em dois navegadores. Na demonstração, entre em PvP e selecione um baralho em cada navegador. Escolha Buscar duelo nos dois ou crie uma sala e digite o código no segundo. Confirme nos dois. Use Cancelar ou Voltar para liberar a sessão.

A prévia compilada também pode ser servida por npx --no-install vite preview depois de npm run build. Os dois jogadores precisam usar o mesmo processo. O middleware de server/lobby.mjs atende POST /api/duels no cliente. Não há importação, redirecionamento nem serviço compartilhado com Player Experience. O PvE continua local e não participa da fila.

## Contrato de teste

- Cada entrada no salão gera uma identidade temporária e anônima. Não equivale à autenticação de uma conta. A saída do salão libera a sessão. Ao recarregar, presenças abandonadas expiram em até 45 segundos, com limpeza na próxima operação.
- A seleção usa a posição original do baralho do perfil. Os dois nomes da demonstração são marcadores de teste. A lista de cartas, o inventário e a identidade do perfil não são enviados ao salão. A escolha é bloqueada durante o encontro.
- A fila casual segue a ordem de entrada. O convite privado admite uma pessoa. A oferta requer duas confirmações em 30 segundos. Na recusa, o outro jogador casual mantém a prioridade. No vencimento, só retorna quem confirmou. Esses tempos são parâmetros de teste.
- Fora da demonstração o fluxo termina no encontro confirmado. Não certifica elegibilidade de baralhos e não afeta economia, XP ou histórico. Antes do combate, o servidor precisará validar identidade, posse e versão do baralho.
- Estado volátil por processo. Reiniciar apaga os encontros. Não usar como função distribuída ou em produção. Hospedagem estática isolada não executa o middleware. Sem provisionamento remoto.

## Verificação

- node --test server/lobby.test.mjs
- npm run build
- npm test -- tests/duels.spec.ts tests/menu.spec.ts tests/firebase.spec.ts --workers=1

## GAME-PVP-LAN-001 • duelo experimental

Na raiz do cliente com build de demonstração, execute node server/lan.mjs IP_LOCAL 4287 substituindo IP_LOCAL pelo IP privado da Ethernet. Compartilhe http://IP_LOCAL:4287/ apenas na rede doméstica confiável. HTTP sem credenciais. O servidor aceita a sub-rede /24 da interface informada. Não encaminhe a porta para a internet. Finalize o processo correspondente após o teste.

Ambos usam Explorar demonstração, PvP e um dos dois baralhos de teste. Após confirmação, a partida começa automaticamente. Selecione uma carta iluminada e uma casa própria. A partir do próximo turno, selecione uma criatura pronta e o alvo. A linha de trás tem proteção posicional. Os três valores indicam ataque, defesa e vida. O custo aparece no topo da carta. Sair encerra a sessão dos dois. Atualizar a página perde a sessão.

Modelo independente adaptado do motor Arena ccdf6b5, sem importar o Player Experience. Usa os atributos básicos das criaturas do catálogo, sem interpretar habilidades textuais. Baralhos de demonstração gerados alternando criaturas por custo e embaralhando cada metade. Vitória por eliminação ou placar de baixas no limite experimental de 15 rodadas. Não homologa regras, castelos, coeficientes ou efeitos. Sem alterações de conta.
