# Encontros nativos do cliente

Para testar, rode npm run dev e abra o mesmo endereço em dois navegadores. Na demonstração, entre em PvP e selecione um baralho em cada navegador. Escolha Buscar duelo nos dois ou crie uma sala e digite o código no segundo. Confirme nos dois. Use Cancelar ou Voltar para liberar a sessão.

A prévia compilada também pode ser servida por npx --no-install vite preview depois de npm run build. Os dois jogadores precisam usar o mesmo processo. O middleware de server/lobby.mjs atende POST /api/duels no cliente. Não há importação, redirecionamento nem serviço compartilhado com Player Experience. O PvE continua local e não participa da fila.

## Contrato de teste

- Cada entrada no salão gera uma identidade temporária e anônima. Não equivale à autenticação de uma conta. A saída do salão libera a sessão. Ao recarregar, presenças abandonadas expiram em até 45 segundos, com limpeza na próxima operação.
- A seleção usa a posição original do baralho do perfil. Os dois nomes da demonstração são marcadores de teste. A lista de cartas, o inventário e a identidade do perfil não são enviados ao salão. A escolha é bloqueada durante o encontro.
- A fila casual segue a ordem de entrada. O convite privado admite uma pessoa. A oferta requer duas confirmações em 30 segundos. Na recusa, o outro jogador casual mantém a prioridade. No vencimento, só retorna quem confirmou. Esses tempos são parâmetros de teste.
- O fluxo termina no encontro confirmado. Não certifica elegibilidade de baralhos, não inicia combate e não afeta economia, XP ou histórico. Antes do combate, o servidor precisará validar identidade, posse e versão do baralho.
- Estado volátil por processo. Reiniciar apaga os encontros. Não usar como função distribuída ou em produção. Hospedagem estática isolada não executa o middleware. Sem provisionamento remoto.

## Verificação

- node --test server/lobby.test.mjs
- npm run build
- npm test -- tests/duels.spec.ts tests/menu.spec.ts tests/firebase.spec.ts --workers=1
