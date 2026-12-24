export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Notas saindo na direção da mira em todos os instrumentos, Trombone e Gaita espelhados à esquerda e respiradas mais baixas',
    groups: [
      { title: 'Pátio · Mira dos instrumentos', items: [
        'Correção: com o mouse ou o toque na tela, a Flauta, a Flauta tripla, a Vuvuzela, o Oboé, o Clarinete, a Harmônica e o Didgeridoo atiravam sempre ao lado da mira, mais longe dela quanto mais perto do boneco. Agora a nota passa pelo ponto da mira em qualquer altura e distância.',
        'Sax e tubas, com a campana longe da boca, não giram mais demais quando a mira está quase em cima do boneco.',
        'A nota segurada não entorta mais sozinha com a mira parada perto da borda da escala; ela só curva quando você mexe a mira para dobrar a nota.',
        'No Violão, a nota sozinha sai reta na mira; o leque aberto fica só para os acordes, centrado na mira.',
        'Trombone: trocar de parcial com a nota ligada não deixa mais a nota presa um pouco desafinada nem trava o jogo.',
      ] },
      { title: 'Pátio · Trombone', items: [
        'Mirando do lado esquerdo do boneco, a escala Vara fica espelhada: o pedal (a nota mais grave) em cima e a 8ª parcial embaixo; do lado direito continua o grave embaixo.',
        'Correção: a nota do Trombone e do Trombone baixo às vezes saía alguns graus abaixo ou acima da mira, sempre do mesmo tanto, quando a vara parava entre duas posições afinadas. Agora ela sai sempre na direção da mira; só a afinação acompanha a vara.',
      ] },
      { title: 'Pátio · Gaita e sopros', items: [
        'Mirando do lado esquerdo do boneco, a escala Gaita da Harmônica também fica espelhada, como o leque: o furo 1 (o mais grave) em cima e o 10 embaixo.',
        'As respiradas dos instrumentos de sopro, quando o fôlego acaba ou na Respiração circular, tocam 25% mais baixas.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
