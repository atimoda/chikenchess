// The Escalas editor's numbers, one set per instrument scale (lib/pigchicken/instrument-scales.ts). Every scale has
// its standby: after `standbyAfter` seconds with nobody playing it, the Escalas layer fades over `fadeTime` seconds
// down to `standbyVis` (0..100% of the layer), and the cell the aim is on keeps `aimedVis` more (0: it fades with the
// rest). The round charts also have their own shape: `ringSplit` (the reach where the inner ring ends and the outer
// begins) and `hole` (the empty middle, drawing only); the Campo harmônico has its `hole`. The Cordas soltas have
// how many strings there are, where along the radius they start and end, and how wide the harmonic's place in
// their middle is. The Estrela has how long its arms are (cells from the middle to a tip), how much of it shows and how much the notes
// outside the zone's scale show next to the ones in it. The Hangdrum scale has its Notas giratórias
// (lib/pigchicken/note-orbit.ts), for any instrument playing on it: how long a note played on one of its balls spins
// there (`hangSpin`), whether it flies there first (`hangTravel`) and whether a note cuts the one still ringing on the
// same ball (`hangChoke`); the two last are switches (0/1). The Flauta tripla has the aim's reach from which the
// drone joins the melody (`droneFrom`) and from which the harmony pipe joins them (`harmonyFrom`). The Marimbula has
// how many tongues (`tines`) and how long the shortest is next to the longest (`tineShort`). The Registros have the
// aim's reach from which its second band starts (`registerFrom`) and its third (`registerFrom2`). The Gaita has the aim's
// reach from which she blows instead of drawing (`blowFrom`). The Didgeridoo has the aim's reach up to which she sings
// into the tube (`voiceUntil`: the Voz ring; farther, the Boca ring). The Harpejji has how many strings go around her
// (`boardStrings`) and how many frets each has (`boardFrets`). The Violão has how many strings (`guitarStrings`) and
// how many frets each of them has (`guitarFrets`: the open string and its frets), and the Violão horizontal its own.
// Saved in this browser (like the Itens panel); "Salvar no game" writes data/pigchicken/default-scales.json.
import { msg, t } from '../i18n'
import DEFAULTS_FILE from '../../data/pigchicken/default-scales.json'
import { liveDefault, onGameDefault } from '../game-defaults'
import { deepDiff, effectiveTuning, keepLocalTuning, setLocalTuning, subscribeTuning, tuningLocked } from './patio-tuning'
import { CHART_HOLE, INSTRUMENT_SCALES, INSTRUMENT_SCALE_IDS, RING_SPLIT, STRINGS_DEFAULT, STRINGS_MAX, STRINGS_MIN, REGISTER_FROM_DEFAULT, HARMONICA_DEFAULT, DIDGE_DEFAULT, TINES_DEFAULT, TINES_MAX, TINES_MIN, TRIPLE_DEFAULT, type InstrumentScaleId } from './instrument-scales'
import { BASS_STRINGS, BASS_STRINGS_MAX, GUITAR_DEFAULT, GUITAR_FRETS_MAX, GUITAR_FRETS_MIN, GUITAR_STRINGS_MAX, GUITAR_STRINGS_MIN } from './guitar'
import { HARPEJJI_DEFAULT, HARPEJJI_FRETS_MAX, HARPEJJI_FRETS_MIN, HARPEJJI_STRINGS_MAX, HARPEJJI_STRINGS_MIN } from './harpejji'
import { SPIN_FOREVER, SPIN_NOTE, spinLabel } from './note-orbit'
import { STAR_ARM_DEFAULT, STAR_ARM_MAX, STAR_ARM_MIN, STAR_OFF_SCALE, STAR_OPACITY } from './star-grid'

export type ScaleParams = { standbyAfter: number; fadeTime: number; standbyVis: number; aimedVis: number; ringSplit: number; hole: number; strings: number; stringStart: number; stringEnd: number; harmonicWidth: number; starArm: number; starOpacity: number; starOffScale: number; hangSpin: number; hangTravel: number; hangChoke: number; droneFrom: number; harmonyFrom: number; tines: number; tineShort: number; registerFrom: number; registerFrom2: number; blowFrom: number; voiceUntil: number; boardStrings: number; boardFrets: number; guitarFrets: number; guitarStrings: number }
export type ScaleParamKey = keyof ScaleParams
export type ScaleParamMeta = { key: ScaleParamKey; label: string; min: number; max: number; step: number; unit: string; group: string; hint?: string; only?: InstrumentScaleId[]
  // toggle: a switch (0 = off, 1 = on); format: how the slider writes its value; shown: false hides it for now
  toggle?: boolean; format?: (v: number) => string; shown?: (p: ScaleParams) => boolean
}

