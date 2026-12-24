# Pátio: intervalos, afastamento e delay das notas simultâneas

Parte do [índice de mecânica](../../../GAME_MECHANICS.md) e das [escalas dos instrumentos](instrument-scales.md). Código: regras puras em `lib/pigchicken/chord-intervals.ts` (`intervalSemis`, `intervalChord`, `intervalName`); números `int2`, `int3`, `int4`, `noteFan` e `strum` em `lib/pigchicken/items.ts` e em `STANCE_PARAMS` (`stance-dynamics.ts`); som e voo em `lib/pigchicken/combat.ts` (`chordNotes`, `shoot`, `stepPicks`). Testes em `tests/pigchicken-chord-intervals.cases.cjs`.

(24/12, v2.39.0) Vale em todo instrumento, em todo modo e player local, quando ele toca mais de uma nota simultânea. Tudo fica em Itens → Música (o valor do item) e em Itens → Dinâmica pelo estado (o valor de cada estado), com o Reverter para o padrão de sempre.

## Intervalos

- **2ª, 3ª e 4ª nota** (`int2` a `int4`): o intervalo de cada nota sobre a nota da mira, de segunda a duas oitavas acima, ou de segunda a oitava abaixo. Cada campo só aparece quando o item ou algum estado toca aquele número de notas.
- **No tom:** o intervalo é contado em graus da escala de sete notas dos acordes da zona. A terça sai maior ou menor conforme o tom, e a quinta da sensível sai diminuta. Se a nota da mira está fora do tom, valem os intervalos maiores com a sétima menor.
- **Automático (acorde)** (0, o padrão do item): a próxima nota do acorde que o instrumento já tocava ali (o do Violão, o do Harpejji, os furos vizinhos da Gaita, o Bordão da Balalaika). Com tudo em Automático nada muda nas notas.
- A nota da mira é sempre a primeira. Uma nota que passaria do braço do Violão ou do Harpejji muda de oitava até caber, sem repetir uma que já soa.
- O desenho da escala no Violão e no Harpejji acende as casas das notas que vão soar.

## Padrão por posição

| Posição | Violão | Harpejji |
|---|---|---|
| Agachado parado | décima (a terça uma oitava acima) | sexta |
| Agachado andando | sexta | 1 nota |
| Agachado correndo | quinta | 1 nota |
| Chocando | quinta e décima (tríade aberta) | terça e sétima |
| Pulando, voando, planando | acorde de 4 notas dedilhado | 1 nota |
| Slide | acorde de 4 notas junto | 1 nota |

A Balalaika mantém o Bordão e a Harmônica mantém os furos vizinhos (Automático).

## Afastamento e delay

- **Afastamento entre as notas** (`noteFan`, 0° a 60°): o ângulo entre uma nota e a seguinte ao sair, com o leque centrado na mira. Em 0 vale o Espalhamento do item, como antes. Padrões: Violão 18° (12° nos acordes de 4), Harpejji 18°, Harmônica 12°, Balalaika 10°; 0 nos outros.
- **Delay entre as notas** (`strum`, antes “Rasgueado”, 0 a 0,5 s): o tempo entre uma nota e a seguinte. Padrões: Violão e Harpejji 0,05 s. O Dedilhado, quando ligado, vale no lugar dele.
- Cada nota **voa quando soa**: sai de onde o instrumento estiver e para onde ela mirar naquele instante. Antes, no rasgueado, todas voavam juntas no aperto.
- **Nota sustentada:** cada nota começa a soar quando sai e fica segurada com as outras. Soltando Atirar antes da vez de uma nota, ela é tocada curta e voa solta. Se a nota é cancelada, as que faltavam não saem.
- Em Tiro instantâneo as notas continuam saindo juntas.

## Fichas salvas antes

Uma ficha de instrumento salva sem Afastamento (antes de 24/12) tem o Pente e o Fôlego dobrados uma vez ao ser lida. Violão, Harpejji, Balalaika e Harmônica recebem o delay novo e, nos estados que ninguém tinha mudado, os intervalos novos; um estado personalizado fica como estava. O Violão recebe a Nota sustentada desligada (`applySavedItem`).

Não conferido aqui: o som em aparelho físico.
