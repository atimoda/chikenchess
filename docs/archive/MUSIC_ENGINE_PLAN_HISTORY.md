# Histórico de entregas do plano musical

Extraído de `docs/music/MUSIC_ENGINE_PLAN.md` em 20/12/2026. A agenda/arquitetura ativa continua em [MUSIC_ENGINE_PLAN.md](../music/MUSIC_ENGINE_PLAN.md).

## Entrega de 02/10 — MIDI-only e arranjo global

Instrumentos passam a ter 1–8 piano rolls explícitos obrigatórios. Foram retirados os painéis de receitas/código editável, forma/variações avançadas, Groove compartilhado e automações, além dos módulos `automation.ts`, `grooves.ts` e `pattern-library.ts`. Fonte sonora, comportamento Pulso/Frase/Sustentado, efeitos, mapeamentos e escolha fixa de variação permanecem; a participação por peça agora referencia a forma global. Os presets Düsseldorf original e Mouth Breather continuam disponíveis em MIDI. Strudel continua executando os loops e gerando o código equivalente para inspeção/exportação; simplificar a edição não troca a engine.

LPF ganha range de 20–20000 Hz com L por repetição do loop, S por entrada de seção e N por ataque; novos controles usam N e limites iguais fixam o corte. A regra de filtro tem autoridade temporária sobre o range no snapshot e sua saída restaura a base. Prioridades e gestos completos estão em `GAME_MECHANICS.md`.

O reset único autorizado da primeira etapa MIDI v5 usou `resetLegacyMusicStorage()` para descartar as chaves musicais `chickenchess:creative:v1`, `chickenchess:creative:v1:kits` e `chickenchess:city-kit:v1:*`, com marcador `chickenchess:music:midi-v5`. Perfil e progresso permaneceram intactos. A etapa v6 mantém as chaves `chickenchess:creative:v5` e `chickenchess:creative:v5:kits` e migra os kits pelo parser, sem novo reset ou exclusão. Imports antigos conservam rolls explícitos ou usam defaults; somente a antiga forma numérica ponderada é convertida quando necessário, sem restaurar frases nem o runtime textual. As menções anteriores à preservação automática de kits descrevem entregas históricas, não o reset MIDI v5.

O budget de importação aumenta de 150.000 para 2.000.000 caracteres de JSON para acomodar presets MIDI formatados, sem ampliar os limites de oito rolls e 128 notas por roll. A primeira reprodução com Drive ou supersaw aguarda `initAudio`/AudioWorklets; essa prontidão cobre Düsseldorf original sem acrescentar espera às notas manuais secas que não exigem esses processadores.

O arranjo global visual foi implementado: schema 7 salva 1–24 seções com ID estável, nome, duração compartilhada e percurso harmônico opcional; cada peça referencia esses IDs para banco MIDI, presença, transposição e reinício. O editor global cria/remove/reordena e renomeia seções, enquanto o painel da peça oferece somente suas atribuições. Pins e regras substituem somente o banco MIDI, preservando o restante do arranjo. A harmonia segue o compasso local da seção no ataque, independentemente da duração/fase do banco; compilador e exportação usam `harmonic-pattern.ts`. Migração v5 → v6 usa a primeira performance temporizada como forma comum e preserva as atribuições por índice, com fallback limitado à forma numérica antiga ou A de quatro pulsos. Comportamento, limites, retorno/cancelamento e prioridades estão em `GAME_MECHANICS.md`. Escuta crítica e medição em aparelho físico continuam separadas da validação de padrões.

Refinamento de 02/10 já implementado: a timeline global marca a próxima seção por clique para entrar ao fim da atual, reordena por arraste e edita em popup por duplo clique. O progresso fica dentro da seção em execução. Kit Harmony usa os percursos salvos; outros planos suspendem sua execução e desabilitam sua edição sem apagar graus. A migração v6 → v7 diferencia essa escolha de um override persistido. Os gestos de cancelamento, limites, regras pendentes e rampas durante transições de seção estão em `GAME_MECHANICS.md`, não na agenda futura.

