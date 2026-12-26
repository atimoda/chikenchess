// The buildings of the Pátio's far scenery (Configurações do Pátio → Prédios), saved with each Pátio in
// `settings.skyline`: up to SKYLINE_MAX_ROWS rows of buildings, each at a depth of its own among the mountains and
// the tree lines. Without it (or with no rows) there are none. Their colour comes from the sky at their depth (the
// hour, the haze), like the mountains; these settings shape them and tint them.
// The geometry: lib/pigchicken/skyline-draw.ts. The drawing: components/pigchicken/parallax.tsx. The panel:
// components/pigchicken/skyline-fields.tsx.

// the facade's pattern: windows, a grid of thin lines, thin vertical or horizontal stripes, a mix of those three (one per
// building), app windows with lines of code (a title bar with three dots on top), or server racks (data-centers)
import { isCityscape, type Cityscape } from './cityscape'
import { getLocale, hasTranslation, msg, t } from '../i18n'
export type SkylineFacade = 'janelas' | 'grade' | 'verticais' | 'horizontais' | 'misto' | 'codigo' | 'servidores'
export const SKYLINE_FACADES: Record<SkylineFacade, string> = {
  janelas: msg("Janelas"), grade: msg("Grade de linhas"), verticais: msg("Listras verticais"), horizontais: msg("Listras horizontais"), misto: msg("Misturado"),
  codigo: msg("Código"), servidores: msg("Servidores"),
}

// every number of a row: [min, max, step, label, hint]
export const SKYLINE_NUMS = {
  depth: [10, 88, 1, msg("Profundidade"), msg("Quão longe a fileira fica: perto, ela corre quase com o chão; longe, quase parada, atrás das montanhas.")],
  lift: [0, 100, 1, msg("Elevação"), msg("Sobe o chão da fileira, para os prédios aparecerem por cima do que está na frente.")],
  haze: [0, 100, 1, msg("Névoa"), msg("Quanto a névoa do céu clareia a fileira e sobe do pé dos prédios.")],
  density: [20, 300, 5, msg("Densidade"), msg("Quantos prédios em cada trecho. Acima de 100% eles se sobrepõem.")],
  height: [20, 500, 5, msg("Altura"), msg("A altura média dos prédios.")],
  heightVar: [0, 100, 1, msg("Variação de altura"), msg("O quanto as alturas mudam de um prédio para o outro.")],
  width: [30, 1000, 5, msg("Largura"), msg("A largura média dos prédios. Bem largos e altos viram data-centers.")],
  widthVar: [0, 100, 1, msg("Variação de largura"), msg("O quanto as larguras mudam de um prédio para o outro.")],
  gap: [0, 100, 1, msg("Vãos"), msg("O espaço entre um prédio e o próximo. 0: colados.")],
  cluster: [0, 100, 1, msg("Aglomerado"), msg("Junta os prédios em grupos com os mais altos no meio.")],
  setback: [0, 100, 1, msg("Recuos no topo"), msg("A parte dos prédios com um ou dois degraus mais estreitos no alto.")],
  annex: [0, 100, 1, msg("Anexos"), msg("A parte dos prédios com um bloco mais baixo colado ao lado.")],
  side: [0, 100, 1, msg("Lateral"), msg("A parte dos prédios com uma face lateral estreita, de topo inclinado, à direita.")],
  roof: [0, 100, 1, msg("Coisas no teto"), msg("Caixas e máquinas em cima dos prédios.")],
  antenna: [0, 100, 1, msg("Antenas"), msg("A parte dos prédios com uma antena.")],
  windowSize: [30, 300, 5, msg("Janelas"), msg("O tamanho das janelas, listras, linhas de código e servidores.")],
  windowGap: [30, 300, 5, msg("Espaço entre janelas"), msg("O espaço entre as janelas, listras e linhas.")],
  contrast: [0, 100, 1, msg("Contraste da fachada"), msg("O quanto o desenho da fachada se destaca da parede. 0: só a silhueta.")],
  lit: [0, 100, 1, msg("Luzes acesas"), msg("A parte das janelas, linhas de código ou luzes dos servidores acesas na cor das luzes.")],
  wallAmount: [0, 100, 1, msg("Cor"), msg("Quanto a cor escolhida tinge a parede. 0: só a luz do céu.")],
  faceAmount: [0, 100, 1, msg("Cor da fachada"), msg("Quanto a cor escolhida tinge o desenho da fachada.")],
} as const
export type SkylineNum = keyof typeof SKYLINE_NUMS

