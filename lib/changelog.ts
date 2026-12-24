export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Montanha-russa com circuito completo, notas na direção da mira em todos os instrumentos e Trombone e Gaita espelhados à esquerda',
    groups: [
      { title: 'Pátio · Parquinho', items: [
        'Ao arrastar uma Montanha-russa para o Pátio, ela já nasce com o novo circuito Completa (2800 × 820 px): estação, subida com corrente, grande queda, acelerador, looping 360° redondo, dois morros de airtime e freio.',
        'Nova opção Formato do looping 360° no Editar da Montanha-russa: escolha entre Redondo (círculo perfeito, padrão) e Gota (clássico), remodelando ao vivo os loopings da pista e os novos carimbos + Looping 360°. O modelo Looping virou Looping Duplo.',
        'Novo parâmetro Inverter lado do boneco nas viradas (desligado por padrão) na Roda-gigante e no Star Flyer: desligado, o boneco mantém o lado em que embarcou durante toda a volta; ligado, vira de lado automaticamente nas viradas.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na tela de seleção de personagem e habilidades, enquanto o botão mostra “Selecione um personagem”, ele fica sem fundo e sem borda, exibindo apenas o texto.',
      ] },
      { title: 'Pátio · Domo geodésico', items: [
        'Corrigido: projéteis de armas, itens arremessados, feixes e explosões disparados do lado de fora de um Domo geodésico agora passam visíveis à frente da cobertura do domo em vez de sumirem atrás dela (mantendo o comportamento dentro do domo).',
      ] },
      { title: 'Partida', items: [
        'No hover ou foco das cartas de super-poderes, as demais abrem em onda com leve giro gradual, pequena descida no arco e resposta mais orgânica; a carta em foco também se endireita levemente.',
        'Na Partitura, clique simples apenas seleciona/desmarca a peça e clique duplo ativa/desativa o loop; a peça selecionada troca a borda branca pelo nome e conector da linha em branco sem transparência (linha e conectores de hover mantêm a transparência atual).',
        'No painel FX, o botão Voltar para a Partitura foi para o canto superior direito, no mesmo estilo redondo de On/Off e Minimizar.',
        'No editor MIDI, Accent (opacidade), Ratchet (divisórias internas) e Chance (contorno tracejado) passam a aparecer visualmente nas notas; o botão Arpeggiator agora abre/fecha seu painel com clique simples e inclui o botão Apply.',
      ] },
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
