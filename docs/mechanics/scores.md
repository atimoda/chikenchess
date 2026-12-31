# Partituras de NPCs

## O músico do globo

À direita do Cofre, a Chi D’Angola toca o **Prelúdio em mi bemol menor, BWV 853**, de Johann Sebastian Bach, no órgão de tubos, e seis solos no piano de cauda, incluindo o **Prelúdio em mi bemol menor, op. 16 nº 4**, de Aleksandr Scriabin. Funciona na tela inicial, em todos os modos e engines. É um NPC do globo, separado dos NPCs de conversa e movimento do editor do Pátio.

- Toque na Chi ou nos três pontos sobre a cabeça para abrir as opções. A lista mostra até três opções de uma vez, contando Aleatório. A bolinha verde indica a seleção. Para mais opções, role a lista dentro do painel. Ao reabrir, a lista traz a linha selecionada para a área visível. Toque outra vez, clique fora ou use Esc para fechar.
- **Aleatório** é o padrão. Ao entrar no globo, sorteia uma peça. Ao terminar, aguarda 12 segundos e sorteia outra, evitando a última quando há alternativa. Uma seleção fixa repete a peça depois do mesmo intervalo.
- Mudar a seleção começa a nova execução do início. Se a música estava pausada, continua pausada. Cada obra aparece com título, compositor, ano e instrumento. O móvel e seu contorno de plataforma acompanham a peça. A entrada da galinha evita o conjunto, que encolhe quando falta espaço até o portal.
- **Mostrar partitura** fecha o painel e alterna a pauta acima da cabeça, oculta de início. A pauta tem traços bege-claros e fundo transparente. As opções abrem acima dela ou ao lado em telas horizontais baixas. A partitura segue visível e rolando. O painel e a pauta ficam acima dos personagens. A linha vertical acompanha o tempo. As cabeças acendem durante cada nota, inclusive as de acordes arpejados em sequência. Um trinado destaca a nota escrita. As asas, as teclas e os tubos acompanham as alturas efetivamente executadas.
- Um toque no instrumento pausa ou continua do mesmo ponto, inclusive no intervalo. A pauta para, o destaque apaga e as asas descansam. O navegador guarda seleção, visibilidade da pauta e estado ligado/desligado. A posição vale até sair do globo.
- O som espera o primeiro clique, toque ou tecla. Esconder a aba suspende a execução até voltar. Sair do globo encerra o tocador. Dentro de uma sala do lobby, a execução prossegue em silêncio e volta a ser ouvida ao fechar. Todas as obras seguem **Ambiente** e o mudo geral.

## Biblioteca e fontes

O banco interno é versionado com o jogo. Em `data/scores/works.json` cada obra tem título, título original, compositor e datas, ano e significado da data, coleção, catálogo, número, forma, período, tonalidade, fórmula de compasso, indicação de andamento, instrumentação e referência da edição. A partitura remete à obra por `workId`. Cada parte tem um identificador próprio dentro da partitura, instrumento e notas. As duas mãos do piano pertencem à mesma parte.