// model: the model the row started from (its sliders reset to that model's values)
export type SkylineRow = { show: boolean; model: SkylinePreset; facade: SkylineFacade; shape: number; wall: string; face: string; light: string } & Record<SkylineNum, number>
/** `city`: a real city's own towers behind everything (lib/pigchicken/cityscape.ts), with these rows or without any. */
export type SkylineParams = { rows: SkylineRow[]; city?: Cityscape }
export const SKYLINE_MAX_ROWS = 4
export const SKYLINE_SHAPES = 1000

// the models a row starts from (the panel's Modelo): every setting of the row
export type SkylinePreset = 'cidade' | 'flat' | 'codigo' | 'datacenter'
export const SKYLINE_PRESET_LABELS: Record<SkylinePreset, string> = { cidade: msg("Cidade"), flat: msg("Skyline flat"), codigo: msg("Torres de código"), datacenter: msg("Data-center") }
type RowShape = Omit<SkylineRow, 'show' | 'shape' | 'model'>
export const SKYLINE_PRESETS: Record<SkylinePreset, RowShape> = {
  cidade: {
    facade: 'janelas', depth: 50, lift: 0, haze: 50, density: 100, height: 100, heightVar: 55, width: 100, widthVar: 50, gap: 30, cluster: 40,
    setback: 30, annex: 30, side: 30, roof: 25, antenna: 20, windowSize: 100, windowGap: 100, contrast: 30, lit: 15,
    wall: '#3a3f5c', wallAmount: 0, face: '#fff1c9', faceAmount: 0, light: '#ffd27a',
  },
  flat: {
    facade: 'misto', depth: 60, lift: 0, haze: 70, density: 120, height: 120, heightVar: 60, width: 110, widthVar: 60, gap: 15, cluster: 50,
    setback: 50, annex: 50, side: 55, roof: 0, antenna: 0, windowSize: 90, windowGap: 100, contrast: 22, lit: 0,
    wall: '#5b2a4a', wallAmount: 0, face: '#e7a8c4', faceAmount: 0, light: '#ffd27a',
  },
  codigo: {
    facade: 'codigo', depth: 45, lift: 0, haze: 20, density: 100, height: 160, heightVar: 60, width: 140, widthVar: 70, gap: 10, cluster: 80,
    setback: 0, annex: 0, side: 0, roof: 0, antenna: 0, windowSize: 100, windowGap: 140, contrast: 40, lit: 18,
    wall: '#16223f', wallAmount: 75, face: '#8fb8ff', faceAmount: 60, light: '#e8c35a',
  },
  datacenter: {
    facade: 'servidores', depth: 70, lift: 0, haze: 60, density: 100, height: 260, heightVar: 20, width: 900, widthVar: 30, gap: 40, cluster: 0,
    setback: 10, annex: 70, side: 40, roof: 70, antenna: 10, windowSize: 80, windowGap: 100, contrast: 30, lit: 40,
    wall: '#1f2a33', wallAmount: 30, face: '#9fb3c8', faceAmount: 0, light: '#6fe3ff',
  },
}
export const skylineRowFrom = (preset: SkylinePreset, shape = 0): SkylineRow => ({ show: true, model: preset, shape, ...SKYLINE_PRESETS[preset] })
// which model a row still matches exactly (null: changed since)
export function skylinePresetOf(row: SkylineRow): SkylinePreset | null {
  for (const [id, p] of Object.entries(SKYLINE_PRESETS) as [SkylinePreset, RowShape][]) {
    if ((Object.keys(p) as (keyof RowShape)[]).every(k => p[k] === row[k])) return id
  }
  return null
}

