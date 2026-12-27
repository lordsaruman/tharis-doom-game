# PROFILE-003 · Game Client

Acesso pelo retrato na sessão autenticada. O modo demo não acessa dados. O perfil usa apenas o cadastro próprio e os campos da coleção, decks e carteira. As abas sem fornecedor exibem indisponibilidade. Brasões são decorativos. Matriz original SHA-256 6bdccd6218e2983700429e6603d10a610c0f492247c527b55935fd31e34f554f.

## Ativação futura N3

Somente após revisão das permissões Firestore e dos contratos, playerProgressionV1 no arquivo público de configuração habilita leitura de player_progression/{uid}. O documento deve ter uid igual ao proprietário. Exigir no servidor autenticação verificada e leitura individual pelo titular. Bloquear listagem e escritas de cliente, inclusive subcoleções. Validar no emulador contra o conjunto completo de regras antes de habilitar. Nenhuma regra implantada.

server/progression.mjs é módulo exclusivo do servidor, fora do bundle. Injetar Firebase Admin Auth, Firestore, relógio, UID proprietário configurado no servidor e adaptadores confiáveis. Não expor parâmetros de configuração ao jogador. creator verifica o UID e registra a tentativa antes de retornar o estado das fontes. Painel web e endpoints ainda não publicados. Cada resolve lê o evento canônico pelo ID dentro da transação, valida procedência e elegibilidade e rejeita compra, staff e sandbox. Uma definição usa id estável, type, source, goal e cosmetic opcional. Projeções por jogador, xp_events e reward_claims atômicos. Sem definição ou fonte ativa. Curva experimental. Revisar integração real de cada fonte antes de ativação.

Validar com node --test server/progression.test.mjs, npm run build e npm test. O teste do motor serializa transações em memória. Os testes de navegador simulam Firebase. Não comprovam permissões do ambiente real.
## N3 · Firebase e Painel do Criador · 26/12/2026

Esta revisão substitui o plano de leitura direta e de painel acima. O retrato abre o perfil. Somente o titular confirmado pelo servidor recebe a opção Painel do Criador. Cada abertura exige nova autorização e auditoria persistida. O painel lista as versões das 12 fontes, todas inativas. Não concede vantagens, XP ou permissões. A API aceita apenas POST /api/profile com action profile ou creator, sem UID, valores ou eventos enviados pelo navegador.

A função verifica o token Firebase com revogação, e-mail e vínculo identityProfiles/{uid} no banco padrão somente para leitura. A progressão e admin_audit_log usam exclusivamente o banco nomeado profile-preview. A regra server/profile-preview.rules destina-se somente a esse banco isolado. Não a aplicar no banco padrão. O painel falha fechado se a auditoria falhar.

Ativação restrita ao Preview da Vercel. Exige banco isolado e políticas revisadas, identidade de serviço do servidor via Application Default Credentials com privilégios mínimos (verificação Firebase Auth, leitura da identidade, leitura de progressão e gravação da auditoria), PROFILE_IDENTITY_PROJECT igual ao projeto de identidade, PROFILE_OWNER_UID verificado pelo responsável e PROFILE_N3=1 no build e runtime. Sem UID configurado nenhum papel libera o painel. Não colocar segredos no cliente. Nenhum provisionamento ou alteração de permissões acompanha este commit.

Para testes usar Firestore Emulator com projeto demo-profile, regras server/profile-preview.rules e FIRESTORE_EMULATOR_HOST em 127.0.0.1 com a porta local. Executar node --test server/firebase.test.mjs server/progression.test.mjs. O teste usa Auth simulado e Firestore emulado. O adaptador de concorrência só existe no teste e concede zero XP.
