# Teste local com todos os PRs

Parte do [mapa de trabalho](../CODEBASE_MAP.md). `npm run teste-local` junta a main e todos os PRs em aberto na branch `local/todos-prs` e abre o jogo em `http://localhost:3000/patio`. É só para teste no computador: nada é enviado ao GitHub nem entra na main.

| Comando | Efeito |
| --- | --- |
| `npm run teste-local` | Atualiza e abre. Sem novidade nos PRs, só abre |
| `npm run teste-local -- --sem 399,400` | Deixa esses PRs fora desta vez |
| `npm run teste-local -- --guardar` | Guarda num `git stash` as mudanças que não estão em um commit, e segue |
| `npm run teste-local -- --so-juntar` | Junta sem ligar o jogo |
| `npm run teste-local -- --do-zero` | Descarta uma junção pela metade e refaz a branch a partir da main |
| `npm run teste-local -- --porta 3005` | Usa outra porta |
| `npm run teste-local -- --parar` | Desliga o jogo |

Código: `scripts/teste-local.mjs` (fluxo), `scripts/teste-local/resolve.mjs` (conflitos que ele resolve), `scripts/teste-local/server.mjs` (servidor). Testes: `npm run test:teste-local`.

## O que ele garante

- **A pasta e o jogo aberto só mudam no fim.** A junção acontece em um worktree separado, `.artifacts/teste-local`, e passa pela checagem TypeScript antes de a pasta trocar de versão. Conflito ou erro de código deixa tudo como estava.
- **Mudanças sem commit:** se a pasta tiver alguma, ele para antes de trocar de versão e lista os arquivos. Arquivos que o git ainda não acompanha ficam onde estão.
- **Servidor:** ele reaproveita o da própria pasta e reinicia se a página não abrir. Se a porta for de outra pasta ou de outro programa, para sem mexer nele. O log fica em `dev.log`, e o servidor continua ligado depois que o comando termina.
- **Forks ficam de fora,** porque são código de outra pessoa.
- Ele não roda as suítes de teste.

## Conflitos

Ele resolve sozinho o que não muda o jogo: `lib/locales/generated/` (refeito por `i18n:build`), número da versão, changelog, `.md` e a lista de testes do `package.json`. No changelog, se juntar os dois lados quebrar o arquivo, fica só um: na versão de teste podem faltar novidades de algum PR.

No resto, sai com código 2 e mostra o PR, os arquivos e com quem cada um conflita. Para resolver:

1. Abra `.artifacts/teste-local`, onde a junção ficou aberta, e resolva os arquivos listados mantendo os dois comportamentos.
2. Rode `npm run teste-local` de novo. Arquivo sem marcas de conflito conta como resolvido, e ele continua dali.
3. Num erro de código, corrija na mesma pasta e rode de novo.

Não faça a correção em `local/todos-prs`: ela não chega aos PRs. Se o conflito for de um PR com a main, o certo é atualizar esse PR.

## Como a branch se mantém

Cada PR entra como um merge chamado `Teste local: PR N`. Na vez seguinte entram só os commits novos. Se um PR só puxou a main e isso conflita com a junção que já existe, ela é mantida, porque já tem as mesmas mudanças; um ajuste feito dentro desse merge do PR não entra (use `--do-zero`). Ele refaz a branch a partir da main quando um PR foi fechado, reescrito ou entrou por squash, ou quando os commits novos não encaixam. Antes disso, aprende com o `git rerere` as resoluções já feitas e repete a ordem dos PRs, para o mesmo conflito não precisar ser resolvido de novo. A branch anterior fica em `local/todos-prs-anterior`; um ajuste feito à mão fora de um conflito não volta sozinho.
