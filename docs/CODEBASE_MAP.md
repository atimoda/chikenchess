# Mapa de trabalho do ChickenChess

Leia esta página para localizar a área; depois abra só o mapa da área e os módulos da linha do pedido. Mecânica atual: índice `GAME_MECHANICS.md` + o arquivo do assunto em `docs/mechanics/`. Agenda futura: `docs/music/MUSIC_ENGINE_PLAN.md`. Referências musicais em `docs/music/`, somente quando o assunto exigir.

## Áreas

| Área | Mapa | Pastas principais |
| --- | --- | --- |
| Motor musical, kits oficiais, perfis por cidade, samples, Strudel | [music.md](codebase/music.md) | `lib/music/`, `data/music/`, `scripts/` (geradores) |
| Criativo: bancada, salvar/importar kits, knobs | [creative.md](codebase/creative.md) | `components/creative-studio.tsx`, `components/creative/`, `lib/music/creative.ts` |
| Partida: tabuleiro, widgets, cartas e poderes, bots e análise, globo, campanhas, progresso, efeitos sonoros | [match.md](codebase/match.md) | `components/chess-game.tsx`, `hooks/`, `lib/chess-*.ts`, `components/world-map.tsx` |
| Galinha, Vestiário, jogadores locais, movimento, controles, itens e combate | [patio-characters.md](codebase/patio-characters.md) | `lib/chicken/`, `components/chicken/`, `lib/pigchicken/` |
| Pátio / PigChicKen: cenário, online, Templo, editor, músicas | [patio.md](codebase/patio.md) | `lib/chicken/`, `lib/pigchicken/`, `components/chicken/`, `components/pigchicken/` |
| Fases da campanha no Pátio (playgrounds das cidades, Casa de ópera) | [patio-campaign.md](codebase/patio-campaign.md) | `lib/campaign-playgrounds.ts`, `lib/pigchicken/playground-*.ts`, `lib/pigchicken/opera*.ts`, `components/pigchicken/opera/` |
| Cutscenes da campanha (tocador, “A entrega”, trilha gravada) | [cutscenes.md](mechanics/cutscenes.md) | `lib/cutscene/`, `components/cutscene/`, `app/cutscene/`, `scripts/cutscene-sound/` |
| Pátio: tempo correndo, chuva, vento, furacão, raios e efeitos sobre todo o áudio | [patio-weather.md](codebase/patio-weather.md) | `lib/pigchicken/weather*.ts`, `lib/audio-bus.ts` |
| Pátio: escalas dos instrumentos, Cordas soltas, vozes, instrumentos fixos (Harpa, Bateria, Clavemusicum), Próxima variação e tambores das armas | [patio-instruments.md](codebase/patio-instruments.md) | `lib/pigchicken/instrument-scales.ts`, `strings-play.ts`, `drum-kit.ts`, `synth.ts` |
| Pátio: instrumentos de corda dedilhada (Balalaika, Harpejji, Violão: braço, afinações, som gravado, recarga abafada) | [patio-strings.md](codebase/patio-strings.md) | `lib/pigchicken/guitar.ts`, `harpejji.ts`, `guitar-play.ts`, `balalaika.ts` |
| Pátio: Grade de blocos e rodada do Campo minado (gangorra, bombas, Filhote) | [patio-mine-grid.md](codebase/patio-mine-grid.md) | `lib/pigchicken/mine-*.ts`, `components/pigchicken/mine-*.ts(x)` |
| Pátio: layout, Modo editor e elementos inseridos (casas, chãos, árvores, Baú, Gongo, lousa, salvar/abrir) | [patio-editor.md](codebase/patio-editor.md) | `lib/pigchicken/layout*.ts`, `components/pigchicken/patio-editor.tsx` |
| Partituras de músicas clássicas tocadas por NPCs | [mechanics/scores.md](mechanics/scores.md) | `lib/score/`, `data/scores/`, `public/scores/`, `scripts/engrave-score.py`, `components/chicken/{globe-performer.tsx,use-stage-music.ts,scrolling-score.tsx}` |
| Símbolos de teclas, botões do gamepad e mouse (fonte PromptFont) no painel Controles e nas lousas | [mechanics/input-glyphs.md](mechanics/input-glyphs.md) | `lib/input-glyphs.ts`, `components/ui/input-glyph.tsx`, `lib/fonts/promptfont/`, `hooks/use-pad-style.ts` |
| Navegação da interface pelo gamepad (todas as telas): foco espacial, Jogo/Interface, atributos `data-pad-*` | [mechanics/gamepad-ui.md](mechanics/gamepad-ui.md) | `lib/ui-pad-nav.ts` (puro), `components/pad-nav.tsx` (driver e `usePadEvents`) |
| Idiomas: textos traduzidos (`t`, `msg`, `useT`), catálogos e seletor | [i18n.md](codebase/i18n.md) | `lib/i18n.ts`, `lib/locales/`, `scripts/i18n-build.mjs` |
| Online 1v1, contas, backend Supabase, admin, páginas públicas, instalação e deploy | [online-and-site.md](codebase/online-and-site.md) | `components/online/`, `lib/online/`, `supabase/`, `app/` |
| Testar no computador a main com todos os PRs em aberto (`npm run teste-local`) | [teste-local.md](codebase/teste-local.md) | `scripts/teste-local.mjs`, `scripts/teste-local/` |

