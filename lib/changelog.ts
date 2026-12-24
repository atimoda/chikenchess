export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Montanha-russa com circuito padrão completo, loopings 360° redondos e direção fixa na Roda-gigante e no Star Flyer',
    groups: [
      { title: 'Pátio · Parquinho', items: [
        'Ao arrastar uma Montanha-russa para o Pátio, ela já nasce com o novo circuito Completa (2800 × 820 px): estação, subida com corrente, grande queda, acelerador, looping 360° redondo, dois morros de airtime e freio.',
        'Nova opção Formato do looping 360° no Editar da Montanha-russa: escolha entre Redondo (círculo perfeito, padrão) e Gota (clássico), remodelando ao vivo os loopings da pista e os novos carimbos + Looping 360°. O modelo Looping virou Looping Duplo.',
        'Novo parâmetro Inverter lado do boneco nas viradas (desligado por padrão) na Roda-gigante e no Star Flyer: desligado, o boneco mantém o lado em que embarcou durante toda a volta; ligado, vira de lado automaticamente nas viradas.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na tela de seleção de personagem e habilidades, enquanto o botão mostra “Selecione um personagem”, ele fica sem fundo e sem borda, exibindo apenas o texto.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
