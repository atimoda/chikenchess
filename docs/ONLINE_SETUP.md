# Configuração do 1v1 casual

O frontend continua sendo uma exportação estática do Next.js. Supabase fornece Auth, Postgres, Realtime e três Edge Functions; o destino planejado para a hospedagem gratuita é Cloudflare Pages, entregando `out/`. Em 04/10, o domínio público ainda responde pela Vercel; a migração de hospedagem não foi realizada. As contas, domínio e credenciais são configurados nos painéis dos serviços. A existência dos arquivos não comprova ativação remota; o registro abaixo distingue configuração realizada de etapas pendentes.

Histórico datado de ativações e releases anteriores (04–09/10/2026): [docs/archive/ONLINE_SETUP_HISTORY.md](archive/ONLINE_SETUP_HISTORY.md).

## 1. Projeto Supabase e migração

Crie um projeto no plano Free, escolha a região e guarde a senha do banco no gerenciador de senhas. Mantenha **Data API habilitada**, **exposição automática de novas tabelas desabilitada** e **RLS automática habilitada**. A migração define explicitamente RLS e grants dos objetos ChickenChess; as credenciais do navegador não podem escrever diretamente nas tabelas oficiais.

Com o CLI Supabase disponível, execute na raiz do repositório:

```sh
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

Os kits do Criativo salvos na conta (24/10, v1.8.0) dependem de aplicar `202610240001_creative_kits.sql` com o mesmo `db push`: tabela privada `online_private.creative_kits` e RPCs `creative_kits`, `creative_kit` e `creative_kit_save`, só para contas (convidados recebem `ACCOUNT_REQUIRED`). Sem a migração, “Save kit” logado avisa que não alcançou a conta e o kit continua só no navegador.

A configuração central da galinha (01/11, v1.12.0) depende de aplicar `202611010001_chicken_config.sql` com o mesmo `db push`: tabela privada `online_private.chicken_config` (com histórico das 50 últimas versões), RPC `chicken_config` liberada para `anon` e `chicken_config_save` só para a conta admin (`ADMIN_REQUIRED` para as outras, `CONFIG_CONFLICT` quando a revisão mudou). Sem a migração, o jogo usa os padrões do código e “Salvar no game” nos Ajustes do Pátio avisa que falta a migração.

A regra de pote/divisão de ovos depende de aplicar `202610090001_match_egg_settlement.sql` ao projeto remoto com o mesmo fluxo de `db push`; sua suíte local cobre crédito único e rollback.

As migrações ficam em `supabase/migrations/`; a primeira instala a base, e `202610040002_business_conflicts.sql` corrige a resposta dos conflitos de versão. Não as execute novamente manualmente após `db push`; o histórico registra cada aplicação. Os saves completos e os backups de transferência ficam em `online_private`, que não entra nos schemas expostos pela Data API. A lista pública usa `online_public_rooms`, contendo somente ID, código, nome do criador e ocupação de salas públicas abertas com uma vaga. Convites privados usam códigos aleatórios de 128 bits.

A migração complementar `202610040003_baptism_names.sql` foi aplicada ao projeto ChickenChess em 05/10, junto da troca automática de sala. Ela acrescenta `baptismal_name` imutável, a biblioteca de 304 termos e o sorteio no primeiro perfil, preservando nomes/progresso existentes. O nome público (`display_name`) continua editável; o nome do Google é importado no primeiro cadastro ou explicitamente pelo painel, sem sobrescrever edições ao relogar. Novos cadastros remotamente já usam esse catálogo; a versão diária atual é `v1.1.0`.

Validação local dos nomes de conta em 04/10: 22 casos SQL/PGlite, 21 casos online, TypeScript, lint dos arquivos alterados e consistência da versão aprovados. A interface com sessão simulada mostrou os dois nomes no mapa/perfil, edição e importação Google preservando o nome de batismo, e `v1.0.0` visível. Essa prévia não valida OAuth real nem aplicação remota da migração; não alterou perfis pessoais.

O catálogo de kits autorizado está em `online_private.kit_catalog`, com os 60 IDs atuais. Acrescentar cidades exige migração complementar; o teste do banco compara esse catálogo com `lib/cities-data.ts`.

## 2. Auth, Google e códigos por email

Em **Authentication → URL Configuration**, configure a Site URL de produção e acrescente explicitamente os retornos de produção, preview pretendido e desenvolvimento. O app retorna à página principal e processa a sessão no cliente. Habilite **Anonymous Sign-ins**, o provedor **Email** e **Manual Linking**. Visitantes autenticados usam o papel `authenticated`, conservando sua identidade ao vincular uma conta. [Supabase: visitantes e vinculação](https://supabase.com/docs/guides/auth/auth-anonymous).

No Google Cloud, configure consentimento e uma credencial OAuth para aplicação web. Cadastre os origins do site e a URL de callback fornecida pelo painel Supabase (`https://SEU_PROJECT_REF.supabase.co/auth/v1/callback`). Coloque Client ID e Client Secret somente no provedor Google do Supabase. Depois habilite o provedor e confirme o retorno para as URLs permitidas. [Supabase: Google](https://supabase.com/docs/guides/auth/social-login/auth-google).