export const SCALE_PARAM_GROUPS = [msg('Standby'), msg('Forma'), msg('Transparência'), msg('Notas giratórias')] as const
export const SCALE_PARAM_META: ScaleParamMeta[] = [
  { key: 'standbyAfter', label: msg('Fade out (standby) depois de'), min: 0.1, max: 3, step: 0.1, unit: 's', group: msg('Standby'), hint: msg('Tempo sem tocar o instrumento até a escala começar a sumir') },
  { key: 'fadeTime', label: msg('Tempo do fade out'), min: 0.1, max: 5, step: 0.1, unit: 's', group: msg('Standby'), hint: msg('Quanto o fade out dura') },
  { key: 'standbyVis', label: msg('Visibilidade em standby'), min: 0, max: 100, step: 1, unit: '%', group: msg('Standby'), hint: msg('Quanto da camada Escalas fica visível depois do fade out') },
  { key: 'aimedVis', label: msg('Visibilidade da célula mirada'), min: 0, max: 100, step: 1, unit: '%', group: msg('Standby'), hint: msg('Quanto a célula da mira fica acima do resto em standby; 0 = some junto com a escala') },
  { key: 'ringSplit', label: msg('Divisa dos anéis'), min: 0.3, max: 0.9, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Até onde vai o anel de dentro (fração do raio e do alcance da mira)'), only: ['fifths', 'tension'] },
  { key: 'hole', label: msg('Miolo vazio'), min: 0, max: 0.5, step: 0.01, unit: '', group: msg('Forma'), hint: msg('O vazio do meio (fração do raio); só o desenho'), only: ['fifths', 'tension', 'harmonic'] },
  { key: 'strings', label: msg('Cordas'), min: STRINGS_MIN, max: STRINGS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas cordas a harpa tem (uma por nota, a partir de um Dó)'), only: ['strings'] },
  { key: 'stringStart', label: msg('Começo das cordas'), min: 0.1, max: 0.45, step: 0.01, unit: '', group: msg('Forma'), hint: msg('Onde as cordas começam (fração do raio); abaixo disso, o toque é o bemol da corda'), only: ['strings'] },
  { key: 'stringEnd', label: msg('Fim das cordas'), min: 0.6, max: 0.95, step: 0.01, unit: '', group: msg('Forma'), hint: msg('Onde as cordas terminam (fração do raio); acima disso, o toque é o sustenido da corda'), only: ['strings'] },
  { key: 'starArm', label: msg('Níveis de notas'), min: STAR_ARM_MIN, max: STAR_ARM_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas casas vão do meio até cada ponta; a estrela fica do mesmo tamanho, então menos níveis = menos notas e casas maiores (8: a extensão do piano; 3: as 12 notas em umas 3 oitavas)'), only: ['star'] },
  { key: 'starOpacity', label: msg('Opacidade da estrela'), min: 0, max: 100, step: 1, unit: '%', group: msg('Transparência'), hint: msg('Quanto a estrela inteira aparece; as mãos, as notas tocadas e os anéis ficam por cima'), only: ['star'] },
  { key: 'starOffScale', label: msg('Notas fora da escala'), min: 0, max: 100, step: 1, unit: '%', group: msg('Transparência'), hint: msg('Quanto as notas que não são da escala da zona aparecem, perto das da escala (100 = iguais)'), only: ['star'] },
  { key: 'hangSpin', label: msg('Giro na bola'), min: 0, max: SPIN_FOREVER, step: 1, unit: '', group: msg('Notas giratórias'), hint: msg('A nota tocada numa bola fica girando dentro dela, em qualquer instrumento com esta escala; fora das bolas vai reta. Depois de 60 s: Duração da nota (a do instrumento) e ∞'), only: ['hang'], format: spinLabel },
  { key: 'hangTravel', label: msg('Nota é disparada até a região da nota'), min: 0, max: 1, step: 1, unit: '', group: msg('Notas giratórias'), hint: msg('Desligado: a nota já nasce girando na bola'), only: ['hang'], toggle: true, shown: p => p.hangSpin > 0 },
  { key: 'hangChoke', label: msg('Cada nota interrompe a anterior'), min: 0, max: 1, step: 1, unit: '', group: msg('Notas giratórias'), hint: msg('Tocar uma bola que ainda soa corta a nota anterior dela; bolas diferentes soam juntas'), only: ['hang'], toggle: true },
  { key: 'droneFrom', label: msg('Bordão entra a partir de'), min: 0.1, max: 0.9, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira (fração do raio) a partir do qual a flauta do bordão soa junto com a melodia; mais perto, só a melodia'), only: ['triple'] },
  { key: 'harmonyFrom', label: msg('Harmonia entra a partir de'), min: 0.1, max: 1, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira a partir do qual a terceira flauta (harmonia) soa também; o analógico esticado e as teclas tocam as três'), only: ['triple'] },
  { key: 'tines', label: msg('Madeirinhas'), min: TINES_MIN, max: TINES_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas teclas de madeira ficam em volta (uma por nota da escala da zona, a partir da tônica)'), only: ['marimbula'] },
  { key: 'tineShort', label: msg('Tamanho da mais curta'), min: 0.2, max: 1, step: 0.05, unit: '', group: msg('Forma'), hint: msg('O comprimento da madeirinha mais aguda em relação à mais grave (1 = todas iguais)'), only: ['marimbula'] },
  { key: 'registerFrom', label: msg('2ª faixa a partir de'), min: 0.1, max: 0.9, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira (fração do raio) a partir do qual a nota sobe para o segundo registro; mais perto, o registro grave'), only: ['registers'] },
  { key: 'registerFrom2', label: msg('3ª faixa a partir de'), min: 0.1, max: 1, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira a partir do qual a nota sobe para o terceiro registro (só nos instrumentos com 3 faixas, como o Clarinete)'), only: ['registers'] },
  { key: 'blowFrom', label: msg('Sopro a partir de'), min: 0.1, max: 0.9, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira (fração do raio) a partir do qual a gaita sopra (o acorde da tônica); mais perto, ela puxa (as outras notas da escala)'), only: ['harmonica'] },
  { key: 'voiceUntil', label: msg('Voz até'), min: 0.1, max: 0.9, step: 0.05, unit: '', group: msg('Forma'), hint: msg('Alcance da mira (fração do raio) até onde ela canta dentro do tubo (o anel Voz); mais longe, a boca molda o drone (o anel Boca, os harmônicos)'), only: ['didge'] },
  { key: 'boardStrings', label: msg('Cordas'), min: HARPEJJI_STRINGS_MIN, max: HARPEJJI_STRINGS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas cordas saem de cada lado dela, cada uma um tom inteiro acima da anterior, a partir de um Dó (6 cordas são uma oitava; 12 como no modelo U12, 16 no G16, 24 no K24)'), only: ['harpejji'] },
  { key: 'boardFrets', label: msg('Trastes'), min: HARPEJJI_FRETS_MIN, max: HARPEJJI_FRETS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantos trastes cada corda tem, um semitom cada, do mais perto dela ao mais longe (15 como no U12); mais trastes = mais notas e casas mais estreitas'), only: ['harpejji'] },
  { key: 'guitarStrings', label: msg('Cordas'), min: GUITAR_STRINGS_MIN, max: GUITAR_STRINGS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas cordas o violão tem: menos de 6 tiram as mais agudas; a 7ª fica uma quarta abaixo da mais grave e a 8ª uma quarta acima da mais aguda'), only: ['guitar', 'guitarRing'] },
  { key: 'guitarStrings', label: msg('Cordas'), min: BASS_STRINGS, max: BASS_STRINGS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas cordas o baixo tem: a 5ª fica uma quarta abaixo da mais grave (o Si grave) e a 6ª uma quarta acima da mais aguda'), only: ['bass', 'bassRing'] },
  { key: 'guitarFrets', label: msg('Trastes'), min: GUITAR_FRETS_MIN, max: GUITAR_FRETS_MAX, step: 1, unit: '', group: msg('Forma'), hint: msg('Quantas casas cada corda tem: a primeira é a corda solta e cada uma seguinte sobe um semitom (sem Notas cromáticas, um grau da escala da zona); mais casas = mais notas e casas mais estreitas'), only: ['guitar', 'guitarRing', 'bass', 'bassRing'] },
  { key: 'harmonicWidth', label: msg('Largura do harmônico'), min: 0.02, max: 0.2, step: 0.01, unit: '', group: msg('Forma'), hint: msg('Tamanho do ponto no meio da corda onde o toque sai como harmônico (fração do raio)'), only: ['strings'] },
]
export const scaleParamApplies = (m: ScaleParamMeta, id: InstrumentScaleId) => !m.only || m.only.includes(id)

const BASE: ScaleParams = { standbyAfter: 0.5, fadeTime: 1.5, standbyVis: 0, aimedVis: 33, ringSplit: RING_SPLIT, hole: CHART_HOLE, ...STRINGS_DEFAULT, starArm: STAR_ARM_DEFAULT, starOpacity: STAR_OPACITY, starOffScale: STAR_OFF_SCALE, hangSpin: SPIN_NOTE, hangTravel: 1, hangChoke: 1, ...TRIPLE_DEFAULT, ...TINES_DEFAULT, ...REGISTER_FROM_DEFAULT, ...HARMONICA_DEFAULT, ...DIDGE_DEFAULT, ...HARPEJJI_DEFAULT, ...GUITAR_DEFAULT }
const CODE_SCALES = Object.fromEntries(INSTRUMENT_SCALE_IDS.map(id => [id, { ...BASE, ...(id === 'bass' || id === 'bassRing' ? { guitarStrings: BASS_STRINGS } : {}) }])) as Record<InstrumentScaleId, ScaleParams>

const decimals = (step: number) => (String(step).split('.')[1] ?? '').length
const clean = (m: ScaleParamMeta, v: unknown, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Number((Math.round(Math.max(m.min, Math.min(m.max, v)) / m.step) * m.step).toFixed(decimals(m.step))) : d
function over(base: Record<InstrumentScaleId, ScaleParams>, raw: unknown): Record<InstrumentScaleId, ScaleParams> {
  const out = structuredClone(base)
  if (!raw || typeof raw !== 'object') return out
  INSTRUMENT_SCALE_IDS.forEach(id => {
    const s = (raw as Record<string, unknown>)[id]
    if (!s || typeof s !== 'object') return
    SCALE_PARAM_META.filter(m => scaleParamApplies(m, id)).forEach(m => { out[id][m.key] = clean(m, (s as Record<string, unknown>)[m.key], out[id][m.key]) })
  })
  return out
}

/** The game's default scale numbers: the code's, with data/pigchicken/default-scales.json over them. */
export const DEFAULT_SCALES = liveDefault('scales', DEFAULTS_FILE, raw => over(CODE_SCALES, raw))

/** The defaults file's content (what "Salvar no game" writes). */
export const scalesDefaultsFile = (scales: Record<InstrumentScaleId, ScaleParams>) =>
  Object.fromEntries(INSTRUMENT_SCALE_IDS.map(id => [id, Object.fromEntries(SCALE_PARAM_META.filter(m => scaleParamApplies(m, id)).map(m => [m.key, scales[id][m.key]]))]))

/** Why a defaults file is not valid (an unknown scale or field, or a value the game would change), or null. */
export function scalesFileProblem(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return t('O arquivo precisa ser um objeto com um campo por escala.')
  const applied = over(CODE_SCALES, value)
  for (const [id, fields] of Object.entries(value)) {
    if (!(INSTRUMENT_SCALE_IDS as string[]).includes(id)) return t('{id}: escala desconhecida.', { id })
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return t('{id}: precisa ser um objeto.', { id })
    for (const [key, v] of Object.entries(fields)) {
      if (!SCALE_PARAM_META.some(m => m.key === key && scaleParamApplies(m, id as InstrumentScaleId))) return t('{id}.{key}: campo desconhecido.', { id, key })
      if (applied[id as InstrumentScaleId][key as ScaleParamKey] !== v) return t('{id}.{key}: valor inválido ou fora dos limites.', { id, key })
    }
  }
  return null
}

// the shape numbers go to the scales themselves (the charts' ring split decides which ring the aim plays)
function apply(scales: Record<InstrumentScaleId, ScaleParams>) {
  INSTRUMENT_SCALE_IDS.forEach(id => { const p = scales[id]; INSTRUMENT_SCALES[id].shape = { ringSplit: p.ringSplit, hole: p.hole, strings: p.strings, stringStart: p.stringStart, stringEnd: p.stringEnd, harmonicWidth: p.harmonicWidth, starArm: p.starArm, starOpacity: p.starOpacity, starOffScale: p.starOffScale, droneFrom: p.droneFrom, harmonyFrom: p.harmonyFrom, tines: p.tines, tineShort: p.tineShort, registerFrom: p.registerFrom, registerFrom2: p.registerFrom2, blowFrom: p.blowFrom, voiceUntil: p.voiceUntil, boardStrings: p.boardStrings, boardFrets: p.boardFrets, guitarFrets: p.guitarFrets, guitarStrings: p.guitarStrings } })
}

const STORE = 'pigchicken-scales-v1'
const EVENT = 'pigchicken-scales'
let live: Record<InstrumentScaleId, ScaleParams> | null = null

// The numbers in three levels (lib/pigchicken/patio-tuning.ts): the game's, the open Pátio's over them (base) and
// this browser's over those (value)
export function scalesTuning() {
  const game = scalesDefaultsFile(DEFAULT_SCALES)
  return { game, ...effectiveTuning('scales', game, raw => scalesDefaultsFile(over(CODE_SCALES, raw))) }
}

export function loadScaleParams(): Record<InstrumentScaleId, ScaleParams> {
  // STORE (before 25/11: every scale as this browser had it) becomes this browser's changes once, and goes
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE) || 'null')
    if (saved) {
      setLocalTuning('scales', deepDiff(scalesDefaultsFile(DEFAULT_SCALES), scalesDefaultsFile(over(DEFAULT_SCALES, saved))))
      window.localStorage.removeItem(STORE)
    }
  } catch { /* storage unavailable */ }
  return over(CODE_SCALES, scalesTuning().value)
}

/** The numbers in use now (this browser's, loaded once). */
export function scaleParams(): Record<InstrumentScaleId, ScaleParams> {
  if (!live) { live = typeof window === 'undefined' ? structuredClone(DEFAULT_SCALES) : loadScaleParams(); apply(live) }
  return live
}

export function saveScaleParams(scales: Record<InstrumentScaleId, ScaleParams>) {
  if (tuningLocked()) return
  live = structuredClone(scales)
  apply(live)
  keepLocalTuning('scales', scalesTuning().base, scalesDefaultsFile(scales))
  window.dispatchEvent(new CustomEvent(EVENT))
}

// a new default saved in the game: the numbers this browser never changed follow it
const reload = () => { if (live && typeof window !== 'undefined') { live = loadScaleParams(); apply(live); window.dispatchEvent(new CustomEvent(EVENT)) } }
onGameDefault('scales', reload)
// another Pátio, or its own numbers saved into it (this browser's own changes come through saveScaleParams)
subscribeTuning(part => { if (part === 'scales' && live && JSON.stringify(scalesDefaultsFile(live)) !== JSON.stringify(scalesTuning().value)) reload() })

export function subscribeScaleParams(onChange: (scales: Record<InstrumentScaleId, ScaleParams>) => void) {
  const handler = () => onChange(scaleParams())
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}

// The scale the main player's instrument is on in the Pátio, announced when it changes (the Escalas panel follows it)
let heldScale: InstrumentScaleId | null = null
const HELD_EVENT = 'pigchicken-held-scale'
export function announceHeldScale(id: InstrumentScaleId | null) {
  if (id === heldScale) return
  heldScale = id
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(HELD_EVENT, { detail: id }))
}
export function subscribeHeldScale(onChange: (id: InstrumentScaleId | null) => void) {
  const handler = (e: Event) => onChange((e as CustomEvent<InstrumentScaleId | null>).detail)
  window.addEventListener(HELD_EVENT, handler)
  return () => window.removeEventListener(HELD_EVENT, handler)
}

// ---------- standby: how much of the layer shows, per player ----------
export type StandbyState = { idle: number; key: string; level: number }
export const newStandby = (): StandbyState => ({ idle: 0, key: '', level: 1 })
// coming back from standby takes this long (s): quick, but not a pop
const WAKE_TIME = 0.12

/**
 * One frame of a player's standby. `playing`: the instrument played this frame (Atirar or Golpe); `key`: what she
 * holds and on which scale (a change wakes the layer too); `keep`: Camadas → "Prevenir fadeout das escalas".
 * Returns the layer's strength for the whole scale and for the cell the aim is on (0..1 of the layer).
 */
export function standbyStep(s: StandbyState, p: ScaleParams, dt: number, playing: boolean, key: string, keep: boolean) {
  if (playing || key !== s.key) s.idle = 0
  else s.idle += dt
  s.key = key
  const t = keep ? 0 : Math.max(0, Math.min(1, (s.idle - p.standbyAfter) / Math.max(0.01, p.fadeTime)))
  const ease = t * t * (3 - 2 * t)
  const target = 1 - (1 - p.standbyVis / 100) * ease
  s.level = target >= s.level ? Math.min(target, s.level + dt / WAKE_TIME) : target
  return { all: s.level, aimed: Math.min(1, s.level + p.aimedVis / 100) }
}