const HEX = /^#[0-9a-f]{6}$/i
const num = (v: unknown, d: number, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : d
const hex = (v: unknown, d: string) => typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d

function normalizeRow(raw: unknown): SkylineRow {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, d = SKYLINE_PRESETS.cidade
  const out = {
    show: r.show !== false,
    model: typeof r.model === 'string' && r.model in SKYLINE_PRESETS ? r.model as SkylinePreset : 'cidade',
    facade: typeof r.facade === 'string' && r.facade in SKYLINE_FACADES ? r.facade as SkylineFacade : d.facade,
    shape: num(r.shape, 0, 0, SKYLINE_SHAPES - 1),
    wall: hex(r.wall, d.wall), face: hex(r.face, d.face), light: hex(r.light, d.light),
  } as SkylineRow
  for (const k of Object.keys(SKYLINE_NUMS) as SkylineNum[]) out[k] = num(r[k], d[k], SKYLINE_NUMS[k][0], SKYLINE_NUMS[k][1])
  return out
}

export function normalizeSkyline(raw: unknown): SkylineParams | undefined {
  const { rows, city } = (raw ?? {}) as { rows?: unknown; city?: unknown }, list = Array.isArray(rows) ? rows.slice(0, SKYLINE_MAX_ROWS).map(normalizeRow) : []
  if (!list.length && !isCityscape(city)) return undefined
  return { rows: list, ...(isCityscape(city) ? { city } : {}) }
}

// a row's depth (0 to 1, like the other layers)
export const skylineDepth = (row: SkylineRow) => row.depth / 100

// Where a row stands among the other layers of the backdrop (the panel's Posição): the gaps between the layers this
// Pátio shows (its mountain ranges and the Mata's lines, farthest first), each with the depth in its middle. A gap
// narrower than a step of Profundidade is left out. `layers`: backdropLayers() without the sky and the clouds.
export type SkylineSlot = { id: string; label: string; depth: number; lo: number; hi: number }
export function skylineSlots(layers: { label: string; depth: number }[]): SkylineSlot[] {
  const [min, max] = SKYLINE_NUMS.depth
  const ls = layers.map(l => ({ label: l.label, d: Math.round(l.depth * 100) })).sort((a, b) => b.d - a.d)
  // Portuguese (and the source texts) keep the articles: "Atrás das Montanhas 1", "Entre as Montanhas 1 e 2", "Na frente da Mata perto";
  // the other languages use the neutral forms below
  const neutral = getLocale() !== 'pt' && hasTranslation('Atrás: {layer}')
  const the = (l: string) => l.startsWith('Montanhas') ? `as ${l}` : `a ${l}`
  const pair = (a: string, b: string) => !neutral
    ? `Entre ${a.startsWith('Montanhas ') && b.startsWith('Montanhas ') ? `${the(a)} e ${b.slice(10)}` : `${the(a)} e ${the(b)}`}`
    : a.startsWith('Montanhas ') && b.startsWith('Montanhas ') ? t('Entre Montanhas {a} e {b}', { a: a.slice(10), b: b.slice(10) }) : t('Entre {a} e {b}', { a: t(a), b: t(b) })
  const out: SkylineSlot[] = []
  for (let k = 0; k <= ls.length; k++) {
    const hi = Math.min(max + 1, k === 0 ? Infinity : ls[k - 1].d), lo = Math.max(min - 1, k === ls.length ? -Infinity : ls[k].d)
    if (hi - lo < 2) continue
    const first = ls[0]?.label ?? '', last = ls[k - 1]?.label ?? ''
    const label = !ls.length ? t('Fundo') : k === 0 ? (neutral ? t('Atrás: {layer}', { layer: t(first) }) : `Atrás d${the(first)}`)
      : k === ls.length ? (neutral ? t('Na frente: {layer}', { layer: t(last) }) : `Na frente d${the(last)}`) : pair(ls[k - 1].label, ls[k].label)
    out.push({ id: `s${k}`, label, depth: Math.max(min, Math.min(max, Math.round((hi + lo) / 2))), lo, hi })
  }
  return out
}
// the gap a row's depth falls in (null: on a layer's own depth)
export const skylineSlotOf = (slots: SkylineSlot[], depth: number) => slots.find(s => depth > s.lo && depth < s.hi) ?? null