## Entrega de 01/10 — seis cenas, gravações e ranges

Implementados naquela entrega: seis cenas nos 46 presets, percursos harmônicos E/F nos 45 perfis de piano roll, três bancos gravados novos, afinação/URLs corrigidas e ranges de Drive/Reverb/Swing por loop. Comportamento atual e prioridades ficam em `GAME_MECHANICS.md`; evidência e reprodução em `docs/MUSIC_KIT_REVIEW.md`. Na revisão de 01/10, os kits antigos eram preservados pela migração local; o reset MIDI-only de 02/10 substitui essa política para o armazenamento antigo.

Gate ainda pendente: escuta crítica das formas completas, confronto de identidade de estilo, balanço com formações pequenas/completas e aparelho físico. Renderizações e testes não fecham esse gate. Prioridades de fontes futuras: guitarra rock com amp/palm-mute, aço/acordeão mais expressivos, instrumentos regionais autênticos e articulação/legato para sopros/cordas. Não ampliar automaticamente todos os ranges: swing e drive excessivos podem descaracterizar o estilo.

## Harmonic songbook (hoje Blues, Jazz & Rock) — histórico

Os kits atuais da campanha foram recompostos em 12/11/2026; ver `docs/mechanics/kit-blues-jazz-rock.md`. O texto abaixo descreve a rodada original.

Dez novas fases cobrem I–V–IV, I–V–vi–IV, vi–IV–I–V, I–vi–IV–V, vi–IV–ii–V, ii7–V7–Imaj7, I–IV–vi–V, iii7–VI7–ii7–V7, IV–I–V e I–IV–V. Cada fase associa uma cidade/época, motivo original, kit de 16 partes e referência de estilo. Os dois planos de jazz executam tétrades reais; os demais continuam com tríades. A segunda entrada vi–IV–I–V da lista de origem foi interpretada como vi–IV–ii–V pelo exemplo Am–F–Dm–G e por ampliar o repertório.

Próxima validação musical: escuta A/B de cada kit com 4, 8 e 16 peças, verificação de registro, balanço e transições harmônicas em aparelho físico. Ajustar arranjo e articulação antes de acrescentar mais progressões ou vozes. As referências de canções são inspirações de linguagem e contexto; a composição do jogo não reproduz melodias gravadas.

## Entrega de 16/09 — composição e comparação

Infotips compactas, piano roll alinhado em todas as linhas, seções próprias com durações assimétricas/pausas/transposições, slides por nota e distorção entregues. Estudo Mouth Breather preserva o material temporal/melódico do script com timbres locais aproximados. As 14 fases receberam arranjos próprios; ao trocar um preset, o kit anterior passa à biblioteca local sem vínculo com a cidade. `MUSIC_STYLE_REFERENCES.md` registra referências, datas, diferenças e limitações. Esta revisão substitui os defaults sorteados; o gerador permanece como ferramenta de experimentação.

Próxima etapa: escutar e comparar as formações pequenas/completas em um aparelho físico, medindo densidade e custo dos quatro buses de efeitos. Os centros harmônicos, tríades, duas progressões com tétrades e condução curta já estão implementados; extensões adicionais e preparação de cadência dependem de escuta A/B. Ajustar ganho, registro, espaços de resposta e articulação dos kits entregues antes de adicionar camadas. Samples acústicos mais expressivos e suporte a legato verdadeiro exigem outra rodada de desenho e validação.

### Histórico: primeira curadoria musical de Düsseldorf

Registro da bancada anterior à simplificação MIDI-only. As receitas, máscaras, grooves, automações e schema v4 descritos neste ciclo não fazem parte do comportamento atual; seus módulos foram eliminados em v0.11.0. Fonte sonora, feedback, o estudo Düsseldorf e a curadoria por escuta continuam, agora sobre rolls explícitos. O registro abaixo preserva os objetivos e as decisões daquela entrega.

