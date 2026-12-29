export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.43.0',
    date: '29/12/2026',
    title: 'Portais em formato de Ovo, com dez estilos para escolher',
    groups: [
      { title: 'Pátio e globo · Portais', items: [
        'Os portais agora têm formato de Ovo, no globo e em todos os Pátios. Os que já existiam mudam sozinhos.',
        'No Modo editor, o Editar de cada portal mostra miniaturas: dois formatos, Ovo e Redondo, e dez estilos. Um clique aplica.',
        'Os estilos: Eletricidade, Cristal, Galáxia, Estrelas, Vórtice, Faíscas, Fogo, Buraco negro, Gelo e fogo e Feixes de luz.',
        'Intensidade e Matiz mudam a força e a cor de qualquer estilo, e as miniaturas acompanham.',
        'O Portal de entrada também pode ser editado.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
