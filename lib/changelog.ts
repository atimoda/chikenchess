export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.40.1',
    date: '26/12/2026',
    title: 'Pátio mais leve, desenhado em WebGL',
    groups: [
      { title: 'Pátio · Desempenho', items: [
        'Zumbis, sangue, penas, aliens comuns e a plateia da Ópera agora são desenhados em WebGL, com a mesma aparência. Hordas grandes e brigas com muitas notas devem travar bem menos, principalmente no celular, agora sem a cópia de imagem que pesava a cada quadro. Em aparelhos sem WebGL, tudo continua como antes.',
        'Os bonecos do Pátio (Chi, Pig, Ken, gente, Zelador, bots e pintinhos) também são desenhados em WebGL, com a mesma aparência. Com vários na tela, o jogo deve ficar mais fluido, e eles ficam prontos em bem menos tempo ao abrir o Pátio.',
        'O cenário inteiro do Pátio (céu, montanhas, casas, árvores, ilhas, postes) também passou para WebGL, com a mesma aparência, junto com chuva, neve, gaivotas e aurora. Andar e usar o zoom devem ficar bem mais fluidos no celular. Ao abrir o Pátio, o cenário passa para o novo desenho aos poucos.',
        'O zoom do Pátio ficou mais leve: o cenário não é mais redesenhado a cada passo enquanto o zoom muda nem ao andar com zoom. Durante o movimento ele pode ficar um instante menos nítido, e volta ao normal ao parar.',
        'Preferências e o painel Ajustes do Pátio mostram o Modo de desenho em uso, WebGL ou Clássico, e deixam alternar na hora.',
        'O brilho do Buda e as bolhas do refrigerante não gastam mais desempenho enquanto ninguém está com eles.',
        'O clarão branco do zumbi que leva um golpe ficou muito mais leve de desenhar, com a mesma aparência. Brigas com vários zumbis devem travar menos, principalmente no celular.',
      ] },
      { title: 'Pátio · Correções', items: [
        'A frente do Domo geodésico não cobre mais a mira nem o inventário, também na tela dividida.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
