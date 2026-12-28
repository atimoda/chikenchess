# Testes por domínio

Checklists manuais históricos de navegador foram arquivados em [docs/archive/tests-checklists.md](../docs/archive/tests-checklists.md). Leia o arquivo morto somente ao executar QA manual específico.

## Comandos principais

| Domínio | Comando | Cobertura |
| --- | --- | --- |
| Música e partida | `npm run test:music` | Agrega `tests/music/*.cases.cjs` (relatório TAP: `node --test --test-reporter=tap tests/music.test.cjs`) |
| PigChicKen / Pátio | `npm run test:pigchicken` | Lista completa em `package.json` (`scripts.test:pigchicken`) |
| Online 1v1 | `npm run test:online` | Domínio 1v1, perfil, params, OAuth/auth, lobby, lance pendente, convites, presença |
| Servidor do Pátio | `cd server && npm test` | `auth.test.mjs`, `room.test.mjs`, `rules.test.mjs` |
| SQL / Supabase (PGlite) | `node --test supabase/tests/*.test.cjs` | `chess-ranking`, `database`, `game-defaults`, `invites`, `patio-visits`, `presence` |
| Idiomas (i18n) | `npm run test:i18n` | Roda `scripts/i18n-build.mjs --check` e cobre interpolação/fallback nos 8 idiomas |
| Admin local | `npm run test:admin` | Permissão, catálogos, snapshots SQL, gravação atômica (`npm run admin:check` antes do build) |
| Build online (Functions) | `npm run build:online` | Bundles das Edge Functions |
| Tipos | `npm run typecheck` | `tsc --noEmit` |
| Comando de teste local | `npm run test:teste-local` | Junção dos PRs, conflitos, mudanças sem commit e reconstrução da branch, em repositórios temporários |

## Testes avulsos (`node --test ...`)

Não incluídos em `test:pigchicken` / `test:online`:

- `tests/chicken-touch.cases.cjs` — controles de toque, binds, gamepad, ímãs, caminhada lenta
- `tests/pigchicken-fireworks.cases.cjs` — fogos de artifício
- `tests/pigchicken-horde-aliens.cases.cjs` — configurações da horda do botão Aliens
- `tests/pigchicken-playground.cases.cjs` — brinquedos do Parquinho
- `tests/pigchicken-sky-power.cases.cjs` — céu, postes/torres, fios e espanto
- `tests/recording.cases.cjs` — gravação local de vídeo
- `tests/site.cases.cjs` — filtro de URLs e métricas agregadas das páginas públicas

## `tests/music/` (uma área: `node --test tests/music/<arquivo>`)

| Arquivo | Responsabilidade |
| --- | --- |
| `model.cases.cjs` | Identidade, movimentos, captura, ativação, graus e pausa |
| `creative-match.cases.cjs` | Formatos/orientações, Worker, turnos, regras e perfis |
| `creative.cases.cjs` | Schema 7, MIDI, chance de tocar, limites e migração v1–v4 |
| `arrangement.cases.cjs` | Forma global, fronteiras, migrações v5/v6, fila de seção e harmonia |
| `patterns.cases.cjs` | Compilação MIDI, `degradeBy`, seções, Solo, swing, samples e exportação |
| `ranges.cases.cjs` | Valores fixos e ranges L/S/N, LPF, sorteios por ataque e seis cenas |
| `kits.cases.cjs` | Cidades, bancos Opus/AAC, kits oficiais, migrações e persistência |
| `runtime.cases.cjs` | Monitor, buses, transporte, worklets, cancelamento e notas manuais |
| `reactions.cases.cjs` | Cheque, eventos, regras globais/overrides e prioridade de harmonia |
| `transport.cases.cjs` | Mixer por equipe, fine pitch, BPM/compasso, rampas e filas |
| `meter.cases.cjs` | Onze compassos, BPM, agrupamentos e kits rítmicos |
| `pigchicken-groove.cases.cjs` | Barra de música: ganhos, perdas, Refrão e online |
| `pigchicken-button-chain.cases.cjs` | Botões encadeados, vitória da horda, notas da horda e a fase Subida das Ilhas |
| `editor.cases.cjs` | Duração, atribuições, progressões, Euclid, arpejador, slides e pan |
| `sound-design.cases.cjs` | Filtro/LFO/vibrato, FM/supersaw, delay, sidechain e fills/rolls |
| `dynamics.cases.cjs` | Tensão, seca de capturas, roques, virada, penduradas e rampas |
| `globe.cases.cjs` | Voo, grid polar, pins, direção do gesto e compensação do popup |
| `evaluation.cases.cjs` | Match log, Best/Worst, UCI, memória por posição e Stockfish Lite |
| `opponent-timer.cases.cjs` | Pausa/retomada da IA, Undo/Redo e perfis do `ChessBot` |
| `powers.cases.cjs` | Freeze, Shield, Worker, legalidade e integração musical |
| `progression.cases.cjs` | Migração, recompensas, saldo/bônus e pote da partida |
| `optimization.cases.cjs` | Equivalência de lanes/acordes, cache e reverb compartilhado |
| `studies.cases.cjs` | Estudo Mouth Breather e equivalência da exportação |
| `online-kit.cases.cjs` | Composição por cor, seções em contexto comum e kits de origem |
| `section-params.cases.cjs` | Parâmetros por seção/nota, limites e prioridade sobre ranges |
| `quality.cases.cjs` | Qualidade musical / validações auxiliares |
| `release.cases.cjs` | Sincronia package/lockfile/RELEASE_LABEL/`CHANGELOG[0]` e 1 entrada por data |

Testes de padrões não substituem escuta musical nem medição de desempenho em aparelho físico.
