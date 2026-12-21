export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.36.0',
    date: '20/12/2026',
    title: 'Montanha-russa personalizável e Roda-gigante no Parquinho, Trombone de vara, drones gravados, ritmos de bateristas reais e editor de bots',
    groups: [
      { title: 'Globo · ChckChss Creative', items: [
        'O botão Modo Criativo do mapa virou ChckChss Creative e, ao clicar, abre uma tela de abertura do laboratório (no visual da seleção de personagem) que explica o que dá para fazer lá; Go on. entra.',
      ] },
      { title: 'Globo · Portal', items: [
        'Na seleção de personagem, trocar de classe não fecha mais as raças e os diagramas: a fileira de raças troca na hora, o painel não muda de tamanho, e nos diagramas só as categorias deslizam até os valores da nova classe.',
        'Na seleção de personagem, os diagramas de habilidades ficam sempre na tela, equilibrados, cinzas e apagados enquanto não há classe escolhida, e cada categoria virou um círculo que cresce perto do centro e encolhe até a metade na borda, com nome e nível centralizados, sem o percentual, e ícones novos (trompete, teclado, pistola, bazuca e carta de baralho).',
        'Na seleção de personagem, o losango da classe já é a raça base (Chi Caipira, Pig, Ken, Muié, Homi) e as outras raças aparecem encaixadas logo embaixo das classes, como uma colmeia; o boneco grande fica embaixo delas, acima dos diagramas, com o nome no topo.',
        'Na seleção de personagem, cada raça tem a sua própria Especialidade: a da classe com um leve ajuste conforme o animal real ou o tema da skin (a Chi D\'Angola mais Sopros e Fragger, a Sedosa mais Healer, o Pig Mangalica mais Tank e Cordas, a Ken Feneco mais Fragger e Armas Leves, as zumbis mais Tank…). Clicar numa raça leva os diagramas até os valores dela.',
        'Admin: na seleção de personagem, Salvar no game (no canto inferior direito do painel) grava os três diagramas como a Especialidade padrão da raça escolhida para todo mundo (na raça base, a da classe; nas outras, o ajuste delas sobre a classe), com Reverter para o padrão e Versões ao lado.',
      ] },
      { title: 'Pátio · Parquinho', items: [
        'Novo brinquedo Montanha-russa no grupo Parquinho do Modo editor, com 4 estilos visuais (Madeira Clássica, Feira de Edimburgo iluminada, Aço Moderno e Trem de Mina) e editor de trilhos direto no mapa: arraste nós para moldar subidas, quedas e loopings 360°, clique na pista para inserir nós, escolha o tipo de cada trecho (Normal, Estação, Corrente de subida, Acelerador ou Freio) e monte rápido com modelos prontos (Clássica, Looping 360° e Lançamento Vai-e-Volta) ou carimbos (+ Subida, + Queda, + Morro, + Looping 360°, + Acelerador e + Freio), em circuito fechado ou vai-e-volta.',
        'Trem articulado de 1 a 6 vagões em fila (padrão 4 cadeirinhas uma atrás da outra) com física real de gravidade, rollback, giro 360° de cabeça para baixo nos loopings, modos Automático, Sempre rodando e Manual, câmera configurável e embarque/projeção com Usar (E) e Pular. Todo o trilho é pisável para andar e correr, e carrinhos em movimento empurram com força quem estiver no caminho.',
        'Novo brinquedo Roda-gigante no grupo Parquinho do Modo editor: estrutura gigante iluminada em aro duplo com pernas treliçadas em "A", plataforma de embarque com escadas e cabines duplas suspensas (6 a 20 duplas, padrão 12 = 24 lugares) com Balanço das cabines ajustável em pêndulo (padrão 1100 × 1260 px, redimensionável).',
        'Aperte Usar (E) perto de qualquer cabine com vaga livre para sentar lado a lado com outros jogadores locais ou online; Pular arremessa no embalo tangencial da roda e Usar (E) solta com impulso mais suave. Com Hit-boxes ativado, as áreas de embarque das cabines também aparecem destacadas.',
        'Três modos de operação: Automático ao embarcar (com espera de embarque, voltas por ciclo e parada alinhada na estação), Sempre rodando e Manual (o piloto acelera, freia e inverte o sentido empurrando com Esquerda/Direita/Cima/Baixo alinhados à posição da cabine, além de Shift para boost 2× e Resposta manual ajustável).',
        'Nos modos automáticos, Influência dos passageiros (padrão 15%) controla quanto cada passageiro acelera ou freia a roda; em Câmera no brinquedo, ajuste Zoom-out na altura, Acompanhar a cabine, Vista panorâmica e Suavidade da câmera, com temas Natal de Edimburgo, Noite Real e Clássico Parque.',
      ] },
      { title: 'Pátio · Zonas sonoras e fases de notas', items: [
        'Dois drones gravados no Som do Baixo das zonas (grupo Sustentado): Harmônio e Órgão de tubos, que seguem o acorde de cada compasso como o Drone. Valem no Pátio, nas fases de notas das músicas com estilo de zona e na prévia do editor de músicas; enquanto as gravações carregam, toca o Pad.',
        'Quatro ritmos novos tirados de bateristas reais (Groove MIDI Dataset): Ijexá e Samba-reggae no grupo Brasil, Songo e Second line no grupo Mundo, cada um com variações, virada e estilo pronto. Novos estilos Catedral (Órgão) e Harmônio no grupo Suave.',
        'O balanço do Baião agora segue a medição de bateristas reais em vez de uma estimativa: a 3ª semicolcheia de cada tempo um pouco adiantada.',
      ] },
      { title: 'Pátio · Bots', items: [
        'Novo editor de bots: no painel Players, Editar bots (na linha Adicionar bot) mostra todos os números que comandam os bots, nível a nível de 1 a 5 (reação, corrida, busca de itens, visão, mira, tiros, frases musicais e pulo de desvio), o jeito de seguir o dono (vale para todos os níveis) e as opções gerais. Com Reverter para o padrão, Salvar no Pátio para quem edita o Pátio e Salvar no game e Versões para o admin.',
        'O bot musical não toca mais notas do nada: só começa uma frase quando vê um inimigo dentro do raio do nível dele, depois do tempo de reação do nível, e para quando o inimigo some. A opção Musical toca sem inimigo, no editor, traz de volta o jeito antigo.',
        'A mira dos bots não aparece mais na tela (o editor tem Mostrar a mira dos bots para quem quiser vê-la).',
        'Os bots demoram 20% mais para sair atrás do dono quando ele se afasta, em todos os níveis.',
      ] },
      { title: 'Pátio · Trombone', items: [
        'Novos instrumentos Trombone e Trombone baixo, com som gravado: a altura da mira escolhe a parcial (as sete notas de lábio, do pedal embaixo à 8ª em cima) e a distância estica a vara pelas sete posições, que aparecem como faixas e marcas no leque.',
        'A vara chega à posição com um pequeno atraso e desliza entre as notas: devagar ela faz glissando, rápido ela articula a nota nova, e o Encaixe puxa a vara parada para a afinação. Soltar a nota com a vara indo para fora faz uma caída; voltando, um doit. Trocar só de parcial na mesma posição faz um salto de lábio.',
        'Correr aperta o gatilho em Fá (encurta a vara e desce uma quarta); no Trombone baixo, Correr agachado soma a segunda válvula. A parcial mais grave é o pedal, com tiro maior e mais empurrão, só até a 4ª posição.',
        'No Trombone, Agachar fecha o desentupidor sobre a campana e abafa o som; levantar abre de novo (o “uá”). Na mira, anéis marcam as posições alternativas da mesma nota. A estocada empurra a vara inteira para fora. Zerar a vida (virar Filhote) segurando um trombone toca o “uá-uá-uá-uáaa”.',
        'Novo Pátio de exemplo Coreto dos trombones, em Destaques, com os dois trombones num coreto e alvos no gramado; a Sala de armas e instrumentos ganhou os dois na estante dos metais. O inventário passa a caber 48 itens.',
      ] },
      { title: 'Pátio · Pássaros', items: [
        'Os cantos reais do Guia de pássaros, das almas e dos pássaros no Pátio receberam redução de ruído e compressão suave para destacar o canto.',
      ] },
      { title: 'Globo e Pátio · Portais', items: [
        'Os sons de entrada e saída dos portais (globo, Pátio, troca de Pátio, pares locais e portais de nascimento) foram substituídos pelos novos áudios gravados.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
