export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.0',
    date: '27/12/2026',
    title: 'Violão horizontal e Baixo elétrico com campo de força',
    groups: [
      { title: 'Pátio · Violão', items: [
        'O Violão tem uma segunda escala, a Violão horizontal: as 6 cordas dão a volta no boneco, a mais grave por fora e a mais aguda perto dele. A de antes continua, agora com o nome Violão vertical. Troque com Próxima variação.',
        'Na horizontal, cada posição do boneco toca um acorde a partir da nota clicada: maior parado, menor andando, diminuto agachado, sus4 pulando, 6/9 voando e outros. As notas saem uma por semínima; correndo, todas juntas. A casa de cada nota pisca quando ela soa.',
        'O acorde de cada posição muda em Itens → Dinâmica pelo estado → Acorde, com 15 opções.',
        'Com o arpejador em Nota única, arrastar a mira com Atirar segurado toca uma nota nova a cada casa ou corda, nas duas escalas do Violão.',
      ] },
      { title: 'Pátio · Baixo elétrico', items: [
        'Novo instrumento: o Baixo elétrico, com 4 cordas e as duas escalas do Violão, Baixo vertical e Baixo horizontal. Dá para passar para 5 ou 6 cordas em Escalas.',
        'As notas do baixo têm um campo de força, como o ar de um subwoofer: as notas que passam perto são empurradas na direção do tiro. As que vinham na direção do boneco voltam ou desviam, e as de outros instrumentos vão mais rápido e mais longe. Nota mais grave, campo maior.',
        'O tamanho e a força do campo mudam em Itens → Projétil, em qualquer instrumento.',
        'O limite do inventário subiu de 50 para 52 itens.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
