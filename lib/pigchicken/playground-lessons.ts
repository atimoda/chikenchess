// The campaign playgrounds that are a Jogo musical each (lib/pigchicken/lessons/): one walk for all of them, the way
// back, who tells what to listen to, the game in the middle of its city and the table its Chave opens. What makes each
// city itself is its entry in LESSON_PHASES_LIST: sky, ground, what grows or is built there, and the numbers its game starts with.
// A new one, or a variation of a game in another city: one entry here, one in lib/campaign-playgrounds.ts and
// scripts/example-patios-migration.cjs. The database keeps its own copy of each: after a change here,
// scripts/example-layout-migration.cjs writes the migration that puts that layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, campaignChessTable } from './chess-table'
import { CLOUDS_DEFAULT } from './clouds'
import { MENU_NAME, patioPortal } from './example-menu'
import { FARM_PROP_SIZE, type FarmPropStyle } from './farm'
import { FOREST_DEFAULT } from './forest'
import { housePreset, type HouseParams, type HouseStyle } from './houses'
import { ITEM_GLOW_STANDARD } from './item-glow'
import type { ItemId } from './items'
import { LESSONS, defaultLesson } from './lessons/index'
import type { LessonId, LessonValues } from './lessons/types'
import { MOUNTAINS_DEFAULT, type MountainParams } from './mountains'
import { defaultNpc } from './npc'
import type { PatioSettings } from './patio-settings'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { skylineRowFrom, type SkylineRow } from './skyline'
import { defaultSoundZone, type SoundZoneParams } from './sound-zones'
import { defaultStreetLamp } from './street-lamp'
import type { GroundBiome, SurfacePoint } from './surfaces'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'

const G = WORLD_GROUND_Y, SCREENS = 1, WIDTH = worldScenes(SCREENS) * SCENE_W
/** The middles of the game and of the table it opens. */
export const LESSON_GAME_X = 2360, LESSON_TABLE_X = 4120
const FLAT: SurfacePoint[] = [[0, 0], [100, 0], [100, 100], [0, 100]]

type Tree = [style: TreeStyle, x: number, scale: number, depth?: number]
type House = [x: number, w: number, h: number, more?: Partial<HouseParams>]
export type LessonPhase = {
  /** name: "[year] [city] - [the game]", like every phase of the campaign */
  id: string; name: string; city: string; game: LessonId; values?: LessonValues
  /** no house or tree shows behind the game, whose own scenery fills its place: a square in the street */
  open?: boolean
  sky: Partial<SkyParams>; ground: GroundBiome; rails?: boolean
  trees?: readonly Tree[]
  /** a row of houses across the street: their style, how far back, and each one */
  houses?: { style: HouseStyle; depth: number; look?: Partial<HouseParams>; walls: readonly string[]; roofs: readonly string[]; row: readonly House[] }
  props?: readonly [style: FarmPropStyle, x: number][]
  lamps?: { x: readonly number[]; color: string; intensity?: number }
  /** instruments to pick up on the way, for the game that also listens to them */
  racks?: readonly [item: ItemId, x: number][]
  /** gives: the item handed over at the end of the talk, and what is said with it */
  who: { name: string; breed: string; lines: readonly string[]; gives?: readonly [item: ItemId, line: string]; barks: readonly string[] }
  zone: Partial<SoundZoneParams>
  mountains?: Partial<MountainParams>; skyline?: Partial<SkylineRow>
  settings?: Partial<PatioSettings>
}

const sky = (hour: number, stops: readonly [number, string][], more: Partial<SkyParams> = {}): Partial<SkyParams> => ({ hour, stops: stops.map(([at, color]) => ({ at, color })), haze: 40, clouds: 30, silhouette: 10, light: 100, sunSize: 50, glow: 70, ...more })
const row = (from: number, gap: number, sizes: readonly [number, number][]): House[] => { let x = from; return sizes.map(([w, h]) => { const at = x; x += w + gap; return [at, w, h] }) }

const TOKYO_SHOPS: readonly Partial<HouseParams>[] = [
  { shop: 'music', sign: 'レコード', neon: '#6fe6dc' }, { shop: 'none', sign: '' }, { shop: 'cafe', sign: '喫茶', neon: '#ff8fb8' }, { shop: 'none', sign: '' }, { shop: 'cinema', sign: '映画', neon: '#ffc85a' },
]

