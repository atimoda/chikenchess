# Pátio: músicas de Exemplo, fundo por estilo e timbre do rebate

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). A jukebox, o editor de músicas e o rebate em geral estão em [songs.md](songs.md); quem pede uma fase e onde ela vale, em [note-stages.md](note-stages.md); o catálogo de aliens, em [temple.md](temple.md). Vale em todos os modos do Pátio (local e online) e para todos os players locais.

## Músicas de Exemplo (02/12, v2.22.0)

Código: `lib/pigchicken/example-songs.ts` (as faixas de cada música e o montador), entrada na biblioteca em `BUILTIN_SONGS` de `lib/pigchicken/song-library.ts`. Testes em `tests/pigchicken-songs.cases.cjs`.

- **Onde aparecem:** na grade da jukebox e da vitrola, depois do Teste das Notas, como músicas do código: todo mundo as vê, não vão para a conta, não podem ser excluídas e o Editar só salva com outro nome (Salvar como).
- **As quatro**, cada uma com o fundo do estilo de mesmo nome das zonas (batida gravada e linha de baixo):
  - **Disco da Galinha:** Disco, 120 bpm, Lá dórico (Am7 | Bm7). Baixo, Violão no contratempo, Teclado, Trompete, Palmas, Chimbal e Prato. 48 compassos, cerca de 1:40.
  - **Samba no Pátio:** Samba, 100 bpm, Ré pentatônica maior (D Bm Em A). Violão, Flauta, Trompete, Platinela e Bumbo (o surdo). 45 compassos, cerca de 1:50.
  - **Rock das Ilhas:** Rock, 140 bpm, Mi pentatônica menor (Em D A Em). Violão no riff, Baixo, Violino solando, Caixa, Bumbo e Prato. 52 compassos, cerca de 1:30.
  - **Café Jazz:** Jazz (Swing com baixo caminhando), 88 bpm, Fá maior (Gm7 C7 F F). Piano, Sax, Pizzicato e Chimbal. 40 compassos, cerca de 1:50.
- **Como são escritas:** uma faixa por instrumento, que começa num compasso e tem um padrão por compasso; as notas que se seguem viram um alien da variação daquele instrumento, com até 8 notas (um descanso maior que o da faixa começa outro). Os instrumentos se revezam: nunca há duas notas a menos de meio tempo uma da outra, então nunca chegam duas juntas. As notas são faixas do leque de sempre (duas oitavas da escala), quase sempre notas do acorde do compasso.
- **Aliens que passam:** um alien com menos de 5 notas passa voando (movimento Passante) e não encosta nela; os de 5 notas ou mais usam o movimento da variação (os que vêm até ela tiram coração se não virarem passarinho antes).
- **Músicas das contas apagadas (04/12):** a migração `supabase/migrations/202612040001_clear_pigchicken_songs.sql` apaga todas as músicas guardadas nas contas, para a jukebox começar só com as do código. Cada navegador que já tinha sincronizado uma delas a tira também na próxima sincronização; uma música que nunca foi para a conta continua no navegador onde está e sobe na próxima sincronização.
- **Dificuldade:** média, de 1,2 (Café Jazz) a 2 notas por segundo (Disco e Rock). Meta e corações são os do sequenciador que pede, como em qualquer música.

## Fundo da música por estilo (02/12, v2.22.0)

Código: `ambience` da zona da música, guardado e limpo em `normalizeSong` de `lib/pigchicken/song-library.ts` (`songStyleOf`, `withSongStyle`, `songStyleName`); `playsTempleMusic` em `lib/pigchicken/temple-music.ts`; execução em `components/pigchicken/parquinho.tsx` (a mesma função `ambience` das zonas); campo no editor em `components/pigchicken/song-editor-panel.tsx`.

- **Templo (padrão):** a música sem estilo toca o arranjo do Templo (gongo, taiko, guzheng, flauta, sinos), como sempre. Músicas salvas antes continuam assim.
- **Estilo:** com um estilo, a música toca a batida gravada, as variações dela e o baixo do estilo, exatamente como uma Zona sonora com ele, no volume Ambiente, e a grade das notas segue o microtempo da batida. O drone do Templo não toca (só o sustentado que o baixo do estilo tiver). As pausas de silêncio total também calam esse fundo.
- **Editor de músicas:** o campo **Fundo** (depois da Escala) escolhe Templo ou qualquer estilo das zonas, agrupado como no painel da zona. Escolher um estilo traz a batida, o baixo, os acordes, a progressão e o balanço dele; o tom, a escala e o bpm da música ficam, para cada nota continuar na sua faixa. Um fundo salvo que não é igual a nenhum estilo aparece como "Própria". Voltar a Templo tira o estilo.
- **Jukebox:** a linha **Fundo** mostra Templo, o nome do estilo ou Própria.

## Timbre do rebate (02/12, v2.22.0)

Código: campo `voice` de `AlienVariant` em `lib/pigchicken/alien-catalog.ts`, levado no tiro-nota como `timbre` (`lib/pigchicken/note-shots.ts`, disparo em `lib/pigchicken/note-stage.ts`), escolha da voz em `rebateNotes` de `lib/pigchicken/combat.ts`; campo no painel em `components/pigchicken/alien-catalog-panel.tsx` (grupo Rebate). Testes em `tests/pigchicken-notes.cases.cjs` e `tests/pigchicken-catalog.cases.cjs`.

- **Regra:** uma nota rebatida com um **instrumento** na mão toca a voz do instrumento, como antes. Rebatida com **arma, Taco ou asa**, toca o **Timbre do rebate** da variação do alien que a atirou; sem timbre, Sinos (o de antes). A cadeia de transformações do item continua valendo em cima (inclusive um passo que troque o timbre). Aliens de percussão (Rebate vira batida) continuam tocando o tambor, e o campo não aparece para eles.
- **Painel do catálogo:** grupo Rebate, **Timbre do rebate**: Sinos (padrão) ou qualquer voz. Variações salvas antes ficam com o timbre da variação do código de mesmo id, ou Sinos.
- **No código:** Baixo (Baixo), Flauta (Flauta), Papel (Harpa de Lira) e as novas Sax, Trompete e Violino (Lanterna), Violão e Teclado (Água-viva), Piano (Gêmeos, Piano de cauda) e Pizzicato (Mini, Violino pizzicato). Novas de percussão: Platinela (Mini), Chimbal e Prato (Tambor). As outras ficam em Sinos.
- **Online:** o rebate acontece no navegador de quem joga a fase; os outros continuam ouvindo as notas rebatidas em sinos baixinho ([note-stages.md](note-stages.md)).

## Não verificado

A qualidade musical das quatro músicas, o equilíbrio do fundo com as notas rebatidas e a jogabilidade (dificuldade, aliens na tela) não foram ouvidos nem jogados num navegador ou aparelho; os testes cobrem a estrutura (notas nas faixas, meio tempo entre notas, duração, fundo guardado e o timbre escolhido no rebate).