Os trechos Strudel recebidos formam o corpus de referência. Cada trecho é descrito pelo papel que cumpre (groove, baixo, harmonia, melodia ou textura), separado em componentes reaproveitáveis e comparado no Modo Criativo. As construções que a engine ainda não representa geram requisitos concretos para o modelo, em vez de adicionarmos abstrações sem referência sonora.

O resultado desse ciclo será um kit eletrônico de referência com algumas formações testáveis, métricas simples de densidade/headroom e uma lista pequena de capacidades faltantes — por exemplo progressões harmônicas ou variação determinística. Só então ligaremos estados táticos mais complexos à música, para que esses estados transformem um arranjo que já soa bem em repouso.

As referências recebidas foram triadas em `STRUDEL_REFERENCE_CATALOG.md`. Naquela bancada, nove adaptações iniciais de “Death By Elliptical Eye”, “Bennington” e “Bonespurs” estavam em `lib/music/pattern-library.ts` e podiam ser aplicadas a qualquer peça no inspetor. O módulo e esse fluxo de aplicação foram retirados em 02/10/2026, na v0.11.0.

A formação daquele ciclo, `Düsseldorf · Electro 01`, expandiu a primeira `Elliptical Lab` para todas as 16 peças brancas no Criativo, com os instrumentos correspondentes espelhados nas pretas. A timeline A/B/C/B tinha quatro ciclos por seção; a notação foi corrigida para `[0@4 1@4 2@4 1@4]/16`, pois a anterior alongava a forma por um fator de 16. Naquele editor, máscaras eram editáveis, mas o preset permitia ouvir cada voz ativa sem esperar uma entrada longa, inclusive a rainha. O preset permanece no catálogo MIDI; máscaras editáveis não existem na versão atual.

Os quatro incrementos daquela entrega (registro histórico, anterior a 02/10):

1. **Fontes independentes das peças:** banco local `Chicken Electro · 01`, com 13 samples originais CC0, articulações e opção de seguir a escala. Rei com bumbo e peão com sino melódico foram verificados com o compilador Strudel real e no Criativo.
2. **Automações:** ganho, filtro, pan, reverb e delay aceitam padrões por seção ou curvas seno/rampa. O editor valida limites antes de aplicar; valores são lidos a cada ataque. Modulação contínua de uma nota sustentada e transposição em padrão ficam para outra etapa.
3. **Grooves compartilhados:** trilhas de ritmo e acentos coordenadas pela timeline, atribuíveis a qualquer peça. O editor cria grooves/trilhas e altera uma trilha para todas as vozes vinculadas. A execução usa `struct` e `pickRestart`, sem exigir `pickOut` nem atrelar a distribuição a peões.
4. **Feedback musical:** seção, compasso, pulso, notas/pausas e valores executados; distingue peça inativa, pausa do transporte, solo, carregamento e máscara. Os dados vêm dos padrões compilados e do relógio de áudio.

O JSON v4 conservava fontes, grooves e automações. **Salvar kit da fase** fazia a próxima partida usar a configuração editada, guardada neste navegador. **Düsseldorf original · samples** permitia comparar o preset novo sem sobrescrever automaticamente um kit salvo. Na primeira etapa de 02/10, o schema 5 substituiu esse contrato e o reset único descartou o armazenamento musical antigo; fonte sonora, salvamento e o preset original continuam disponíveis sobre MIDI. Banco oficial, contas e sincronização entre dispositivos continuam futuros.

**Próximo passo:** ouvir este preset no Criativo e na fase em formações pequenas e completas, ajustar balanço, densidade e respostas entre as vozes, e medir um celular físico. Depois de aprovar essa base sonora, experimentar progressão harmônica global e transformações de frase por movimento; estados táticos avançados vêm depois dessa comparação.