- **Scriabin** compôs os Cinco Prelúdios em 1895. Transcrição própria do nº 4 completo, página impressa 10 (página 12 do PDF) da [primeira edição de M. P. Belaïeff, Leipzig, 1897, chapa 1396](https://imslp.org/wiki/5_Preludes,_Op.16_(Scriabin,_Aleksandr)#IMSLP78332), em domínio público. [Digitalização da Sibley Music Library, IMSLP 78332](https://s9.imslp.org/files/imglnks/usimg/b/b7/IMSLP78332-SIBLEY1802.1010.129d-39087012831824.pdf#page=12). O jogo sintetiza o piano. Nenhuma gravação do vídeo foi usada.
- **Bach** integra o Livro I de O Cravo Bem Temperado, manuscrito datado de 1722. Notas e escrita do [Mutopia Project 563, Davide Castellone, CC0](https://github.com/MutopiaProject/MutopiaProject/blob/0aa3694357e5ff0b18b5de7ba5e8d1506d1f6731/ftp/BachJS/BWV853/bwv853a/bwv853a.ly), edição Breitkopf & Härtel de 1866. A receita repõe o mi bemol omitido pelo MIDI no compasso 4. A fonte LilyPond foi convertida para 2.24 e adaptada à pauta contínua. O órgão usa gravações VCSL, CC0, sustentadas enquanto a tecla está baixa, com afinação 14 centésimos de semitom abaixo, tremulante de 4,3 Hz, equalização e reverberação.

Os demais solos usam transcrições CC0 do Mutopia Project de edições em domínio público. Os links e créditos individuais ficam em `works.json`.

| Piano solo | Obra | Edição |
| --- | --- | --- |
| Frédéric Chopin | Prelúdio em mi menor, op. 28 nº 4 | Peters, 1879 |
| Friedrich Burgmüller | Arabesque, op. 100 nº 2 | Collection Litolff, século XIX, sem ano exato |
| Robert Schumann | De terras e povos distantes, op. 15 nº 1 | Leichte Stücke, 1900 |
| Piotr Ilitch Tchaikovsky | Oração da manhã, op. 39 nº 1 | Schirmer, 1904 |
| Piotr Ilitch Tchaikovsky | Antiga canção francesa, op. 39 nº 16 | Schirmer, 1904 |

## Execução e leitura

- A pauta e o MIDI de Burgmüller e Schumann já incluem as repetições por extenso. As duas apojaturas de Chopin têm posições de ataque próprias. Os andamentos e as curvas de intensidade nas receitas são interpretações para o jogo. Sinais de pedal e o grupeto de Chopin aparecem na pauta, sem automação de pedal ou notas extras para o grupeto.

- Scriabin dura cerca de 49 segundos, 12 compassos em 3/4, Lento a 44 semínimas por minuto. O último grupo da melodia nos compassos 1, 2, 4, 5, 7, 8, 10 e 11 tem três figuras unidas que somam três colcheias sem numeral na impressão. Para caber no terceiro tempo, a transcrição adota uma tercina implícita 3:2 com o ritmo pontuado preservado. O MIDI já traz o encurtamento dos staccatos. A receita interpreta as intensidades de p, crescendo, mf, diminuendo, pp e ppp. O piano abaixa o abafador ao soltar cada tecla.
- Em `lib/score/score.ts`, `perform` converte a escrita em segundos. Andamento e intensidade variam linearmente entre marcas. Bach começa a 77 semínimas por minuto e alarga ao final. Arpejos sobem com até 45 ms entre notas e até 240 ms no total. Trinados começam pela nota superior, os curtos têm até quatro ataques e os longos ocupam até 60% da nota. Teclas repetidas sobem 50 ms antes da repetição. Duas vozes na mesma tecla ao mesmo tempo soam uma vez.
- `lib/score/player.ts` agenda as partes em um único relógio de áudio. `lib/score/notation.ts` interpola a posição entre as colunas gravadas pelo LilyPond. A imagem preserva claves, armadura, pausas, vozes, ligaduras, sinais de articulação, ornamentos, texto e dinâmica da fonte. As coordenadas incluem continuações de ligaduras e a apojatura de Bach no tempo de execução.

## Acrescentar uma partitura

1. Registre a obra e a edição em `data/scores/works.json`. Em `data/scores/source/`, crie `<id>.recipe.json` com `workId`, trilhas e interpretações (formato em `scripts/score-from-midi.cjs`). Forneça o MIDI ou gere-o na etapa seguinte. Para um final com pausa, especifique `bars`.
2. Use a escrita LilyPond `<id>.ly` com `strip.ily`. Rode `python3 scripts/engrave-score.py <id> <parte>` com LilyPond 2.24.3 no PATH. Isso grava SVG e coordenadas em `public/scores/`. Um bloco MIDI na fonte também gera o MIDI da receita, como em Scriabin. Para várias partes, o desenho de cada uma usa `<id>-<parte>.ly`. Os artefatos já ficam no repositório e o build não precisa de LilyPond.
3. Rode `node scripts/score-from-midi.cjs data/scores/source/<id>.recipe.json`. Registre o carregador em `lib/score/catalog.ts`, a parte e o móvel do intérprete em `lib/score/performers.ts`. Confira com `node --test tests/score.cases.cjs`.
4. O repertório do palco inclui apenas partituras com parte atribuída a cada intérprete. O globo atual desenha um único músico e oferece dois móveis de teclado. Os instrumentos sonoros ficam em `lib/score/instruments.ts`, os contornos em `lib/score/fixtures.ts` e os desenhos em `components/chicken/score-fixtures.tsx`.
