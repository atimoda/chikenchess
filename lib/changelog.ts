export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.39.0',
    date: '24/12/2026',
    title: 'Golpe a cada flick durante o arraste',
    groups: [
      { title: 'Pátio · Golpe', items: [
        'Segurando o clique direito (ou arrastando o dedo ou o botão Punch), cada flick, um movimento mais rápido numa direção, já solta um golpe sem esperar soltar. O golpe repete o trajeto desenhado desde o começo do arraste, ou desde o último flick, e termina na direção do flick. Flick maior, golpe maior.',
        'Continuando a segurar, o desenho recomeça dali: a linha mostra só o trecho novo, e o próximo flick golpeia esse trecho. Ao soltar, o que sobrou vira o último golpe.',
        'Enquanto você segura, a asa fica onde o último golpe terminou, e o próximo golpe parte dali. Ao soltar, ela volta à posição normal.',
        'Itens mais pesados golpeiam mais devagar no flick: o Lança-foguetes demora 40% mais que o Taco. Ajuste em Itens → Golpe → Peso no flick, separado do Peso (velocidade), que é o andar.',
        'A linha do trajeto ficou bem mais transparente, e o rastro do golpe, mais forte. ',
        'A área que acerta e rebate é 20% maior que o movimento no flick. Ajuste em Itens → Golpe → Área de acerto extra no flick.',
        'A mira encolhe enquanto o botão do golpe está apertado e volta ao tamanho normal ao soltar.',
        'O golpe a cada flick também vale no globo.',
        'Nova opção “Aplica um golpe a cada flick do arraste” em Itens → Golpe → Arraste do golpe, agora o padrão dos itens e das mãos vazias. O Bastão Jedi fica em “Repete à risca”, com o rastro brilhando. Com ela aparecem Duração mínima do golpe no flick (0,08 s) e Duração máxima (0,5 s). A lâmina seguindo o arraste e o golpe só ao soltar continuam como opções.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