## Desenho do Pátio

`components/pigchicken/parquinho.tsx` monta o canvas, o laço e a entrada. O desenho fica em `components/pigchicken/draw/` (um arquivo por grupo: mundo, aliens e alvos, golpe e efeitos, itens, interface) além de `note-stage-draw.ts` e `temple-draw.ts`. Para mudar o visual de algo, abra só o arquivo de desenho correspondente. O que se repete muito ou se move em quantidade (zumbis e gente da horda, plateia da Ópera, aliens comuns, sangue, penas), os bonecos e o cenário inteiro são desenhados em WebGL por `draw/gl/`, com o desenho 2D de reserva: como funciona, como acrescentar algo e a página de medição em [render-lab.md](codebase/render-lab.md).

## Verificação com pouco ruído

- Tipos: `npm run typecheck`.
- Uma área: `node --test tests/music/<dominio>.cases.cjs`; nomes e cobertura em `tests/README.md`.
- Integração musical: `npm run test:music` (agrega os mesmos testes, sem duplicar registro).
- Lint: `npx eslint <arquivos-ts-ou-tsx-alterados>`.
- Navegador somente para mudanças de interface/gesto/integração de áudio que os testes não verificam. Confirme que a porta pertence a este checkout: já houve outra cópia do projeto na porta 3003. Não reinicie nem altere um servidor de outro checkout por engano.
- Depois de passar, repita somente diante de novas mudanças relevantes ou falhas. Guarde logs grandes fora do contexto; retorne resumo e trechos de erro necessários. `scripts/benchmark-mobile-audio.cjs` audita densidade de notas/efeitos e custo de query em Node; limites e retorno do Redmi estão em `docs/archive/CPU_OPTIMIZATION.md`, sem equivaler a medição DSP no celular.

## Política de manutenção

Cada módulo tem uma responsabilidade, não um limite artificial de linhas. Extraia quando duas funcionalidades exigem contextos distintos; evite uma camada extra só para encaminhar argumentos. Perfis descrevem dados; a implementação comum continua em `styled-kits.ts`. Não abra scores `.strudel` gerados ou WAVs para localizar lógica: use o gerador/fonte. Regras de leitura mínima e delegação econômica ficam em `AGENTS.md`.

## Custo de execução

Primeira rodada implementada e medida em `docs/archive/CPU_OPTIMIZATION.md`; benchmarks em `scripts/benchmark-{drag,rolls}.cjs`. Próximas investigações com medições: montagem/atualização dos painéis, consultas do monitor, recompilação por edição, agendamento/áudio e globo. Não alterar comportamento musical junto de uma simples movimentação de código.

Ainda há arquivos grandes fora desta extração (`chess-game.tsx`, `world-map.tsx`, `globe-component.tsx` e engine nativa). Separá-los deve acompanhar uma responsabilidade concreta a alterar; quantidade de arquivos, por si só, não mede eficiência.

Os desenhos das peças usados no tabuleiro e na prévia de instrumentos do lobby ficam em `lib/chess-piece-svg.ts`; `chessground-board.tsx` mantém a reexportação para consumidores existentes.
