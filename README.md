# Tharis Doom TCG — cliente Beta

React e TypeScript. A interface de acesso antecede o menu. Jogo, perfil, recursos e recompensas continuam demonstrativos. O Preview da Vercel usa a conta Firebase do gerenciador.

## Firebase do gerenciador

Em VERCEL_ENV=preview, scripts/assets.py obtém a configuração Web pública do gerenciador no commit ce1084510468f11044c26690d11cc06e8dafe23c e verifica SHA-256. Só a cópia de build recebe esse modo. Não versionar o arquivo gerado. Em ambiente local e CI o padrão é demo.

A sessão por aba segue identity-v1/session.mjs. Após login por e-mail ou restauração, o cliente recarrega o usuário, exige e-mail verificado, renova o token e lê apenas identityProfiles/{uid}. Exige legacyId igual ao UID e role player, collaborator ou admin. O nome vem da conta ou perfil. Nenhum privilégio de administração é concedido. Não há escrita de perfil. As regras do Firestore continuam responsáveis por autorização. Cada site exige sua própria entrada.

## Alternativa futura com Supabase

O arquivo público `public/identity.json` seleciona o modo de acesso. A versão de demonstração usa `{"mode":"demo"}`, desativa os campos de credenciais e só oferece exploração local. Uma configuração ausente ou inválida bloqueia a entrada.

Quando houver autorização para conectar o projeto comum do Supabase, fornecer no build do ambiente correspondente um arquivo com o formato abaixo, substituindo os exemplos pelos valores públicos do projeto. Manter a versão de demonstração separada.

```json
{
  "mode": "supabase",
  "url": "https://REFERENCIA.supabase.co",
  "publishableKey": "sb_publishable_EXEMPLO"
}
```

Usar apenas chave publicável. Nunca incluir senha, token pessoal, chave secreta ou service_role. Todos os sites devem apontar para o mesmo projeto e vincular o jogador pelo ID do usuário autenticado. E-mail e nome de exibição podem mudar. Cada origem mantém a própria sessão. Entrar automaticamente em outro domínio exigirá um fluxo de SSO separado.

O SDK Supabase valida a identidade com getUser ao iniciar ou renovar a sessão. O comando Sair desta conta usa escopo local. A tela de acesso controla a apresentação. APIs futuras devem validar a identidade e as permissões no servidor e proteger dados por RLS antes de expor dados reais. Cadastro, recuperação e migração de contas ficam para a integração do serviço central.

## Validação

Executar `npm ci`, `python scripts/assets.py`, `npm run build` e `npm test` com Chromium. Os testes de identidade simulam o provedor sem cadastro ou credenciais reais. Para homologação, validar o Preview com uma conta autorizada, revisar permissões e confirmar que os demais módulos usam o mesmo identificador. Exigir revisão independente e homologação. Sem publicação em produção.
