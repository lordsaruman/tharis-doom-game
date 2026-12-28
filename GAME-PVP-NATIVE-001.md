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

## GAME-PVP-PREP-001 • preparação local com convidado

Na worktree local do cliente, com a árvore do gerenciador no diretório pai, use npm run build -- --outDir dist-prepared e node server/lan.mjs IP_LOCAL 4290 --account --prepared. Substitua IP_LOCAL pelo IPv4 privado da Ethernet. O processo serve a demonstração de convidado na porta 4290 e o cliente com login apenas em http://127.0.0.1:4291/. Use o primeiro endereço só em rede doméstica confiável. O segundo lê a configuração Web pública do commit verificado do gerenciador e usa a autenticação Firebase do cliente. Não publique o servidor em rede externa.

Em PvP, use Preparar baralho para selecionar criaturas por quantidade ou Completar para acrescentar uma cópia de cada criatura compatível ainda ausente. A conta usa o inventário carregado no perfil. O convidado recebe uma cópia de teste de cada criatura. O rascunho dura até sair da conta ou recarregar a página. Não grava no gerenciador.

Na prévia, a seleção personalizada substitui os baralhos de exemplo. Ao entrar na fila ou sala, o navegador envia ao processo local apenas os IDs e quantidades escolhidos, além dos dados temporários do encontro. O adversário não recebe a lista privada. O servidor valida catálogo, quantidades positivas e compatibilidade de facção e alinhamento. A limitação por posse é local, não autoritativa. As identidades do duelo são temporárias, sem concessão de permissões ou recompensas. O link antigo de demonstração usa uma instância separada.
