export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.45.0',
    date: '01/01/2027',
    title: 'Oito jogos musicais refeitos',
    groups: [
      { title: 'Campanha · Jogos musicais', items: [
        'Oito fases têm um jogo novo, mais fácil de entender: uma frase curta diz o que fazer, uma mão mostra como na primeira rodada, o verde e o vermelho aparecem onde você apertou e cada erro faz uma pessoa ir embora brava.',
        '1723 Leipzig: cada ovelha canta uma nota. Aperte na cerca o arame ou o vão onde ela mora.',
        '1725 Veneza: segure para a ponte crescer, nota por nota, e solte na nota do outro lado.',
        '1869 Copenhague, agora Voo do cisne: segure e a música cresce e o cisne sobe; solte e ele desce. Acenda os lampiões no caminho.',
        '1930 Kalamata, agora Passo longo, passo curto: bata o pé cada vez que a roda cai numa pedra.',
        '1935 Ubud: rebata a bola de luz quando ela chegar do seu lado.',
        '1961 Nova York: uma voz do acorde se cala. Ache a janela do vizinho que completa.',
        '1982 Lagos: escolha o ônibus pintado com o caminho da voz do tambor.',
        '1991 Tóquio: abra os vidros dos instrumentos que estão tocando.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
