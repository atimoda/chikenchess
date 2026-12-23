export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.38.0',
    date: '23/12/2026',
    title: 'Chuva, vento, furacão e raios no Pátio, e correções no online',
    groups: [
      { title: 'Tempo e clima no Pátio', items: [
        'O dia do Pátio pode correr sozinho, com a duração que você escolher (15 minutos por padrão). Fica em Configurações do Pátio, Tempo e clima.',
        'Chuva, chuva torrencial, vendaval e furacão acontecem de tempos em tempos, cada um com a sua chance. O botão Testar mostra na hora.',
        'A chuva chega camada por camada, do fundo do cenário até a frente, e abafa todo o som do jogo. O ângulo muda com o vento.',
        'Tipos de chuva: água, ácida (queima), de notas (toca na escala da zona), granizo (quebra notas e machuca um pouco) e de ovos (escorrega). Cada uma muda o som do jogo do seu jeito.',
        'As rajadas empurram bonecos e projéteis conforme o peso: tiros pouco, notas dos aliens mais, notas dos instrumentos muito mais.',
        'O furacão faz bonecos e projéteis girarem em torno dele até serem arremessados.',
        'Raios caem nas tempestades e têm 3% de chance de atingir um boneco sem teto. A chance vai de 0 a 100%.',
        'A Entidade da Fogueira da Miração traz chuva enquanto está acordada. Dá para trocar ou desligar em cada Fogueira.',
      ] },
      { title: 'Partida', items: [
        'O tom e a escala pagos com ovos continuam valendo mesmo quando o Mulligan volta ao primeiro lance.',
        'Eventos que mudam a escala agora chegam ao lado em que a mudança serve, mesmo que não sirva para o outro.',
        'Rolar a Partitura com uma peça selecionada ficou mais leve.',
        'Clicar no Play/Pause do crossfader funciona mesmo se a mão tremer um pouco, e o ícone não some mais ao mover o crossfader pelo teclado.',
        'Se a gravação de vídeo falhar no meio, o trecho já gravado é salvo.',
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
      { title: 'Pátio', items: [
        'O som de empate de uma partida na mesa toca uma vez só, sem repetir quando a galinha anda.',
        'Quem está num brinquedo ou dirigindo o trator continua no lugar quando o online conecta ou cai, se o lugar estiver livre no lobby.',
        'Quando a conexão cai, os lugares de quem jogava em outro aparelho ficam livres.',
        'No Star Flyer online, soltar a direção faz o efeito parar.',
        'O trator que anda ao abrir o Pátio não sai andando de novo quando o dono do lobby vai embora.',
        'Editar o Pátio não apaga mais os Piks que caíram em cima de um bolo solto.',
        'A Vuvuzela mantém a própria desafinação ao ser largada no online ou levada a outro Pátio.',
        'Com o jogo aberto em duas abas, a carteira de Piks e as compras do Vestiário ficam iguais nas duas.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
