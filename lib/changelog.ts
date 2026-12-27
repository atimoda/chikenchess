export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.41.0',
    date: '27/12/2026',
    title: 'Violão horizontal, Baixo elétrico com campo de força, Galo dos ventos e paredes que separam dentro e fora',
    groups: [
      { title: 'Pátio · Violão', items: [
        'O Violão tem uma segunda escala, a Violão horizontal: as 6 cordas dão a volta no boneco, a mais grave por fora e a mais aguda perto dele. A de antes continua, agora com o nome Violão vertical. Troque com Próxima variação.',
        'Na horizontal, cada posição do boneco toca um acorde a partir da nota clicada: maior parado, menor andando, diminuto agachado, sus4 pulando, 6/9 voando e outros. As notas saem uma por semínima; correndo, todas juntas. A casa de cada nota pisca quando ela soa.',
        'O acorde de cada posição muda em Itens → Dinâmica pelo estado → Acorde, com 15 opções.',
        'Com o arpejador em Nota única, arrastar a mira com Atirar segurado toca uma nota nova a cada casa ou corda, nas duas escalas do Violão.',
        'Na horizontal, correndo, o sentido do arraste vira a batida: em direção ao boneco (ou no sentido do relógio) as cordas soam da grave para a aguda; ao contrário, da aguda para a grave.',
      ] },
      { title: 'Pátio · Instrumentos', items: [
        'No ar, só os instrumentos de sopro empurram o boneco para trás. Violão, violino, teclado, harpa, percussão e os demais não empurram mais.',
        'Com o pente vazio, a mira do Violão, da Balalaika e da Vuvuzela recarrega nota por nota, sem piscar o anel inteiro a cada uma.',
      ] },
      { title: 'Pátio · Galo dos ventos', items: [
        'Novo elemento no Modo editor, em Cenário: o Galo dos ventos, uma placa de galo com um cata-vento embaixo. O galo vira para encarar o vento e o cata-vento gira para o lado em que ele sopra, mais rápido quanto mais forte.',
        'Ele se mexe com o Vendaval e o Furacão de Tempo e clima; sem vento, fica parado.',
        'No Editar dá para escolher o metal do galo, esconder o cata-vento e mudar as cores e o número de pás. A altura estica só o poste, então serve no chão ou em cima de um telhado.',
      ] },
      { title: 'Pátio · Tempo e clima', items: [
        'O botão Testar de um evento natural não interrompe mais os outros testes: dá para testar chuva e vendaval ao mesmo tempo.',
        'Testar fica apertado enquanto o evento dura. Aperte de novo para interromper na hora.',
        'Online, todos os jogadores do Pátio veem o teste.',
      ] },
      { title: 'Pátio · Correções', items: [
        'Inimigos não aparecem mais dentro de uma casa quando estão na rua. Com você dentro, eles vão até a porta e entram um de cada vez, e saem do mesmo jeito atrás de você. Vale em todas as casas e no Domo geodésico, também online.',
        'Mordidas, golpes, tiros e explosões não atravessam mais a parede de uma casa: só acertam quem está do mesmo lado.',
        'O que está dentro do Domo geodésico (Vitrola, Jukebox, Gongo, Alvo de treino, botões, plataformas) não para mais notas, tiros nem bonecos do lado de fora.',
        'Acertar um zumbi ou alien com a nota desafinada de um instrumento em nível baixo não trava mais o som.',
      ] },
      { title: 'Pátio · Baixo elétrico', items: [
        'Novo instrumento: o Baixo elétrico, com 4 cordas e as duas escalas do Violão, Baixo vertical e Baixo horizontal. Dá para passar para 5 ou 6 cordas em Escalas.',
        'As notas do baixo têm um campo de força, como o ar de um subwoofer: as notas que passam perto são empurradas na direção do tiro. As que vinham na direção do boneco voltam ou desviam, e as de outros instrumentos vão mais rápido e mais longe. Nota mais grave, campo maior.',
        'O campo de força também empurra os inimigos na direção do tiro, mesmo quando a nota só passa perto. Tocar sem parar segura a horda longe.',
        'Em Itens → Projétil, qualquer instrumento pode ter campo de força: escolha o tamanho, o empurrão e o que ele empurra (notas e inimigos, só notas ou só inimigos).',
        'O limite do inventário subiu de 50 para 52 itens.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
