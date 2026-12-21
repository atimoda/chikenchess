export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.37.0',
    date: '21/12/2026',
    title: 'Partida reorganizada, tom de cada jogador e convites por e-mail',
    groups: [
      { title: 'Entrada na cidade', items: [
        'A tela de frases começa na cor do pin da cidade e escurece aos poucos até chegar ao preto em 5 segundos.',
        'Ao tirar o mouse ou deslizar o dedo para fora do botão sem clicar, você ouve um bumbo grave e continua na tela de frases.',
      ] },
      { title: 'Partida', items: [
        'No tablet e no computador, tabuleiro, Mixer, Partitura e cartas (maiores) abrem nas posições do novo layout, sempre no mesmo lugar.',
        'O seletor de harmonia mostra “Progressão”, e a primeira opção se chama “Progressão Harmônica do Kit”.',
        'No canto inferior direito ficam o seu kit, tom, escala e progressão; o cabeçalho mostra os do jogador de cima. Dá para trocar o seu kit durante a partida entre os das fases que você conquistou; os bloqueados aparecem apagados com cadeado e “Locked (Campaign)”, e os liberados vêm primeiro.',
        'Os contadores de ovos não têm fundo nem borda até passar o mouse: o contador inteiro abre o perfil. O de baixo mostra “número × ovo avatar” e, embaixo, o seu apelido.',
        'O cabeçalho não tem mais Convidar um amigo nem ChickenBot · Fácil; os botões ficam com o fundo na cor da cidade ao clicar.',
        'Na Partitura, as abas da estrutura da música ficam sempre visíveis no topo enquanto a lista de instrumentos rola abaixo delas.',
        'A tecla Backspace agora alterna Play/Pause da música pelo botão do crossfader.',
      ] },
      { title: 'Tom de cada jogador', items: [
        'Antes do primeiro lance, o tom e a escala do anfitrião valem para os dois kits. Depois, cada jogador tem o próprio tom e escala e pode trocá-los a qualquer momento no canto inferior direito, pagando ovos dourados; o cabeçalho mostra os do jogador de cima.',
        'O preço aparece em cada opção (“X ovo”): 1 ovo para tons próximos do outro jogador (uma quinta, a relativa), até 6 para os que soam mais fora da escala dele (meio tom ou trítono de distância).',
        'Os eventos da partida que mudam tom ou escala valem para os dois jogadores ao mesmo tempo, cada um a partir do próprio tom.',
        'Um menu aberto no cabeçalho ou no canto inferior direito fica com o fundo na cor da cidade e texto escuro.',
      ] },
      { title: 'Mulligan pelo histórico de jogadas', items: [
        'Passar o mouse (ou tocar) numa jogada do histórico volta o próprio tabuleiro da partida, jogada a jogada, até ela; o tabuleirinho de prévia saiu.',
        'A carta Mulligan gira e voa até ficar em cima da jogada, com o preço de voltar até ali (“X ovo”, 2 ovos por Mulligan).',
        'Clicar na jogada ou na carta (no toque, tocar de novo) faz os Mulligans em sequência, um por semínima no BPM da música, cada um com seu som e seus ovos voando para o contador; o jogo fica travado até terminar.',
        'Sem ovos suficientes, a carta volta para a mão e o contador balança. Tirar o mouse, tocar ou clicar fora ou apertar Esc sai da prévia.',
        'As jogadas do histórico ficam coladas umas nas outras: arrastando o mouse de lado, o tabuleiro anda da jogada mostrada até a nova, sem recomeçar do lance atual.',
        'Se o adversário jogar durante a prévia, ela fecha na hora e o tabuleiro mostra o lance que ele acabou de fazer.',
      ] },
      { title: 'Perfis', items: [
        'O perfil do bot troca bot e dificuldade direto no título e no subtítulo; a dificuldade fácil agora se chama “Fácil” (entre aspas).',
        'Os popups de perfil podem ser arrastados e o fundo escuro atrás deles ficou 30% mais transparente.',
        'No perfil do bot, Convidar um amigo abre a lista de amigos e Copiar link copia o link de um lobby privado com o kit da cidade.',
      ] },
      { title: 'Convites', items: [
        'Um amigo que não clica nem fecha o aviso do convite (offline ou longe da tela) recebe o convite por e-mail, no máximo um por hora de cada amigo (quando o serviço de e-mail estiver configurado).',
        'Lobbies privados não fecham mais depois de 30 minutos parados: o convite continua valendo até você sair.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na tela de escolha de personagem e habilidades, o botão Jogar foi para o lado direito do boneco grande, centralizado verticalmente com ele (com 40 px de espaço), deixando o boneco no centro do painel.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
