export { RELEASE_LABEL } from './release'
import { CHANGELOG_ARCHIVE } from './changelog-archive'

// User-facing release history shared by the map, game and Creative studio.
// Only the current release lives here: edit the top entry. Older ones are rotated into changelog-archive.ts by npm run version:set.
const RECENT = [
  {
    version: '2.42.0',
    date: '28/12/2026',
    title: 'Rio de Janeiro 1960: achar a mesma nota no braço do violão',
    groups: [
      { title: 'Campanha · Rio de Janeiro 1960', items: [
        'Uma fase nova na calçada da praia: um violão gigante com todas as notas de Fá maior no braço. Elas aparecem dedilhadas, da sexta corda à primeira, um bloco de cor por vez.',
        'Depois uma nota toca, um brilho corre pela borda das notas iguais e você toca todas elas, com clique, toque ou Usar em cima do braço. São sete rodadas, uma para cada grau.',
        'Nota errada soa, treme e racha o braço. Na décima ele cai em pedaços, e Tentar de novo encaixa tudo no lugar.',
        'Quem acha todas ganha uma Chave, que sai da boca do violão.',
      ] },
      { title: 'Pátio · Modo editor', items: [
        'O Braço do violão está no grupo Cenário, com o número de rodadas e de erros até quebrar.',
      ] },
    ],
  },
]

export const CHANGELOG = [...RECENT, ...CHANGELOG_ARCHIVE]