export const LESSON_PHASES_LIST: readonly LessonPhase[] = [
  {
    id: '5e7a0c11-0016-4e5a-9c0d-ec5a3b1e0016', name: '1950 Havana - Roda da clave', city: 'havana-1950', game: 'clave',
    sky: sky(16.4, [[0, '#2f5d8c'], [0.35, '#7a8fb0'], [0.6, '#e8a98a'], [0.82, '#f08a6a'], [1, '#d96a62']]), ground: 'paving',
    trees: [['palm', 260, 0.7, 0.3], ['palm', 1180, 0.98], ['palm', 1580, 1.08], ['palm', 3160, 1.04], ['palm', 3640, 0.95], ['palm', 4640, 1.1], ['palm', 5240, 1]],
    houses: { style: 'ornamental', depth: 0.16, walls: ['#d9a08c', '#8fb7ae', '#e0c48c', '#a9b9cf'], roofs: ['#8c5648', '#5f7f78'], look: { roof: 'flat', pitch: 9, floors: 3, shutters: true, wear: 48 }, row: row(-160, 6, [[430, 640], [520, 700], [400, 600], [560, 680], [470, 720], [430, 620], [540, 690], [420, 640], [520, 710], [470, 630], [500, 690], [430, 650]]) },
    lamps: { x: [1390, 3380, 4400], color: '#ffdca0', intensity: 65 },
    who: { name: 'Percussionista', breed: 'humano-homem', lines: ['Tudo aqui gira em volta de cinco batidas.', 'Três de um lado, duas do outro. O resto do salão espera por elas.', 'Escuta a roda dar uma volta. Depois ela é tua.'], gives: ['sticks', 'Tome aqui essas baquetas.'], barks: ['Um, dois, três... um, dois.', 'Sem pressa. A clave não corre.'] },
    zone: { root: 60, bpm: 100, color: '#e0705a' },
  },
  {
    id: '5e7a0c11-0017-4e5a-9c0d-ec5a3b1e0017', name: '1961 Nova York - Quatro vozes na esquina', city: 'new-york-1961', game: 'chords', open: true,
    sky: sky(19.4, [[0, '#1f2b52'], [0.4, '#40538a'], [0.68, '#8f7fa8'], [0.88, '#e09a86'], [1, '#e8a070']], { light: 90 }), ground: 'paving',
    trees: [['plane', 1220, 0.86], ['plane', 3260, 0.9], ['plane', 4700, 0.92]],
    houses: { style: 'town', depth: 0.22, walls: ['#7e4a44', '#6f5560', '#8a5f4a', '#59627a'], roofs: ['#3a2f3a', '#443040'], look: { texture: 'brick', roof: 'flat', pitch: 8, floors: 4, shop: 'none', sign: '', balcony: false, shutters: false, wear: 34 }, row: row(-200, 0, [[520, 760], [470, 700], [560, 800], [480, 730], [540, 780], [500, 700], [560, 790], [470, 740], [520, 700], [500, 780], [560, 730]]) },
    lamps: { x: [1480, 3420, 4400], color: '#ffd9a0', intensity: 90 },
    who: { name: 'Porteiro', breed: 'humano-zelador', lines: ['Quatro vozes, e uma delas sempre para no meio da música.', 'Escuta o acorde inteiro. Depois bate na janela de quem falta.', 'Repara nas casas: entre uma voz e outra sempre fica um vizinho calado.'], barks: ['Falta uma voz. Está ouvindo o buraco?', 'Pula uma casa. Sempre pula uma.'] },
    zone: { root: 60, bpm: 92, color: '#ff8f6b' }, mountains: { show: false },
    skyline: { depth: 72, haze: 55, height: 190, heightVar: 60, width: 90, gap: 8, lit: 34, wall: '#3b456e', wallAmount: 60, light: '#ffdf9a' },
  },
  {
    id: '5e7a0c11-0018-4e5a-9c0d-ec5a3b1e0018', name: '1723 Leipzig - Ovelhas na pauta', city: 'leipzig-1723', game: 'staff', open: true,
    sky: sky(8.6, [[0, '#6fa3c4'], [0.4, '#a9c9cf'], [0.7, '#e9e2bd'], [1, '#f2cf9b']]), ground: 'meadow',
    trees: [['oak', 180, 0.8, 0.3], ['oak', 1140, 1.05], ['birch', 1440, 0.9], ['oak', 3240, 1.08], ['birch', 3560, 0.95], ['oak', 4700, 1.1], ['oak', 5300, 0.9, 0.2]],
    houses: { style: 'storybook', depth: 0.5, walls: ['#d9c7a2', '#c9a48a', '#b7bfa6'], roofs: ['#8a4c3c', '#6f4538'], look: { floors: 2, windows: 2, roof: 'gable' }, row: [[300, 330, 430], [660, 300, 400], [3500, 340, 440], [3870, 300, 390], [4800, 330, 430]] },
    props: [['fence', 820], ['fence', 3700], ['garden', 5000]],
    racks: [['flute', 1330]],
    who: { name: 'Pastora', breed: 'humano-menina', lines: ['Cada ovelha sabe cantar uma nota só. O nome vai escrito na lã.', 'Cada arame da cerca é a casa de uma nota. O vão entre dois arames também.', 'Aperta na cerca o lugar onde ela mora. Todas no lugar, sai a música.'], barks: ['Mais alto na cerca, mais agudo o canto.', 'Arame, vão, arame, vão. Um degrau de cada vez.'] },
    zone: { root: 60, bpm: 88, color: '#8ba35d' }, mountains: { ranges: 2, height: 60, rough: 20, tint: '#6d8a72', tintAmount: 55, shape: 12 },
  },
  {
    id: '5e7a0c11-0019-4e5a-9c0d-ec5a3b1e0019', name: '1958 Chicago - Doze compassos nos trilhos', city: 'chicago-1958', game: 'blues',
    sky: sky(17, [[0, '#33405e'], [0.4, '#6a6f8c'], [0.7, '#c98a72'], [0.9, '#e39a5c'], [1, '#d97a4a']], { haze: 60 }), ground: 'cobbles', rails: true,
    houses: { style: 'town', depth: 0.24, walls: ['#7a4a40', '#8f6148', '#5f5a62', '#6e4f58'], roofs: ['#3a3034', '#4a3a36'], look: { texture: 'brick', roof: 'flat', pitch: 8, floors: 3, shop: 'none', sign: '', balcony: false, shutters: false, wear: 62 }, row: row(-200, 10, [[600, 560], [480, 680], [640, 540], [500, 640], [620, 570], [520, 700], [600, 560], [480, 650], [640, 580], [560, 690]]) },
    lamps: { x: [1300, 3560, 4400], color: '#ffcf8a', intensity: 85 },
    who: { name: 'Maquinista', breed: 'humano-homem', lines: ['Doze compassos e a linha recomeça. Sempre os mesmos três lugares.', 'A 1 é casa. A 4 é a viagem. A 5 pede pra voltar.', 'Vira a chave antes do trem chegar no desvio.'], barks: ['Escuta o baixo.', 'Já vai chamar a 5.'] },
    zone: { root: 64, bpm: 132, color: '#2f7fb0' }, mountains: { show: false },
    skyline: { depth: 70, haze: 65, height: 150, heightVar: 55, width: 110, gap: 12, roof: 60, antenna: 30, lit: 22, wall: '#5a4a58', wallAmount: 55, light: '#ffcf8a' },
  },
  {
    id: '5e7a0c11-0020-4e5a-9c0d-ec5a3b1e0020', name: '1991 Tóquio - Sons nos vidros', city: 'tokyo', game: 'timbre', open: true,
    sky: sky(20.2, [[0, '#141b3a'], [0.45, '#2c3468'], [0.75, '#5a4a88'], [1, '#a8628e']], { light: 80, starCount: 40 }), ground: 'paving',
    trees: [['plum', 1200, 0.85], ['plum', 3260, 0.9], ['plum', 4680, 0.95]],
    houses: { style: 'town', depth: 0.22, walls: ['#4a5070', '#5a4866', '#3f5a6a', '#64506a'], roofs: ['#262a44', '#2f2840'], look: { texture: 'smooth', roof: 'flat', pitch: 8, floors: 4, windows: 5, shutters: false, balcony: false, wear: 8 }, row: row(-200, 12, [[420, 800], [360, 690], [460, 860], [380, 720], [430, 820], [360, 700], [470, 880], [400, 740], [420, 830], [380, 700], [450, 860], [400, 760], [420, 820]]).map(([x, w, h], i) => [x, w, h, TOKYO_SHOPS[i % TOKYO_SHOPS.length]]) },
    lamps: { x: [1420, 3420, 4400], color: '#bfe4ff', intensity: 90 },
    who: { name: 'Técnica de som', breed: 'humano-mulher', lines: ['Cada vidro guarda um instrumento. A máquina toca alguns de cada vez.', 'Escuta o que está tocando e abre os vidros desses instrumentos.', 'As bolinhas lá em cima dizem quantos são.'], barks: ['Separa com o ouvido. Um de cada vez.', 'O grave é sempre o mais tímido.'] },
    zone: { root: 60, bpm: 104, color: '#6fd8b8' }, mountains: { show: false },
    skyline: { depth: 66, haze: 40, height: 230, heightVar: 60, width: 80, gap: 6, lit: 55, antenna: 35, wall: '#2a2f5a', wallAmount: 60, light: '#ffb6d9' },
  },
  {
    id: '5e7a0c11-0021-4e5a-9c0d-ec5a3b1e0021', name: '1960 Santiago del Estero - Carreta de duas rodas', city: 'santiago-del-estero-1960', game: 'poly',
    sky: sky(16, [[0, '#5f9ac0'], [0.4, '#a7c7c4'], [0.7, '#f0d29a'], [1, '#e79a5c']], { sunSize: 70 }), ground: 'desert',
    trees: [['oak', 240, 0.74, 0.3], ['oak', 1160, 0.9], ['shrub', 1500, 0.8], ['shrub', 3240, 0.9], ['oak', 3560, 0.95], ['shrub', 4560, 0.8], ['oak', 5100, 0.9]],
    houses: { style: 'garden', depth: 0.48, walls: ['#e6d3b0', '#d9b48a', '#e9dcc2'], roofs: ['#a8583c', '#8f5a3a'], look: { floors: 1, windows: 2 }, row: [[520, 380, 320], [3420, 400, 330], [4760, 380, 310]] },
    props: [['fence', 760], ['corn', 5180]],
    who: { name: 'Carreteiro', breed: 'humano-homem', lines: ['Uma roda conta dois. A outra conta três. O caminho é o mesmo.', 'Quem escuta uma só, atola.', 'Bate junto com as duas e a cerca fica de pé.'], barks: ['Dois contra três. Três contra dois.', 'Devagar com a galinha aí em cima.'] },
    zone: { root: 57, bpm: 96, color: '#c79a62' }, mountains: { ranges: 2, height: 55, rough: 45, tint: '#a07a68', tintAmount: 60, shape: 33 },
  },
  {
    id: '5e7a0c11-0022-4e5a-9c0d-ec5a3b1e0022', name: '1982 Lagos - Tambor que fala', city: 'lagos-1982', game: 'contour', open: true,
    sky: sky(15.8, [[0, '#4a90b0'], [0.4, '#93c0b6'], [0.7, '#f2cf8c'], [1, '#ee9a5a']]), ground: 'gouacheOrange',
    trees: [['baobab', 260, 0.8, 0.3], ['palm', 1160, 1], ['baobab', 1500, 0.72, 0.16], ['palm', 3260, 1.04], ['baobab', 3620, 0.95], ['palm', 4680, 1.08], ['palm', 5260, 0.94]],
    houses: { style: 'stacked', depth: 0.3, walls: ['#d9a441', '#2f8a7f', '#c8614a', '#4a86a8'], roofs: ['#7a4a3a', '#5a4a48'], look: { floors: 2, texture: 'corrugated' }, row: [[-100, 420, 520], [430, 380, 460], [930, 420, 540], [3000, 400, 500], [3500, 430, 540], [4500, 400, 480], [4980, 430, 530]] },
    props: [['banana', 5320]],
    who: { name: 'Radialista', breed: 'humano-mulher', lines: ['Aquele tambor fala sem palavra nenhuma. A voz dele só sobe, desce ou fica.', 'Cada ônibus tem um desenho pintado. Um deles é o caminho que a voz fez.', 'Aperta o ônibus certo que o pessoal embarca.'], barks: ['Subiu? Desceu? Ou ficou?', 'Desenha com o dedo enquanto escuta.'] },
    zone: { root: 57, bpm: 108, color: '#d9a441' }, mountains: { ranges: 2, height: 70, rough: 25, tint: '#5f8f6a', tintAmount: 60, shape: 51 },
  },
  {
    id: '5e7a0c11-0023-4e5a-9c0d-ec5a3b1e0023', name: '1953 Nova Orleans - Rio que treme', city: 'new-orleans-1953', game: 'tuning',
    sky: sky(17, [[0, '#3a4a78'], [0.4, '#7f7fa6'], [0.68, '#d99aa0'], [0.88, '#f0b27c'], [1, '#e8925c']]), ground: 'cobbles',
    trees: [['willow', 220, 0.9, 0.24], ['oak', 1120, 1.12], ['willow', 1460, 1], ['willow', 3300, 1.02], ['oak', 3640, 1.1], ['oak', 4720, 1.08], ['willow', 5240, 0.95]],
    houses: { style: 'ornamental', depth: 0.34, walls: ['#b98597', '#8fa88f', '#d3b07a', '#8a9ab8'], roofs: ['#5a4452', '#4a5a5a'], look: { roof: 'mansard', floors: 2, shutters: true, wear: 40 }, row: [[-120, 440, 560], [420, 420, 520], [900, 400, 560], [3180, 430, 550], [3680, 420, 580], [4460, 440, 540], [4960, 430, 570]] },
    lamps: { x: [1300, 3480, 4400], color: '#ffd9a0', intensity: 80 },
    who: { name: 'Barqueiro', breed: 'humano-homem', lines: ['Quando duas notas quase se encontram, o rio treme.', 'Segura a vara e vai devagar. Ouve a tremida ir sumindo.', 'Água parada: são a mesma nota. Fica aí.'], barks: ['Perto. Mais um tico.', 'Quase igual é o que mais treme.'] },
    zone: { root: 58, bpm: 84, color: '#79b3b8' }, mountains: { show: false }, settings: { fireflies: { amount: 24, lightRadius: 60 } },
  },
  {
    id: '5e7a0c11-0024-4e5a-9c0d-ec5a3b1e0024', name: '1725 Veneza - Pontes que cantam', city: 'venice-1725', game: 'interval', open: true,
    sky: sky(16, [[0, '#6b9fc0'], [0.4, '#a9c4c4'], [0.7, '#f0d6ae'], [1, '#eeb08a']]), ground: 'paving',
    houses: { style: 'ornamental', depth: 0.3, walls: ['#d99a7a', '#e0bd8a', '#c98a86', '#cfc3a4'], roofs: ['#9a5a44', '#8a4c40'], look: { roof: 'hip', pitch: 12, floors: 3, windowShape: 'arch', shutters: true, wear: 52 }, row: row(-160, 4, [[400, 640], [460, 720], [380, 600], [440, 690], [400, 640], [470, 730], [390, 610], [450, 700], [400, 650], [460, 720], [380, 620], [440, 690], [420, 650]]) },
    lamps: { x: [1300, 3480, 4400], color: '#ffe0a8', intensity: 60 },
    who: { name: 'Violinista', breed: 'humano-homem', lines: ['Lá do outro lado tem alguém tocando. Entre a minha nota e a dele tem uma ponte.', 'Segura, e a ponte cresce uma pedra por nota. Solta quando ela chegar na nota dele.', 'Nota perto, ponte curta. Nota longe, ponte comprida. Quando a neblina desce, só o ouvido mede.'], barks: ['Canta junto, que você não erra.', 'Curta demais molha o pé.'] },
    zone: { root: 62, bpm: 80, color: '#2f7f86' }, mountains: { show: false },
    skyline: { depth: 74, haze: 70, height: 60, heightVar: 50, width: 80, gap: 12, antenna: 0, lit: 8, wall: '#d9b79a', wallAmount: 60 },
  },
  {
    id: '5e7a0c11-0025-4e5a-9c0d-ec5a3b1e0025', name: '1869 Copenhague - Voo do cisne', city: 'copenhagen-1869', game: 'dynamics', open: true,
    sky: sky(15.6, [[0, '#33486e'], [0.4, '#6d86a8'], [0.72, '#c3c6d2'], [1, '#e6c3ae']], { light: 95 }), ground: 'snow',
    trees: [['pine', 220, 0.86, 0.3], ['pine', 1120, 1.1], ['pine', 1440, 0.9], ['pine', 3260, 1.05], ['pine', 3580, 1.18], ['pine', 4680, 1.1], ['pine', 5220, 1]],
    houses: { style: 'nordic', depth: 0.34, walls: ['#a8564a', '#c9a25a', '#5a7f92', '#8a9a84'], roofs: ['#e4ebf1', '#d5dfe8'], look: { floors: 2, glass: 'warm' }, row: [[-100, 400, 520], [380, 380, 480], [860, 400, 540], [3380, 400, 520], [3860, 380, 500], [4760, 400, 530], [5240, 390, 490]] },
    lamps: { x: [1290, 3440, 4400], color: '#ffdca6', intensity: 90 },
    who: { name: 'Acendedor de lampiões', breed: 'humano-zelador', lines: ['Aquele cisne voa na força da música. Forte, ele sobe. Fraco, ele desce.', 'Segura e a música cresce. Solta e ela vai sumindo.', 'Passa na altura de cada lampião que ele acende.'], barks: ['Crescendo... agora deixa cair.', 'Não é pressa. É força.'] },
    zone: { root: 60, bpm: 76, color: '#cfdce6' }, mountains: { ranges: 3, height: 90, snow: 80, tint: '#8296b4', tintAmount: 40, shape: 8 },
    settings: { snowfall: { amount: 26, size: 100, speed: 70, wind: 10, opacity: 80 } },
  },
  {
    id: '5e7a0c11-0026-4e5a-9c0d-ec5a3b1e0026', name: '1930 Kalamata - Passo longo, passo curto', city: 'kalamata-1930', game: 'meter', open: true,
    sky: sky(16, [[0, '#4f93bb'], [0.4, '#9cc6cc'], [0.7, '#f3dcae'], [1, '#f0a878']]), ground: 'gouachePeach',
    trees: [['cypress', 240, 0.9, 0.24], ['cypress', 1120, 1], ['oak', 1440, 0.84], ['cypress', 3220, 1.02], ['oak', 3560, 0.88], ['cypress', 4620, 1], ['cypress', 4860, 0.86], ['oak', 5260, 0.9]],
    houses: { style: 'garden', depth: 0.42, walls: ['#f2ead8', '#ebe0c8', '#f4eee0'], roofs: ['#b0603f', '#3f7f98'], look: { floors: 1, windows: 2, doorShape: 'arch' }, row: [[-60, 400, 380], [430, 380, 340], [900, 390, 400], [3080, 400, 380], [3560, 390, 350], [4540, 400, 390], [5020, 380, 340]] },
    who: { name: 'Dançarina', breed: 'humano-mulher', lines: ['Nossa dança tem um passo longo e dois curtos. Loooongo, curto, curto.', 'Cada pedra é um passo. Longe uma da outra, o passo demora. Perto, é ligeiro.', 'Bate o pé toda vez que a gente cair numa pedra.'], barks: ['Loooongo, curto, curto.', 'Três, dois, dois. Dá sete.'] },
    zone: { root: 62, bpm: 120, color: '#e2a336' }, mountains: { ranges: 3, height: 95, rough: 60, tint: '#7f8fa8', tintAmount: 50, shape: 27 },
    settings: { seagulls: { amount: 10, height: 60, style: 'clean' } as PatioSettings['seagulls'] },
  },
  {
    id: '5e7a0c11-0027-4e5a-9c0d-ec5a3b1e0027', name: '1960 Cairo - Escada que falta degrau', city: 'cairo-1960', game: 'scale',
    sky: sky(15.8, [[0, '#6aa0b8'], [0.4, '#b8c8b8'], [0.7, '#f4d69c'], [1, '#eba868']], { haze: 60, sunSize: 75 }), ground: 'desert',
    trees: [['palm', 240, 0.8, 0.3], ['palm', 1140, 1.02], ['palm', 1420, 0.9], ['palm', 3280, 1.06], ['palm', 3580, 0.92], ['palm', 4700, 1.04], ['palm', 5280, 0.98]],
    houses: { style: 'terraces', depth: 0.32, walls: ['#d6b57c', '#c99f66', '#dfc594', '#b98f5e'], roofs: ['#a07a4a', '#8f6a40'], look: { roof: 'flat', pitch: 8, floors: 2, wear: 44 }, row: row(-140, 14, [[400, 480], [440, 600], [380, 440], [420, 560], [400, 500], [450, 620], [390, 460], [430, 580], [400, 500], [440, 610], [390, 450], [420, 560]]) },
    who: { name: 'Pedreiro', breed: 'humano-homem', lines: ['Toda escala é uma escada. Nem todo degrau tem a mesma altura.', 'Escuta ela inteira. Depois me dá as pedras, uma por uma.', 'Baixa, média ou alta. A errada esfarela.'], barks: ['Esse degrau é mais alto que os outros.', 'Meio tom. Um tom. Um e meio.'] },
    zone: { root: 62, bpm: 88, scale: 'harmonicMinor', chordScale: 'harmonicMinor', color: '#d9c08c' }, mountains: { ranges: 2, height: 60, rough: 10, peak: 'wave', tint: '#c9a06a', tintAmount: 65, shape: 5 },
  },
  {
    id: '5e7a0c11-0028-4e5a-9c0d-ec5a3b1e0028', name: '1935 Ubud - Metade para cada um', city: 'ubud-1935', game: 'hocket', open: true,
    sky: sky(8, [[0, '#5a8fb0'], [0.4, '#a3c4bc'], [0.7, '#f3d8ae'], [1, '#f0ab8c']], { haze: 55 }), ground: 'meadow',
    trees: [['palm', 220, 0.8, 0.3], ['tule', 1500, 0.55, 0.2], ['palm', 1180, 1], ['palm', 3240, 1.04], ['tule', 3560, 0.6, 0.2], ['palm', 4660, 1.06], ['palm', 5280, 1]],
    houses: { style: 'folk', depth: 0.4, walls: ['#b5654a', '#c9855e', '#a8583f'], roofs: ['#5a4632', '#6b5236'], look: { roof: 'hip', floors: 1, windows: 1, wear: 35 }, row: [[-60, 380, 400], [440, 360, 360], [3080, 380, 400], [3780, 360, 380], [4820, 380, 400]] },
    props: [['banana', 800], ['garden', 3980], ['banana', 5320]],
    who: { name: 'Gamelanista', breed: 'humano-homem', lines: ['A melodia vai e volta que nem uma bola. Uma nota é tua, a outra é minha.', 'Quando a bola chegar do teu lado, bate nela.', 'Sozinha, eu fico do outro lado. Em duas, cada uma cuida do seu.'], barks: ['Não corre atrás. Espera chegar.', 'O teu silêncio é a minha nota.'] },
    zone: { root: 61, bpm: 100, color: '#e9c46a' }, mountains: { ranges: 3, height: 130, rough: 20, tint: '#4f7f78', tintAmount: 60, shape: 44 },
  },
]

