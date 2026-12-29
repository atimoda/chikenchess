# Partituras: músicas escritas tocadas por NPCs

Uma partitura é uma peça escrita, dividida em partes, uma por instrumento. Um NPC sentado a um instrumento toca uma das partes. Hoje há uma peça, no chão do globo.

## O organista do globo

- À direita do Cofre, uma Chi D'Angola sentada num banco toca um órgão de tubos pequeno: o **Prelúdio em mi bemol menor, BWV 853**, de Bach, com as notas originais, em pouco mais de três minutos. Depois de 12 s de silêncio, a peça recomeça.
- É só música de fundo: quem joga ouve. O NPC não conversa, não anda e não leva golpes.
- As asas descem nas teclas (a da frente toca as notas agudas; a de trás, as graves) e os tubos acendem com as notas que estão soando.
- Clicar ou tocar no órgão para a música: os tubos apagam e as asas descansam. Outro clique continua de onde parou. A escolha fica guardada no navegador.
- O órgão é uma plataforma com o contorno do desenho (`outline` em `lib/score/fixtures.ts`): dá para subir nele e andar pela madeira de cima, que desce na diagonal. A entrada da galinha evita cair em cima do conjunto.
- O navegador só permite som depois do primeiro clique, toque ou tecla. A música começa aí.
- Com a página escondida (outra aba), a música para e continua de onde estava na volta. Ao sair do globo, ela para.
- Dentro de uma sala do lobby, onde se ouvem as notas dos kits, a música fica muda e volta ao fechar.
- O volume é o **Ambiente** do mixer do Pátio, e o mudo geral também vale para ela.
- Entre o Cofre e o portal, o conjunto diminui quando falta espaço (celular e tablet em pé).

Vale no globo, na tela inicial. Não existe no Pátio nem nas partidas.

## O som

O órgão usa gravações de um órgão de verdade, de uso livre (VCSL, CC0), com sustentação enquanto a tecla está baixa. Afinação (14 centésimos de semitom abaixo), tremulante (4,3 vezes por segundo), equilíbrio de graves e agudos e eco foram ajustados por medição para se aproximar do vídeo de referência do pedido. Nada do vídeo é usado no jogo.

## Como a partitura é tocada

`perform` (`lib/score/score.ts`) transforma a escrita em notas com hora e duração:

- **Andamento**: linha reta entre as marcas; o Prelúdio vai a 77 semínimas por minuto e alarga nos últimos compassos.
- **Acorde arpejado** (`rolls`): da nota mais grave à mais aguda, com 45 ms entre elas e no máximo 0,24 s no total.
- **Trinado** (`trills`): começa pela nota de cima. O curto (`prall`) tem até quatro notas; o longo (`trill`) ocupa até 60% da nota.
- **Tecla repetida**: sobe 50 ms antes de tocar de novo. Duas vozes na mesma tecla ao mesmo tempo são uma nota só.
- **Dinâmica** (`dynamics`): intensidade de 0 a 1, em linha reta entre as marcas.

## Acrescentar uma música

1. Ponha o MIDI (de uso livre) e uma receita `<id>.recipe.json` em `data/scores/source/`. A receita diz a trilha e o instrumento de cada parte, o andamento, e o que o MIDI não traz: arpejos, trinados e notas que faltem. O formato está no topo de `scripts/score-from-midi.cjs`.
2. Rode `node scripts/score-from-midi.cjs data/scores/source/<id>.recipe.json`. Ele confere a peça e escreve `data/scores/<id>.json`.
3. Acrescente a peça em `lib/score/catalog.ts`.
4. Diga quem toca em `lib/score/performers.ts`: um NPC por parte. As partes de um mesmo palco tocam juntas, no mesmo relógio.

Os instrumentos disponíveis estão em `lib/score/instruments.ts`: órgão, piano de cauda, harpa, violino, flauta, oboé, clarinete, fagote e trompa. Um novo é uma linha ali, com gravações próprias ou com qualquer voz dos instrumentos do Pátio. O móvel onde o NPC senta (`lib/score/fixtures.ts` e `components/chicken/score-fixtures.tsx`) existe só para o órgão, e o globo desenha só o primeiro NPC do palco: outra peça com mais instrumentos precisa do desenho de cada um e do lugar deles no chão.

## Fonte do Prelúdio

Notas do Mutopia Project (peça 563, domínio público), da edição Breitkopf & Härtel de 1866, conferidas nota a nota com outra transcrição. O MIDI não traz um mi bemol do compasso 4 que está na partitura; a receita o repõe.
