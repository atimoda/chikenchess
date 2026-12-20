export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.36.0',
    date: '20/12/2026',
    title: 'Roda-gigante no Parquinho, drones gravados e ritmos de bateristas reais',
    groups: [
      { title: 'Globo · Portal', items: [
        'Na seleção de personagem, trocar de classe não fecha mais as raças e os diagramas: a fileira de raças troca na hora, o painel não muda de tamanho, e nos diagramas só as categorias deslizam até os valores da nova classe.',
        'Admin: na seleção de personagem, Salvar no game (no canto inferior direito do painel) grava os três diagramas como a Especialidade padrão da classe escolhida para todo mundo, com Reverter para o padrão e Versões ao lado.',
      ] },
      { title: 'Pátio · Parquinho', items: [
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
