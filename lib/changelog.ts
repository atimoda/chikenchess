export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.37.0',
    date: '21/12/2026',
    title: 'Partida reorganizada, troca de kit e convites por e-mail',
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