Para enviar um código em vez de link, ajuste o template **Magic Link** para incluir `{{ .Token }}`. O template **Change Email Address** é o e-mail de criação de conta: o primeiro login por email de um visitante vincula o endereço à própria identidade visitante, então ele dá boas-vindas junto com o código. Os HTML prontos estão em `supabase/templates/`: copie `access-code.html` para **Magic Link** (assunto `Your ChickenChess access code`) e `welcome-code.html` para **Change Email Address** (assunto `Welcome to ChickenChess: your access code`) no painel remoto (Authentication → Emails → Templates). A referência em `config.toml` prepara o stack local; não ativa o SMTP nem altera automaticamente os templates do projeto hospedado. Exemplo de corpo:

```html
<h2>ChickenChess</h2>
<p>Your sign-in code is <strong>{{ .Token }}</strong>.</p>
<p>If you did not request this code, ignore this email.</p>
```

A tela de login não pergunta se a pessoa já tem conta. **Email me a code** tenta primeiro vincular o email ao visitante com `updateUser` (conta nova, e-mail de boas-vindas, confirmação com `verifyOtp` de tipo `email_change`); se Auth responder `email_exists`, `user_already_exists` ou `identity_already_exists`, verifica que não há sala/partida ativa e envia só o código de login com `signInWithOtp` (`shouldCreateUser: false`, confirmação de tipo `email`), sem segundo clique. Depois do login o perfil visitante é integrado à conta existente. Configure código de seis dígitos, expiração curta e intervalo de reenvio compatível com Auth e SMTP. [Supabase: OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [templates](https://supabase.com/docs/guides/auth/auth-email-templates).

### Credencial Google para o projeto ChickenChess

Com o frontend publicado, use **Site URL** `https://chickenchess.com`. Em **Redirect URLs**, cadastre `https://chickenchess.com/`, `https://chickenchess.com/?authCallback=1`, os mesmos dois retornos com `www` se esse host for utilizado e `http://localhost:3000/**` para desenvolvimento. O código já envia o retorno da origem atual com `?authCallback=1`; ele precisa estar permitido, inclusive nos testes locais. A Site URL de produção também é o fallback para erros OAuth sem o marcador. Não use `supabase config push` com o arquivo local para corrigir apenas URLs: o stack local conserva localhost e não contém toda a configuração remota de Google/SMTP. [Supabase: retornos Auth](https://supabase.com/docs/guides/auth/redirect-urls).

Um visitante usa `linkIdentity` para salvar a mesma identidade em uma conta nova. Se o Google já pertence a outra conta, o callback preserva `identity_already_exists`, guarda internamente que a conta existe e pede novo clique em **Continue with Google**, que usa `signInWithOAuth`. O retry passa novamente pelo bloqueio de sala/partida ativa antes de trocar de conta; depois do login o perfil visitante é integrado automaticamente. Cancelar/fechar a janela ou um erro diferente não seleciona esse retry nem transfere progresso. A credencial visitante fica somente em memória e os backups de perfil continuam isolados por identidade.

Validação do tratamento inicial em 04/10: 29 casos online (oito de callback/Auth), TypeScript, lint dos arquivos alterados, dois casos de consistência da versão e build estático de produção aprovados. A tela local abriu o login, ignorou mensagem sem popup ativo e conservou os 43 ovos visíveis ao fechar; `v1.0.0` foi conferida na interface. Esses checks não autenticaram uma conta Google nem substituem o teste humano em produção após salvar os retornos e publicar o novo código.

No Google Auth Platform, configure o app **ChickenChess**, Audience **External** e seu email como contato/usuário de teste enquanto estiver em Testing. Em Data Access, configure somente `openid`, `userinfo.email` e `userinfo.profile`. Em **Clients → Create client**, escolha **Web application** e o nome **ChickenChess Web**. Origens autorizadas: `http://localhost:3000` e `https://chickenchess.com`; acrescente `https://www.chickenchess.com` somente se esse host for utilizado. Retorno autorizado:

```text
https://arqjqjopihtsubpvuccj.supabase.co/auth/v1/callback
```

A opção “This client will be used by an AI-powered agent” permanece desmarcada: o cliente é usado pelos jogadores no site. Copie Client ID e Client Secret diretamente para **Supabase → Authentication → Sign In / Providers → Google**, habilite e salve. O segredo não pertence ao frontend, Git ou chat. Teste cadastro que mantém o UUID visitante e login numa identidade já existente com escolha de save. [Supabase: configuração Google](https://supabase.com/docs/guides/auth/social-login/auth-google), [Google: cliente web](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred).

### Nome e domínio na tela de consentimento

No plano Free, o callback continua em `arqjqjopihtsubpvuccj.supabase.co`. Configure nome **ChickenChess**, logo e links reais do produto em **Google Auth Platform → Branding**, solicite **Verify Branding** e, após aprovação, **Publish branding** para melhorar o nome apresentado pelo Google; alterar o nome do projeto Supabase não muda o hostname. A verificação de marca tem seus próprios requisitos de site/domínio e pode levar alguns dias. [Google: marca OAuth](https://support.google.com/cloud/answer/15549049).

Uma URL como `auth.chickenchess.com` exige o add-on Custom Domain do Supabase em plano pago: US$ 10/mês por projeto/domínio além do Pro, cuja base é US$ 25/mês (valores consultados em 04/10/2026; extras dependem do uso). O hostname próprio passa a ser o callback anunciado por Auth e exige atualizar também a credencial Google. Vanity subdomain (`chickenchess.supabase.co`, sujeito à disponibilidade) é experimental e também exige plano pago, incluído no Pro conforme a tabela de preços. Essas opções não foram ativadas; a estreia continua no Free. [Supabase: domínios](https://supabase.com/docs/guides/platform/custom-domains), [preços](https://supabase.com/pricing).

### Páginas públicas para Google Branding

Contato público: `hello@chickenchess.com`. Páginas em inglês implementadas com rotas estáticas e links no About da home/login:

- Application home page: `https://chickenchess.com/`
- Application privacy policy link: `https://chickenchess.com/privacy-policy`
- Application terms of service link: `https://chickenchess.com/terms-of-service`

Os documentos são acessíveis sem login e sem conexão com Supabase; os links ficam no popup About e no login e abrem outra aba para preservar perfil e login. Os textos identificam o projeto ChickenChess como responsável, descrevem os dados realmente usados e oferecem pedidos de exclusão por email. O HTML exportado deve ser publicado no domínio e os dois links precisam responder publicamente antes de preencher/submeter o Branding. URL local não serve para essa verificação. Após o deploy de 04/10, ambas as URLs foram abertas publicamente e mostram os documentos corretos sem login. O app usa `metadataBase` e canonicals nesse domínio. [Google: requisitos de marca e páginas públicas](https://support.google.com/cloud/answer/13464321).

Validação local de 04/10: exportação estática com os dois documentos completos e links na home sem JavaScript, build/TypeScript/lint aprovados, cinco casos de filtro de analytics/consistência de versão aprovados. Navegador confirmou índice/âncoras, leitura mobile sem overflow, zoom permitido nos documentos e abertura pelo login em nova aba mantendo popup e email digitado. A versão visível permanece `v1.0.0`, na mesma entrada diária. Refinamento posterior moveu os links para About, preservando o popup ao abrir os documentos e oferecendo scroll em telas baixas. Hover de online/Amigos foi comparado ao Modo Criativo no navegador, incluindo a prioridade de borda do tema escuro; TypeScript, lint e consistência da versão aprovados.

## 3. Brevo, remetente e DNS

DNS público conferido em 04/10: `chickenchess.com` usa os nameservers `celeste.ns.cloudflare.com` e `razvan.ns.cloudflare.com`, embora o email seja Hostinger. O configurador automático do Brevo foi usado pelo responsável pelo projeto. A consulta pública confirmou o TXT Brevo code, os CNAMEs `brevo1._domainkey` → `b1.chickenchess-com.dkim.brevo.com` e `brevo2._domainkey` → `b2.chickenchess-com.dkim.brevo.com`, e um único DMARC `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com`. SPF Hostinger e MX existentes foram preservados. Nenhuma edição DNS foi realizada por este checkout. Presença dos registros não confirma aprovação do remetente, ativação transacional ou SMTP no Supabase; confirme esses estados no Brevo antes do teste de email.

O usuário confirmou o status **Authenticated** do domínio no Brevo em 04/10. O usuário informou inserir a SMTP key no Password do Supabase, usar o SMTP login do Brevo e salvar/ativar o SMTP. Entrega real e templates remotos ainda não foram confirmados; credenciais não foram lidas ou alteradas por este checkout.

No Brevo, configure o remetente e autentique seu domínio. Copie para o provedor DNS exatamente os registros exibidos pelo painel (Brevo code, DKIM e DMARC); conserve a configuração de email existente e verifique registros já presentes antes de editar. Aguarde a validação no painel. Os valores dependem do domínio e da conta: este repositório não fornece registros DNS prontos. [Brevo: autenticação do domínio](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC).

Abra [SMTP do projeto ChickenChess](https://supabase.com/dashboard/project/arqjqjopihtsubpvuccj/auth/smtp), em Authentication → Email → SMTP Settings, e habilite **Enable custom SMTP**. Use:

| Campo | Valor |
| --- | --- |
| Sender email | `hello@chickenchess.com` (cadastrar também como remetente no Brevo) |
| Sender name | `ChickenChess` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | O **SMTP login** exibido na conta Brevo |
| Password | Uma **SMTP key** gerada no Brevo |
| Minimum interval between emails, se exibido | `60` segundos |

Em [Brevo → SMTP](https://app.brevo.com/settings/keys/smtp), copie o SMTP login e gere uma chave com nome `ChickenChess Auth`. O login pode ser um endereço gerado `[ID]@smtp-brevo.com`; não substitua pelo remetente ou suponha que seja o email de acesso à conta. A senha é a chave SMTP, não a chave da API ou a senha da conta. Esses valores ficam somente nos painéis, fora do código e do chat. Cadastre nome ChickenChess/endereço hello@chickenchess.com em Senders se ainda não existir. Salve o SMTP no Supabase e aplique o HTML `supabase/templates/access-code.html` em **Magic Link** e **Change Email Address**, para receber códigos nos dois fluxos usados pelo app. Confirme ativação transacional e teste envio/recebimento real antes de disponibilizar email publicamente. Configurar DNS não configura SMTP ou templates. [Brevo: SMTP](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP), [Supabase: SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

## 4. Functions e Realtime

Os handlers TypeScript importam bundles do mesmo domínio/validação usados pelo frontend. Recompile-os depois de alterar regras ou schemas:

```sh
node scripts/build-online.mjs
npx supabase functions deploy match-command
npx supabase functions deploy piece-params
npx supabase functions deploy profile-transfer
npx supabase functions deploy invite-email
```

**E-mail de convite (21/12/2026).** A Function `invite-email` avisa por e-mail o amigo que não viu um convite. Ela usa a API transacional da Brevo: em Brevo → SMTP & API → **API keys**, gere uma chave (não é a SMTP key) e grave-a como segredo `BREVO_API_KEY` das Functions, junto de `INVITE_EMAIL_FROM` (remetente cadastrado em Senders, por padrão `ChickenChess <hello@chickenchess.com>`) e `SITE_URL` (o endereço público do site). Sem a chave, a Function responde `EMAIL_NOT_CONFIGURED` e só o aviso na tela continua. Ela depende da migração `202612210001_invite_email.sql`.

**Atualização de 23/12/2026 (v2.37.2), já aplicada e publicada no projeto ChickenChess.** Migração `202612230001_kit_catalog_and_private_lobbies.sql` (24 cidades que faltavam no catálogo de kits online; lobbies privados expiram após 7 dias ociosos) e Functions `match-command` (preço do tom pelo kit do servidor), `piece-params` (bundle de 26 MB reduzido a menos de 200 KB, sem os kits) e `invite-email` (confere a resposta do provedor). A `202612200004_example_layouts.sql` foi cancelada: consta como aplicada no projeto remoto sem ter sido executada, para manter o layout salvo da Sala de armas e instrumentos.

**Segunda atualização de 23/12/2026 (v2.37.2).** Migração `202612230002_observers_and_visitor_transfer.sql` (criar outro lobby só libera a vaga no anterior, que continua aberto enquanto houver alguém nele; partida contra o bot acompanha o visitante na transferência) e Functions `match-command` (bot do lobby) e `invite-email` (texto do e-mail), publicadas depois do merge.

**Kits oficiais no banco (24/12/2026, v2.39.0).** Migração `202612240001_city_kits.sql` (tabelas `online_private.city_kits` e `city_kits_history`; RPCs `city_kits` para todos, `city_kit_save` só admin e `city_kit_context` só para as Functions) e Functions `match-command` e `piece-params`, que leem do banco o tom e as seções do kit salvo e só usam as tabelas do build para cidades nunca salvas. A `202612240002_game_defaults_reactions.sql` acrescenta a parte `reactions` (regras globais de Estados e Eventos) aos padrões do game. Salvar um kit pelo Save DB não exige `build:online` nem publicar Functions.

Em 05/10, `match-command` foi recompilada, validada com Deno e republicada no projeto ChickenChess para confirmar mudanças de Tom/Escala/Harmonia feitas por qualquer participante. `board-music` usa o estado JSON/versionamento existente; não há nova migração, tabela ou configuração a preencher. Campos ausentes herdam o kit do criador da sala, e clientes anteriores continuam compatíveis. O frontend atualizado precisa de novo deploy para exibir os dropdowns e a apresentação compartilhada.

Os arquivos `domain.js` e `params.js` são saídas geradas do build. O build das Functions usa os textos de origem e exclui os catálogos de idiomas do navegador do pacote publicado. O código durável fica em `lib/online/` e nos handlers; não edite os bundles manualmente. O Supabase disponibiliza `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` dentro das Functions. A service role fica exclusivamente no backend. [Supabase: segredos das Functions](https://supabase.com/docs/guides/functions/secrets).

Configure o segredo **ONLINE_ALLOWED_ORIGINS** com origins exatos separados por vírgula, por exemplo `https://SEU_SITE.pages.dev,https://SEU_DOMINIO`. Para desenvolvimento, inclua `http://localhost:3000`. Use o painel Edge Functions ou um arquivo local ignorado pelo Git passado a `supabase secrets set --env-file`; não use curingas de origem.

`verify_jwt=false` no `config.toml` permite que o handler valide a sessão com `Auth.getUser`, inclusive projetos com chaves de assinatura assimétricas. Todas as Functions exigem um Bearer válido e derivam a autoria da identidade retornada por Auth. Nenhuma aceita a identidade enviada pelo cliente como autoria oficial. [Supabase: autenticação das Functions](https://supabase.com/docs/guides/functions/auth).

Em **Realtime Settings**, conserve **Allow public access** para os canais de notificações Postgres Changes do diretório/lobby; a leitura de cada tabela continua protegida por RLS. Os canais de Presence `match:UUID` usam explicitamente `private:true` e políticas de `realtime.messages` permitem somente Presence aos participantes da partida. Broadcast do navegador não é autorizado como comando de jogo. Presence é apenas um indicador de conexão e não decide vitória. [Supabase: canais privados](https://supabase.com/docs/guides/realtime/authorization).

As migrações publicam somente:

| Tabela | Leitura e uso |
| --- | --- |
| `online_public_rooms` | Diretório mínimo, acessível a usuários autenticados |
| `online_rooms` | Mudanças do lobby, somente participantes, filtro `id` |
| `online_match_updates` | `match_id`, versão do jogo e revisão musical; somente participantes |
| `online_running_game_updates` | Revisão das partidas em andamento, somente o dono, filtro `user_id`; disponível após a migração de 09/10 |
| `online_social_updates` | Revisão da lista de amigos, somente o dono, filtro `user_id` |
| `online_profiles` | Identidade e estatísticas mínimas autorizadas |

O cliente aguarda a confirmação da inscrição Postgres Changes (`postgres_changes_options.wait=true`) antes de indicar conexão pronta e recupera o estado após a inscrição/reconexão. Ao receber uma notificação, recupera o estado pelas RPCs. Estados de xadrez, parâmetros MIDI completos, receipts de comando e remoções de participantes/amizades não são publicados globalmente. Realtime DELETE tem limitações de filtragem/RLS, por isso o lobby anuncia alterações atualizando a sala e amizades usam revisões individuais. [Supabase: Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).

## 5. Frontend: Vercel atual e Cloudflare Pages opcional

### Configuração na Vercel

Em Project → Settings → Environment Variables, cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os mesmos valores públicos do `.env.local`. A URL do projeto é `https://arqjqjopihtsubpvuccj.supabase.co`; a chave deve ser a Publishable Key desse projeto, nunca uma credencial SMTP/secret/service role. Selecione **Production**, e **Preview** se esses deployments também usarem online. Salve e faça um novo **Redeploy** em Deployments; só atualizar os campos não modifica o JavaScript já publicado. O gerenciador/lockfile está configurado em `vercel.json`. [Vercel: variáveis por ambiente e deployment](https://vercel.com/docs/environment-variables).

A mensagem “O modo online ainda não foi configurado” é disparada no cliente quando faltam URL HTTP(S) válida e chave pública no build. Não é um erro de SMTP ou banco; o guard roda antes de chamar Supabase. `.env.local` é configuração da máquina local e não acompanha o Git/deploy. Depois do redeploy, teste o diretório e confira os retornos em Authentication → URL Configuration: Site URL de produção `https://chickenchess.com`, callbacks explícitos de produção e localhost que realmente serão usados.

### Cloudflare Pages

Para usar o destino opcional planejado, configure no ambiente de build do Pages:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICAVEL
```

O cliente também aceita `NEXT_PUBLIC_SUPABASE_ANON_KEY` para projetos com a chave anon legada. Essas chaves são públicas; nunca configure `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`. Mudanças em variáveis `NEXT_PUBLIC_*` exigem novo build do site.

Conecte o repositório ao Cloudflare Pages Free, use o comando `npm run build` e a pasta de saída `out`. O prebuild gera automaticamente o Worker JavaScript de avaliação com poderes; o asset gerado deve estar em `out/engine/powered-analysis.js`. A configuração Next já usa `output:'export'` e imagens sem otimizador de servidor. Registre a URL definitiva em Auth e em `ONLINE_ALLOWED_ORIGINS`, além de previews que você pretende utilizar. [Cloudflare: Next estático no Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/).

## Contratos operacionais

- `online_profile(p_local_profile?,p_display_name?,p_expected_user_id?)` importa o perfil local somente ao criar o save daquela identidade. Chamadas seguintes não somam saldos nem repetem o presente. Quando informado, o ID esperado precisa corresponder à sessão autenticada; o provider captura e envia esse ID para importar, ler e editar o nome. Nomes têm 1–40 caracteres, sem caracteres de controle; email nunca entra nas projeções públicas.
- `online_sync_profile(p_expected_updated_at,p_profile,p_expected_user_id)` sincroniza o progresso da campanha com substituição autenticada e CAS. Exige o ID da identidade capturado antes da chamada e o timestamp da última versão confirmada; `FORBIDDEN_IDENTITY` recusa uma troca de sessão durante a operação, inclusive se timestamps coincidirem; `PROFILE_CONFLICT` conserva o estado remoto. O cliente deve guardar sua proposta local para recuperação antes de recarregar a nuvem. Reenvio com conteúdo já confirmado retorna o mesmo perfil. O timestamp novo é monotônico. Conflito de versão usa SQLSTATE `PT409` para retornar HTTP 409 imediatamente; não é um erro de serialização do Postgres a ser repetido.
- A campanha existente e sua importação/sincronização confiam no save local; isso permite conservar progresso offline. O 1v1 casual não constitui uma economia competitiva ou prova de análise Stockfish feita por servidor. Os comandos online validam turno, regras e débitos da partida; não aceitam gravação direta de resultado ou estado pelo navegador.
- `online_room` aceita `get/create/join/leave/kit/ready`. `get` sem código recupera o lobby atual ou `null`; `leave` retorna `null`. Uma sala tem no máximo duas pessoas. `join` em outro lobby libera a vaga antiga atomicamente; falhas mantêm a anterior e partida ativa bloqueia a troca. Trocar kit retira a própria prontidão; entrada/saída retira prontidão. Se o host sai do lobby aberto, o participante restante torna-se host; a última saída fecha a sala. Sair durante partida ativa exige primeiro confirmar desistência ou resultado.
- Ambos Ready criam uma única partida, sob lock da sala, com cores sorteadas na entrada. O kit do host estabelece o contexto musical comum; cada equipe usa sua seleção. Revanche conserva contexto e cidades, inverte cores e começa com presets e economia novos; alterações musicais daquela partida não são copiadas.
- `match-command` recebe `{matchId,commandId,expectedVersion,command}`. Os receipts guardam somente ID, revisão aceita e ID de revanche, evitando uma cópia crescente do histórico para cada ação. O mesmo ID recupera a confirmação antes de reavaliar regras e devolve o snapshot autorizado atual; reutilizar o ID para conteúdo diferente falha. `VERSION_CONFLICT` exige recuperar o estado e decidir uma nova intenção, sem reenviar o mesmo lance com versão alterada automaticamente.
- Resultado é final. A liquidação credita uma vez ao vencedor a soma dos saldos restantes das duas equipes em ovos, essa soma mais seus próprios coletados em pontos e uma vitória; não conquista cidade da campanha. Undo/Redo operam durante a partida ativa. Empate divide a soma entre ambas as contas (excedente para pretas em total ímpar), acrescenta a parcela e os próprios coletados aos pontos, sem vitória/conquista. Uma revanche aceita cria exatamente uma nova partida.
- `online_piece_params(p_match_id, p_known?)` recupera a versão musical compartilhada; com `p_known` (`{piece_id: revision}` já recebidos) devolve só peças novas ou alteradas, e o cliente mescla com as que já tem. `online_running_games(p_known?)` funciona igual com `{match_id: updated_at}`: omite `actions` das partidas inalteradas. Sem `p_known`, as duas devolvem tudo, como antes. `online_match_context(p_match_id)` dá à Function `piece-params` só a cidade de contexto, sem ler a partida inteira. Tudo isso vem de `202610210002_reduce_egress.sql`, criado para reduzir o egress do plano Free; ao reconectar o Realtime (comum em aba de partida esquecida em segundo plano), o cliente lê só os contadores de `online_match_updates` e baixa partida ou peças apenas se eles mudaram, e o heartbeat do Realtime roda num Web Worker (`realtime.worker`) para a aba não cair e reconectar sem parar; ao salvar uma peça, a Function devolve só `{piece_id, revision}` e o autor envia ao oponente, por Broadcast no tópico privado `match:<id>` (políticas de `202610210003_piece_patch_broadcast.sql`), apenas os parâmetros alterados desde a revisão anterior; o oponente aplica sobre a revisão que já tem e, se faltar alguma, lê a peça salva. A leitura das peças após o aviso de `params_revision` espera 1,5 s para o Broadcast chegar antes; `202610210004_scalable_room_directory.sql` faz `online_rooms()` devolver no máximo as 50 salas mais novas com `room_id` e `created_at`, e o globo aplica cada linha recebida do Realtime na própria lista em vez de reler o diretório; a limpeza de lobbies ociosos roda no máximo uma vez por minuto (`online_private.maintenance_runs`), na primeira leitura do diretório depois desse intervalo; `piece-params` recebe `{matchId,pieceId,instrument,effects?}` e valida os schemas musicais, bancos MIDI e IDs de seção do contexto comum antes de gravar somente a equipe do autor. `202611040001_reduce_egress_patio_config.sql` estende o mesmo princípio à configuração da galinha (`chicken_config(p_known_revision?)`, lida anonimamente por todo visitante do globo) e aos Pátios (`patio_lobby_get(p_id, p_known_revision?)`, `patio_default(p_known_id?, p_known_revision?)`): com a revisão que o navegador já tem, o servidor omite `config`/`layout`; sem o argumento, devolve tudo. Revisão musical não avança versão do xadrez. Omitir `effects` conserva efeitos existentes ou usa defaults na primeira gravação.
- `online_friends` aceita `list/request/accept/reject/cancel/remove`. Somente o destinatário aceita; pedidos inversos conservam o pedido pendente. Relações usam um par UUID único; remover ou recusar não revela dados a terceiros.
- `profile-transfer` exige a sessão permanente atual e `{sourceAccessToken,choice:'source'|'target'}` de um visitante autenticado. As duas sessões são verificadas. A escolha conserva um save inteiro, sem soma e com backups privados; o destino conserva ID/nome/código, relações são migradas sem aceite automático e a origem é aposentada. `ACTIVE_MATCH`, `ACTIVE_ROOM` ou `HISTORY_CONFLICT` recusam a transferência, preservando ambos os saves.

## Desenvolvimento e validação

O gerenciador do projeto é npm, com `package-lock.json` como único lockfile. Ao acrescentar dependências, use `npm install` e comite manifesto e lockfile juntos. `vercel.json` fixa `npm ci` na instalação e `npm run build` na compilação. O lockfile antigo do pnpm foi removido após o erro `ERR_PNPM_OUTDATED_LOCKFILE` na Vercel; não use instalação sem lockfile congelado para contornar divergências.

Validação da correção de instalação de 04/10: `npm ci` em diretório limpo instalou as dependências; o build com diretório separado do dev concluiu a compilação e exportação estática. TypeScript e consistência da versão diária aprovados, mantendo `v1.0.0`. O deploy remoto precisa receber o commit com a remoção de `pnpm-lock.yaml` e o novo `vercel.json`; repetir o commit anterior conserva a falha.

O Worker de avaliação é gerado por `npm run build:powered-analysis`; `npm run dev`/`build` executam essa etapa automaticamente. Se alterar suas fontes durante um servidor dev já aberto, execute novamente a geração.

Com Docker e CLI instalados, `npx supabase start` inicia o stack local; `npx supabase db reset` recria o banco **local** a partir das migrações. Copie `supabase/edge.env.example` para `supabase/.env.local`, preencha com valores locais e execute `npx supabase functions serve --env-file supabase/.env.local`. Os arquivos `.env` são ignorados pelo Git.

A suíte SQL também pode executar em PostgreSQL WASM, sem Docker, instalando PGlite fora do repositório:

```sh
npm install --prefix /tmp/chicken-online-db-test --no-audit --no-fund @electric-sql/pglite@0.3.14
ONLINE_TEST_MODULES=/tmp/chicken-online-db-test node --test supabase/tests/database.test.cjs
```

Os 43 casos executam todas as migrações em ordem, grants, RLS, importação/CAS/identidade esperada, salas e expiração após 30 minutos sem atividade, versões/idempotência, autor musical, liquidação, revanche, amigos, transferência, catálogo/imutabilidade de nomes de batismo, edição/importação Google e políticas de Presence. Auth e Realtime são stubs nesse teste. PGlite usa uma conexão; estes casos não comprovam a corrida de duas conexões Postgres nem entrega WebSocket hospedada.

Após recompilar os bundles, valide os handlers com Deno e a aplicação com seus checks:

```sh
deno check --config supabase/functions/deno.json supabase/functions/match-command/index.ts supabase/functions/piece-params/index.ts supabase/functions/profile-transfer/index.ts
npm run typecheck
npm run test:music
```

Antes de abrir a beta, valide no projeto configurado com pelo menos três contas: isolamento de perfis e salas privadas; três tentativas simultâneas de ocupar uma sala; Ready concorrente e repetido; comandos duplicados e com versão antiga; recompensa exatamente uma vez; transferência e vínculo Google/email; refresh/reconexão; permissões de parâmetros e Presence, inclusive a tentativa de uma terceira conta acessar o canal privado. Confira envio SMTP e origem dos callbacks em produção. Testes de padrões e SQL não aprovam qualidade musical ou desempenho em aparelhos físicos. Meça invocações, mensagens, conexões e envios de email da beta antes de dimensionar o uso dos planos gratuitos.


Validação da apresentação comum — 05/10, v1.0.1: 244 testes musicais (incluindo os dois de versão), 51 online, TypeScript, lint dos módulos compartilhados, controles online e testes novos, além da exportação estática, aprovados. A campanha conserva os erros de lint preexistentes; a extração não acrescentou novos. No navegador, campanha e online mostraram o mesmo retângulo de tabuleiro, fonte do título, posições/tamanhos dos poderes e rodapé em 1280×850; widgets usam o mesmo arraste/conexões. Telas de 320/390 px conservaram largura, coluna única e controles sem sobreposição; a conexão à casa selecionada também foi conferida na orientação preta. Duas identidades em um simulador local com as migrações reais/PGlite e Realtime de teste receberam Tom/Escala/Harmonia, recuperaram os valores ao recarregar e mantiveram o Mixer local. O lance pendente conservou 45% de opacidade/destino até a confirmação. Sem erros JavaScript observados nesses cenários. Isso não substitui uma nova partida entre aparelhos reais em produção nem avaliação subjetiva/desempenho do áudio. O CLI confirmou o deploy remoto de `match-command`; os testes de navegador não usam dados pessoais do projeto hospedado.
