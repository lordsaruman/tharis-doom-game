# PROFILE-003 · Game Client

Acesso pelo retrato na sessão autenticada. O modo demo não acessa dados. O perfil usa apenas o cadastro próprio e os campos da coleção, decks e carteira. As abas sem fornecedor exibem indisponibilidade. Brasões são decorativos. Matriz original SHA-256 6bdccd6218e2983700429e6603d10a610c0f492247c527b55935fd31e34f554f.

## Ativação futura N3

Somente após revisão das permissões Firestore e dos contratos, playerProgressionV1 no arquivo público de configuração habilita leitura de player_progression/{uid}. O documento deve ter uid igual ao proprietário. Exigir no servidor autenticação verificada e leitura individual pelo titular. Bloquear listagem e escritas de cliente, inclusive subcoleções. Validar no emulador contra o conjunto completo de regras antes de habilitar. Nenhuma regra implantada.

server/progression.mjs é módulo exclusivo do servidor, fora do bundle. Injetar Firebase Admin Auth, Firestore, relógio, UID proprietário configurado no servidor e adaptadores confiáveis. Não expor parâmetros de configuração ao jogador. creator verifica o UID e registra a tentativa antes de retornar o estado das fontes. Painel web e endpoints ainda não publicados. Cada resolve lê o evento canônico pelo ID dentro da transação, valida procedência e elegibilidade e rejeita compra, staff e sandbox. Uma definição usa id estável, type, source, goal e cosmetic opcional. Projeções por jogador, xp_events e reward_claims atômicos. Sem definição ou fonte ativa. Curva experimental. Revisar integração real de cada fonte antes de ativação.

Validar com node --test server/progression.test.mjs, npm run build e npm test. O teste do motor serializa transações em memória. Os testes de navegador simulam Firebase. Não comprovam permissões do ambiente real.
