export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.1',
    date: '24/12/2026',
    title: 'Início suave das notas contínuas e feixe que sai aos poucos',
    groups: [
      { title: 'Pátio · Instrumentos de toque contínuo', items: [
        'Quanto mais perto do boneco a mira estiver ao clicar, dentro da célula da nota, mais suave a nota começa. No lado mais longe da célula, ela já entra com força total.',
        'No Slide, o feixe de luz sai do boneco aos poucos em vez de aparecer inteiro na hora: devagar no início suave, rápido no início brusco. Ele só acerta quando chega.',
        'Em Itens → Música: a caixa Início suave perto do boneco (ligada em todos os instrumentos), a duração dele e o tempo de Saída do feixe.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
