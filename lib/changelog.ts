export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.37.2',
    date: '23/12/2026',
    title: 'Correções no tom de cada jogador, nos convites e nos kits online',
    groups: [
      { title: 'Partida', items: [
        'O tom e a escala pagos com ovos continuam valendo mesmo quando o Mulligan volta ao primeiro lance.',
        'Eventos que mudam a escala agora chegam ao lado em que a mudança serve, mesmo que não sirva para o outro.',
        'Rolar a Partitura com uma peça selecionada ficou mais leve.',
      ] },
      { title: 'Online', items: [
        'O preço para mudar o tom é sempre calculado a partir do kit da partida.',
        'As 24 cidades que faltavam podem ser escolhidas como kit nos lobbies.',
        'Se o e-mail de um convite falhar, o próximo convite tenta de novo.',
        'Lobbies privados fecham depois de 7 dias sem uso.',
        'O bot do lobby joga melhor e varia os lances.',
        'Criar outro lobby não fecha mais o anterior: ele continua aberto enquanto houver alguém nele.',
        'Entrar na sua conta leva junto a partida aberta contra o bot. Se o progresso de visitante não puder ir, a janela diz por quê.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