export function lessonPhaseLayout(p: LessonPhase): PatioLayout {
  let n = 0
  const out: LayoutElement[] = [], tag = p.game
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-${tag}${++n}`, ...raw })!
    out.push(e)
    return e
  }
  // something standing on the floor, by its middle
  const stand = (kind: ElementKind, cx: number, params: LayoutElement['params'] = {}) => {
    const d = ELEMENT_DEFS[kind]
    return add(kind, { x: cx - d.w / 2, y: G - d.h, params: { ...createElement(kind, 0, 0).params, ...params } })
  }
  const { w, h } = LESSONS[p.game].size

  // ---------- the city: its ground, the houses across, what grows there ----------
  add('ground', { x: -700, y: G, w: WIDTH + 1400, h: 90, layer: 'back', solid: false, hard: false, params: { surface: { style: p.ground, points: FLAT, ...(p.rails ? { rails: true } : {}) } } })
  // where a house or a tree is seen from the middle of the game: the farther back, the less it moves away
  const behind = (x: number, hw: number, depth: number) => { const at = LESSON_GAME_X + (x - LESSON_GAME_X) * (1 - depth); return at < LESSON_GAME_X + w / 2 + 30 && at + hw > LESSON_GAME_X - w / 2 - 30 }
  p.houses?.row.forEach(([x, hw, hh, more], i) => (p.open && behind(x, hw, p.houses!.depth)) || add('house', { x, y: G + 4 - hh, w: hw, h: hh, layer: 'back', solid: false, depth: p.houses!.depth, params: { house: {
    ...housePreset(p.houses!.style, 1700 + i * 17), wall: p.houses!.walls[i % p.houses!.walls.length], roofColor: p.houses!.roofs[i % p.houses!.roofs.length], doorPosition: (['left', 'center', 'right'] as const)[i % 3], ...p.houses!.look, ...more } as HouseParams } }))
  p.trees?.forEach(([style, cx, k, depth = 0], i) => {
    const seed = 31 + i, size = treeDraftSize({ style, seed })
    if (p.open && behind(cx - size.w * k / 2, size.w * k, depth)) return
    add('tree', { x: cx - size.w * k / 2, y: G + 8 - size.h * k, w: size.w * k, h: size.h * k, layer: 'back', depth, params: { tree: { ...treePreset(style, seed), climbTrunk: false, walkBranches: false, walkCrown: false } } })
  })
  p.props?.forEach(([style, cx]) => { const s = FARM_PROP_SIZE[style]; add('farmprop', { x: cx - s.w / 2, y: G + 4 - s.h, w: s.w, h: s.h, layer: 'back', params: { farmProp: { style, flip: false } } }) })
  p.lamps?.x.forEach(cx => stand('streetlamp', cx, { streetlamp: { ...defaultStreetLamp('cap'), intensity: p.lamps!.intensity ?? 70, color: p.lamps!.color } }))

  // ---------- the way back and the start ----------
  out.push(patioPortal(`portal-${tag}-back1`, 130, G, DEFAULT_PATIO_TARGET, MENU_NAME))
  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: 420, y: G - entry.h + 6 })!)

  // ---------- who tells it, and the game ----------
  stand('npc', 1040, { npc: { ...defaultNpc(), name: p.who.name, breed: p.who.breed, face: -1, routine: 'stay', level: 2, barks: [...p.who.barks],
    lines: [...p.who.lines, ...(p.who.gives ? [p.who.gives[1]] : [])].map((text, i, all) => ({ id: `l${i + 1}`, who: 'npc' as const, text, to: i + 1 < all.length ? 'next' : 'end', choices: [], ...(p.who.gives && i === all.length - 1 ? { give: p.who.gives[0] } : {}) })) } })
  p.racks?.forEach(([item, cx]) => stand('rack', cx, { item, respawnDelay: 4 }))
  add('lesson', { x: LESSON_GAME_X - w / 2, y: G - h, params: { lesson: defaultLesson(p.game, p.values) } })

  // ---------- the table, that the game's Chave opens ----------
  add('chesstable', { x: LESSON_TABLE_X - CHESS_TABLE_BOX.w / 2, y: G - CHESS_TABLE_BOX.h, params: { chessTable: campaignChessTable(p.city) } })
  out.push(patioPortal(`portal-${tag}-back2`, WIDTH - 260, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // the key of the place, with no sound of its own: what is heard is the game
  add('zone', { x: 0, y: G - 1500, w: WIDTH, h: 1510, params: { zone: { ...defaultSoundZone(), name: p.name.split(' - ')[1], scale: 'major', chordScale: 'major', feel: 'straight', progression: [0], ...p.zone } } })

  return {
    v: LAYOUT_VERSION, elements: out.map(e => normalizeElement(storeElementPosition(e, SCREENS))!),
    settings: {
      screens: SCREENS, height: 1500, sky: { ...SKY_DEFAULT, follow: false, ...p.sky } as SkyParams, temple: false, sceneMusic: false, itemGlow: ITEM_GLOW_STANDARD,
      mountains: { ...MOUNTAINS_DEFAULT, ...p.mountains }, clouds: { ...CLOUDS_DEFAULT, amount: 30 },
      forest: { far: { ...FOREST_DEFAULT.far, show: false }, near: { ...FOREST_DEFAULT.near, show: false } },
      ...(p.skyline ? { skyline: { rows: [{ ...skylineRowFrom('cidade', 60), ...p.skyline }] } } : {}),
      ...p.settings,
    },
  }
}
