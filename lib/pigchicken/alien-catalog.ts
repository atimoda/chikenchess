// The aliens' catalogue: every alien a song can call is a variation, a base species (its art) plus its parameters:
// body (colour, size, life, points), movement, shot (size, glow, colour, trail, speed, a second note at an interval,
// an echo, the firing sound), rebate (whose transformations count, a scale of its own, a drum instead of a note),
// sounds (the physical and the musical death) and its undead (how long it lies, how fast it walks, the bird it
// becomes). The code brings one base per species and a first batch of variations; editing, duplicating and making
// new ones is kept like the Escalas: the game's default, the open Pátio's and this browser's (below).
import { msg } from '../i18n'
import type { Species } from './temple'
import { SPECIES } from './temple'
import type { MoveMode, ShotType, FireSound } from './note-stage'
import { SCALES, type ScaleId } from './music'
import type { RebateRule } from './transforms'
import { isRebateRule } from './transforms'
import { DEATH_SOUNDS, UNDEAD_DEFAULTS, type DeathSounds } from './undead'
import { isBirdId, type BirdId } from './birds'
import { VOICE_LABELS, type Drum, type VoiceId } from './synth'
import { liveDefault, onGameDefault } from '../game-defaults'
import { effectiveTuning, keepLocalTuning, setLocalTuning, setTuningMerge, subscribeTuning, tuningLocked } from './patio-tuning'
import DEFAULTS_FILE from '../../data/pigchicken/default-aliens.json'

export type CatalogSpecies = Exclude<Species, 'dragonHead'>
export const CATALOG_SPECIES: CatalogSpecies[] = ['jelly', 'lantern', 'shell', 'twin', 'mini', 'drum', 'dragon']

export type AlienShot = ShotType & {
  trail: number // how long its trail is (0..1)
  harmony: number // a second note fired with each one, this many scale steps above (0: none; 2: a third)
  echo: number // each note fired again this many beats later (0: none)
}
export type AlienVariant = {
  id: string; name: string
  species: CatalogSpecies // the art
  color: string
  size: number // ×, of the species' size
  hp: number; points: number
  magnet: number // Bullet Magnetism, %: how hard it pulls the players' shots and rebated notes toward itself (lib/pigchicken/aim-assist.ts)
  move: MoveMode
  zig: { amp: number; period: number } // zigue-zague: px to each side, beats per wave
  turn: number // espiral: degrees round her
  pass: number // passante: px of its closest pass
  after: number // beats after its last note until it touches her (the ones that come in)
  shot: AlienShot
  fire: FireSound
  rule: RebateRule | null // whose transformations count when its notes are rebated (null: the song's)
  scale: ScaleId | null // its rebated notes fit this scale (null: the song's)
  drum: Drum | null // percussion: a rebate plays this drum instead of a note
  voice: VoiceId | null // Timbre do rebate: its notes rebated with a weapon, the taco or the wing play this voice (an instrument in hand plays its own; null: Sinos)
  death: DeathSounds
  undead: { riseMin: number; riseMax: number; walkSpeed: number; bird: BirdId | null }
  builtin?: boolean // one of the code's (Padrão brings it back; it can't be deleted)
}

export const DRUM_OPTIONS: { value: Drum; label: string }[] = [
  { value: 'taiko', label: msg("Taiko") }, { value: 'wood', label: msg("Woodblock") }, { value: 'clap', label: msg("Palmas") }, { value: 'snare', label: msg("Caixa") },
  { value: 'kick', label: msg("Bumbo") }, { value: 'hat', label: msg("Chimbal") }, { value: 'openHat', label: msg("Chimbal aberto") }, { value: 'jingle', label: msg("Platinela") },
  { value: 'shaker', label: msg("Chocalho") }, { value: 'crash', label: msg("Prato") },
]
const isDrum = (v: unknown): v is Drum => DRUM_OPTIONS.some(d => d.value === v)
const isVoice = (v: unknown): v is VoiceId => typeof v === 'string' && v in VOICE_LABELS
const isScale = (v: unknown): v is ScaleId => typeof v === 'string' && v in SCALES
const MOVES: MoveMode[] = ['straight', 'zigzag', 'pass', 'spiral', 'still']

// ---------- the code's ----------

// each species' Bullet Magnetism (%): the big, slow ones pull more, the small and quick ones hardly at all
export const SPECIES_MAGNET: Record<CatalogSpecies, number> = { jelly: 15, lantern: 20, shell: 30, twin: 10, mini: 0, drum: 20, dragon: 25 }

// a species as it was before the catalogue (the test song's aliens)
export function baseVariant(sp: CatalogSpecies): AlienVariant {
  const d = SPECIES[sp]
  return {
    id: sp, name: d.name, species: sp, color: d.color, size: 1, hp: d.hp, points: d.points, magnet: SPECIES_MAGNET[sp],
    move: 'straight', zig: { amp: 60, period: 2 }, turn: 90, pass: 220, after: 2,
    shot: { size: 11, glow: 0.7, color: 'degree', speed: 260, trail: 0.3, harmony: 0, echo: 0 },
    fire: { voice: 'bells', vel: 0.07 }, rule: null, scale: null, drum: null, voice: null,
    death: structuredClone(DEATH_SOUNDS[sp] ?? DEATH_SOUNDS.horde),
    undead: { riseMin: UNDEAD_DEFAULTS.riseMin, riseMax: UNDEAD_DEFAULTS.riseMax, walkSpeed: UNDEAD_DEFAULTS.walkSpeed, bird: null },
    builtin: true,
  }
}
type Tweak = Omit<Partial<AlienVariant>, 'shot' | 'fire' | 'death' | 'undead'> & {
  shot?: Partial<AlienShot>; fire?: Partial<FireSound>; death?: Partial<DeathSounds>; undead?: Partial<AlienVariant['undead']>
}
function variant(sp: CatalogSpecies, id: string, name: string, t: Tweak): AlienVariant {
  const b = baseVariant(sp)
  return {
    ...b, ...t, id, name,
    shot: { ...b.shot, ...t.shot }, fire: { ...b.fire, ...t.fire }, death: { ...b.death, ...t.death }, undead: { ...b.undead, ...t.undead },
  }
}
const drumDeath = (drum: Drum, vel = 0.9) => ({ kind: 'drum' as const, drum, vel })

export const BUILTIN_VARIANTS: AlienVariant[] = [
  ...CATALOG_SPECIES.map(baseVariant),
  // Água-viva
  variant('jelly', 'jelly-sino', msg("Sino"), { magnet: 20, color: '#7bdff2', shot: { color: '#7bdff2', glow: 1, size: 9 }, fire: { voice: 'bells', vel: 0.12 }, death: { physical: drumDeath('wood'), musical: { kind: 'notes', voice: 'bells', shape: 'arp', octave: 2, vel: 0.5 } } }),
  variant('jelly', 'jelly-baixo', msg("Baixo"), { voice: 'bass', magnet: 55, color: '#5a4fcf', size: 1.25, hp: 45, shot: { size: 18, speed: 170, glow: 0.5 }, fire: { voice: 'bass', vel: 0.14 }, death: { physical: drumDeath('kick', 1), musical: { kind: 'notes', voice: 'bass', shape: 'note', octave: 0, vel: 0.7 } } }),
  variant('jelly', 'jelly-neon', msg("Neon"), { magnet: 8, color: '#7bd88f', move: 'zigzag', zig: { amp: 80, period: 2 }, shot: { glow: 1, trail: 1 } }),
  // Lanterna
  variant('lantern', 'lantern-flauta', msg("Flauta"), { voice: 'flute', magnet: 15, color: '#ffd166', after: 0.5, shot: { size: 7, speed: 330 }, fire: { voice: 'flute', vel: 0.1 }, death: { musical: { kind: 'notes', voice: 'flute', shape: 'arp', octave: 1, vel: 0.55 } } }),
  variant('lantern', 'lantern-brasa', msg("Brasa"), { magnet: 25, color: '#ff4d2d', shot: { color: '#ff6b35', glow: 0.9, echo: 1, trail: 0.6 }, death: { physical: drumDeath('crash', 0.6) } }),
  variant('lantern', 'lantern-papel', msg("Papel"), { voice: 'harp', magnet: 5, color: '#f4f1e8', move: 'pass', pass: 200, shot: { size: 9, glow: 0.4 }, fire: { voice: 'harp', vel: 0.08 }, death: { musical: { kind: 'notes', voice: 'harp', shape: 'note', octave: 1, vel: 0.5 } } }),
  // Casco
  variant('shell', 'shell-taiko', msg("Taiko"), { magnet: 33, hp: 160, shot: { size: 16, speed: 200, glow: 0.6 }, death: { physical: drumDeath('taiko', 1) }, drum: null }),
  // Ímã: pulls every shot and rebated note on the screen to itself (100%), so it holds a lot more harmony
  variant('shell', 'shell-ima', msg("Ímã"), { color: '#d62828', size: 1.3, hp: 400, points: 1500, magnet: 100, shot: { color: '#e5e5e5', glow: 0.8 }, fire: { voice: 'bells', vel: 0.1 }, death: { physical: drumDeath('crash', 1) } }),
  variant('shell', 'shell-bronze', msg("Bronze"), { magnet: 60, color: '#cd7f32', rule: 'travada', shot: { color: '#e9c46a' }, fire: { voice: 'bells', vel: 0.1 }, death: { physical: drumDeath('crash', 0.9) } }),
  // Gêmeos
  variant('twin', 'twin-tercas', msg("Terças"), { magnet: 12, color: '#4cc9f0', shot: { harmony: 2 } }),
  variant('twin', 'twin-eco', msg("Eco"), { magnet: 8, color: '#b5179e', shot: { echo: 0.5, trail: 0.5 } }),
  // Mini
  variant('mini', 'mini-chocalho', msg("Chocalho"), { color: '#ffd166', shot: { size: 6, echo: 0.25 }, fire: { voice: 'none', vel: 0 }, drum: 'shaker', death: { physical: drumDeath('shaker', 0.9) } }),
  variant('mini', 'mini-faisca', msg("Faísca"), { magnet: 3, color: '#f9f871', shot: { size: 5, speed: 480, glow: 1, color: '#fff3b0', trail: 0.8 } }),
  // Tambor: percussion only, a rebate is a beat
  variant('drum', 'drum-palmas', msg("Palmas"), { magnet: 15, color: '#f4a261', drum: 'clap', fire: { voice: 'none', vel: 0 }, death: { physical: drumDeath('clap', 1) } }),
  variant('drum', 'drum-caixa', msg("Caixa"), { color: '#e5e5e5', drum: 'snare', fire: { voice: 'none', vel: 0 }, death: { physical: drumDeath('snare', 1) } }),
  variant('drum', 'drum-bumbo', msg("Bumbo"), { magnet: 50, color: '#7a1c1c', size: 1.2, drum: 'kick', fire: { voice: 'none', vel: 0 }, shot: { size: 15, speed: 220 }, death: { physical: drumDeath('kick', 1) } }),
  // Banda (the example songs' instruments): a weapon, the taco or the wing rebating their notes plays the instrument
  variant('lantern', 'lantern-sax', msg("Sax"), { voice: 'sax', magnet: 15, color: '#e9a23b', shot: { color: '#e9a23b', glow: 0.9, size: 10, trail: 0.5 }, fire: { voice: 'sax', vel: 0.08 }, death: { physical: drumDeath('crash', 0.5), musical: { kind: 'notes', voice: 'sax', shape: 'arp', octave: 0, vel: 0.5 } } }),
  variant('lantern', 'lantern-trompete', msg("Trompete"), { voice: 'trumpet', magnet: 15, color: '#ffcf33', shot: { color: '#ffcf33', glow: 1, size: 10, speed: 300 }, fire: { voice: 'trumpet', vel: 0.08 }, death: { physical: drumDeath('crash', 0.6), musical: { kind: 'notes', voice: 'trumpet', shape: 'chord', octave: 0, vel: 0.5 } } }),
  variant('lantern', 'lantern-violino', msg("Violino"), { voice: 'violin', magnet: 12, color: '#c0392b', move: 'zigzag', zig: { amp: 50, period: 4 }, shot: { color: '#ff7b6b', glow: 0.8, trail: 0.9 }, fire: { voice: 'violin', vel: 0.07 }, death: { musical: { kind: 'notes', voice: 'violin', shape: 'arp', octave: 1, vel: 0.5 } } }),
  variant('jelly', 'jelly-violao', msg("Violão"), { voice: 'guitar', magnet: 15, color: '#d4a373', shot: { color: '#f2cc8f', size: 10 }, fire: { voice: 'guitar', vel: 0.09 }, death: { physical: drumDeath('wood'), musical: { kind: 'notes', voice: 'guitar', shape: 'arp', octave: 0, vel: 0.55 } } }),
  variant('jelly', 'jelly-teclado', msg("Teclado"), { voice: 'keys', magnet: 15, color: '#b388eb', shot: { color: '#cdb4f6', glow: 0.8 }, fire: { voice: 'keys', vel: 0.08 }, death: { musical: { kind: 'notes', voice: 'keys', shape: 'chord', octave: 0, vel: 0.5 } } }),
  variant('twin', 'twin-piano', msg("Piano"), { voice: 'grandPiano', magnet: 15, color: '#f4f1e8', shot: { color: 'degree', glow: 0.6, size: 10 }, fire: { voice: 'grandPiano', vel: 0.07 }, death: { musical: { kind: 'notes', voice: 'grandPiano', shape: 'chord', octave: 0, vel: 0.5 } } }),
  variant('mini', 'mini-pizzicato', msg("Pizzicato"), { voice: 'pizz', color: '#ff9e7a', shot: { size: 7, speed: 320 }, fire: { voice: 'pizz', vel: 0.08 }, death: { musical: { kind: 'notes', voice: 'pizz', shape: 'arp', octave: 1, vel: 0.5 } } }),
  variant('mini', 'mini-platinela', msg("Platinela"), { color: '#e5e5e5', shot: { size: 6 }, fire: { voice: 'none', vel: 0 }, drum: 'jingle', death: { physical: drumDeath('jingle', 0.9) } }),
  variant('drum', 'drum-chimbal', msg("Chimbal"), { color: '#c9d6df', size: 0.9, drum: 'hat', fire: { voice: 'none', vel: 0 }, shot: { size: 8, speed: 300 }, death: { physical: drumDeath('openHat', 1) } }),
  variant('drum', 'drum-prato', msg("Prato"), { magnet: 30, color: '#ffd166', size: 1.15, drum: 'crash', fire: { voice: 'none', vel: 0 }, shot: { size: 16, glow: 1 }, death: { physical: drumDeath('crash', 1) } }),
  // Dragão
  variant('dragon', 'dragon-fogo', msg("Fogo"), { magnet: 33, color: '#ff6b35', scale: 'harmonicMinor', shot: { color: '#ff6b35', glow: 1, trail: 0.8 } }),
  variant('dragon', 'dragon-jade', msg("Jade"), { color: '#6ee7b7', scale: 'majorPenta', shot: { color: '#6ee7b7' }, fire: { voice: 'bells', vel: 0.1 }, death: { musical: { kind: 'notes', voice: 'bells', shape: 'arp', octave: 1, vel: 0.5 } } }),
]
export const BUILTIN_BY_ID: Record<string, AlienVariant> = Object.fromEntries(BUILTIN_VARIANTS.map(v => [v.id, v]))

// ---------- the numbers (for the panel and for cleaning what was saved) ----------

export type VariantNumber = { path: string; label: string; min: number; max: number; step: number; unit?: string; group: string; hint?: string }
export const VARIANT_NUMBERS: VariantNumber[] = [
  { path: 'size', label: msg("Tamanho"), min: 0.5, max: 2, step: 0.05, unit: '×', group: msg("Corpo") },
  { path: 'hp', label: msg("Vida"), min: 1, max: 400, step: 1, group: msg("Corpo") },
  { path: 'points', label: msg("Pontos"), min: 0, max: 2000, step: 10, group: msg("Corpo") },
  { path: 'magnet', label: msg("Bullet Magnetism"), min: 0, max: 100, step: 1, unit: '%', group: msg("Corpo"), hint: msg("Puxa para ele os tiros e as notas rebatidas que passam perto, mais quanto mais perto; 100% suga todos da tela") },
  { path: 'after', label: msg("Tempos até encostar"), min: 0, max: 8, step: 0.5, group: msg("Movimento"), hint: msg("Depois da última nota, quanto falta para encostar nela (os que vêm até ela)") },
  { path: 'zig.amp', label: msg("Zigue-zague: largura"), min: 0, max: 200, step: 5, unit: 'px', group: msg("Movimento") },
  { path: 'zig.period', label: msg("Zigue-zague: período"), min: 0.25, max: 8, step: 0.25, unit: msg("tempos"), group: msg("Movimento") },
  { path: 'turn', label: msg("Espiral: volta"), min: -360, max: 360, step: 5, unit: '°', group: msg("Movimento") },
  { path: 'pass', label: msg("Passante: distância"), min: 60, max: 500, step: 10, unit: 'px', group: msg("Movimento") },
  { path: 'shot.size', label: msg("Tamanho do tiro"), min: 3, max: 24, step: 1, unit: 'px', group: msg("Tiro") },
  { path: 'shot.glow', label: msg("Brilho"), min: 0, max: 1, step: 0.05, group: msg("Tiro") },
  { path: 'shot.trail', label: msg("Rastro"), min: 0, max: 1, step: 0.05, group: msg("Tiro") },
  { path: 'shot.speed', label: msg("Velocidade"), min: 80, max: 700, step: 10, unit: 'px/s', group: msg("Tiro"), hint: msg("Quanto antes da hora ele atira") },
  { path: 'shot.harmony', label: msg("Intervalo (nota dupla)"), min: 0, max: 7, step: 1, unit: msg("graus"), group: msg("Tiro"), hint: msg("Cada nota sai com outra este tanto de graus acima (2 = terça; 0 = só uma)") },
  { path: 'shot.echo', label: msg("Eco"), min: 0, max: 4, step: 0.25, unit: msg("tempos"), group: msg("Tiro"), hint: msg("Cada nota sai de novo este tanto depois (0 = sem eco)") },
  { path: 'fire.vel', label: msg("Volume do disparo"), min: 0, max: 0.4, step: 0.01, group: msg("Tiro") },
  { path: 'death.physical.vel', label: msg("Morte física: volume"), min: 0.1, max: 1, step: 0.05, group: msg("Sons") },
  { path: 'death.musical.octave', label: msg("Morte musical: oitava"), min: -1, max: 3, step: 1, group: msg("Sons") },
  { path: 'death.musical.vel', label: msg("Morte musical: volume"), min: 0.1, max: 1, step: 0.05, group: msg("Sons") },
  { path: 'undead.riseMin', label: msg("Levanta depois de (mín.)"), min: 0, max: 120, step: 1, unit: 's', group: msg("Morto-vivo") },
  { path: 'undead.riseMax', label: msg("Levanta depois de (máx.)"), min: 0, max: 120, step: 1, unit: 's', group: msg("Morto-vivo") },
  { path: 'undead.walkSpeed', label: msg("Velocidade andando"), min: 0, max: 200, step: 5, unit: 'px/s', group: msg("Morto-vivo") },
]
export const VARIANT_GROUPS = [msg("Corpo"), msg("Movimento"), msg("Tiro"), msg("Rebate"), msg("Sons"), msg("Morto-vivo")]

export function getPath(o: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), o)
}
export function setPath(o: object, path: string, value: unknown) {
  const keys = path.split('.'), last = keys.pop() as string
  let cur = o as Record<string, unknown>
  for (const k of keys) { if (!cur[k] || typeof cur[k] !== 'object') return; cur = cur[k] as Record<string, unknown> }
  cur[last] = value
}

// a saved variation, cleaned: anything missing or wrong takes its species' base
export function normalizeVariant(v: unknown): AlienVariant | null {
  const s = v as Partial<AlienVariant> | null
  if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !s.id) return null
  const sp = CATALOG_SPECIES.includes(s.species as CatalogSpecies) ? (s.species as CatalogSpecies) : 'jelly'
  const out = structuredClone(BUILTIN_BY_ID[s.id]?.species === sp ? BUILTIN_BY_ID[s.id] : baseVariant(sp))
  out.id = s.id.slice(0, 60); out.species = sp
  out.builtin = !!BUILTIN_BY_ID[out.id]
  if (typeof s.name === 'string' && s.name.trim()) out.name = s.name.trim().slice(0, 40)
  if (typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color)) out.color = s.color
  for (const m of VARIANT_NUMBERS) {
    const n = getPath(s, m.path)
    if (typeof n === 'number' && Number.isFinite(n)) setPath(out, m.path, Math.min(m.max, Math.max(m.min, n)))
  }
  if (out.undead.riseMax < out.undead.riseMin) out.undead.riseMax = out.undead.riseMin
  if (MOVES.includes(s.move as MoveMode)) out.move = s.move as MoveMode
  const shotColor = s.shot?.color
  if (shotColor === 'degree' || (typeof shotColor === 'string' && /^#[0-9a-f]{6}$/i.test(shotColor))) out.shot.color = shotColor
  const fv = s.fire?.voice
  if (fv === 'none' || isVoice(fv)) out.fire.voice = fv
  if (s.rule === null || isRebateRule(s.rule)) out.rule = s.rule ?? null
  if (s.scale === null || isScale(s.scale)) out.scale = s.scale ?? null
  if (s.drum === null || isDrum(s.drum)) out.drum = s.drum ?? null
  if (s.voice === null || isVoice(s.voice)) out.voice = s.voice === 'bells' ? null : s.voice ?? null
  const ph = s.death?.physical
  if (ph?.kind === 'drum' && isDrum(ph.drum)) out.death.physical = { kind: 'drum', drum: ph.drum, vel: out.death.physical.vel }
  const mu = s.death?.musical
  if (mu?.kind === 'notes' && isVoice(mu.voice) && ['note', 'chord', 'arp'].includes(mu.shape)) {
    const prev = out.death.musical.kind === 'notes' ? out.death.musical : { octave: 1, vel: 0.6 }
    out.death.musical = { kind: 'notes', voice: mu.voice, shape: mu.shape, octave: prev.octave, vel: prev.vel }
  }
  const bird = s.undead?.bird
  if (bird === null || isBirdId(bird)) out.undead.bird = bird ?? null
  return out
}

// ---------- the catalogue: the game's, the Pátio's and this browser's ----------
// In three levels (lib/pigchicken/patio-tuning.ts, part 'aliens'): the game's default ("Salvar no game",
// data/pigchicken/default-aliens.json until the admin saves one), the open Pátio's variations over it ("Salvar no
// Pátio", settings.tuning.aliens) and this browser's own changes over those. A level keeps whole variations by id
// (null: one made in a level below and deleted here); a variation nobody changed follows the game's.

export type Catalog = AlienVariant[]
/** A catalogue by id, each variation as saved (without the builtin mark): what the levels are compared in. */
export type CatalogMap = Record<string, Omit<AlienVariant, 'builtin'>>
const OLD_STORE = 'pigchicken-aliens-v1' // until 18/12: this browser's own catalogue
const EVENT = 'pigchicken-aliens'
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const plain = (v: AlienVariant): Omit<AlienVariant, 'builtin'> => { const { builtin: _b, ...rest } = v; return rest }

// the code's ones (edited ones in their place), then the ones made here
export function mergeCatalog(saved: unknown): Catalog {
  const list = Array.isArray(saved) ? saved.map(normalizeVariant).filter((v): v is AlienVariant => !!v) : []
  const byId = new Map(list.map(v => [v.id, v]))
  return [...BUILTIN_VARIANTS.map(b => byId.get(b.id) ?? structuredClone(b)), ...[...byId.values()].filter(v => !BUILTIN_BY_ID[v.id])]
}
export const catalogMap = (c: Catalog): CatalogMap => Object.fromEntries(c.map(v => [v.id, plain(v)]))
const fromMap = (raw: unknown): Catalog => mergeCatalog(raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.values(raw) : null)
const fileVariants = (raw: unknown) => (raw && typeof raw === 'object' ? (raw as { variants?: unknown }).variants : null)

/** The defaults file's content (what "Salvar no game" writes): the variations that differ from the code's. */
export const aliensDefaultsFile = (c: Catalog) => ({ variants: c.filter(v => !v.builtin || !same(v, BUILTIN_BY_ID[v.id])).map(plain) })
/** The game's catalogue: the code's, with the saved default (or data/pigchicken/default-aliens.json) over it. */
export const DEFAULT_CATALOG: Catalog = liveDefault('aliens', DEFAULTS_FILE, raw => mergeCatalog(fileVariants(raw)))

/** What a level changes over the one below: the variations by id that differ (null: deleted here). */
export function catalogDiff(base: unknown, value: unknown): Record<string, unknown> | undefined {
  const b = (base ?? {}) as Record<string, unknown>, v = (value ?? {}) as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const id of Object.keys(v)) if (!same(b[id], v[id])) out[id] = structuredClone(v[id])
  for (const id of Object.keys(b)) if (!(id in v)) out[id] = null
  return Object.keys(out).length ? out : undefined
}
/** A level over the one below (catalogDiff's inverse). */
export function catalogOver(base: unknown, diff: unknown): CatalogMap {
  const out = structuredClone((base ?? {}) as CatalogMap)
  if (diff && typeof diff === 'object' && !Array.isArray(diff))
    for (const [id, v] of Object.entries(diff)) { if (v === null) delete out[id]; else if (v && typeof v === 'object') out[id] = structuredClone(v) as CatalogMap[string] }
  return out
}
setTuningMerge('aliens', { diff: catalogDiff, over: catalogOver })

/** The three levels as maps: the game's, the Pátio's over it (base) and this browser's over that (value). */
export function aliensTuning() {
  const game = catalogMap(DEFAULT_CATALOG)
  return { game, ...effectiveTuning('aliens', game, raw => catalogMap(fromMap(raw))) }
}

let live: Catalog | null = null
export function loadCatalog(): Catalog {
  if (live) return live
  if (typeof window === 'undefined') return structuredClone(DEFAULT_CATALOG)
  // the old catalogue of this browser (only what differed from the code) becomes this browser's changes once
  try {
    const old = JSON.parse(window.localStorage.getItem(OLD_STORE) || 'null')
    if (old) {
      setLocalTuning('aliens', catalogDiff(aliensTuning().base, catalogMap(mergeCatalog([...aliensDefaultsFile(DEFAULT_CATALOG).variants, ...(fileVariants(old) as unknown[] ?? [])]))))
      window.localStorage.removeItem(OLD_STORE)
    }
  } catch { /* storage unavailable */ }
  live = fromMap(aliensTuning().value)
  return live
}
/** This browser's catalogue now: its changes over the Pátio's are kept (none while the Pátio's Lock holds it). */
export function saveCatalog(c: Catalog) {
  if (tuningLocked()) return
  live = mergeCatalog(c)
  keepLocalTuning('aliens', aliensTuning().base, catalogMap(live))
  window.dispatchEvent(new CustomEvent(EVENT))
}
// a new default saved in the game, another Pátio or its own variations saved into it: read the levels again
const reload = () => {
  if (!live || typeof window === 'undefined') return
  const next = fromMap(aliensTuning().value)
  if (same(next, live)) return
  live = next
  window.dispatchEvent(new CustomEvent(EVENT))
}
onGameDefault('aliens', reload)
subscribeTuning(part => { if (part === 'aliens') reload() })
export function subscribeCatalog(onChange: (c: Catalog) => void) {
  const handler = () => onChange(loadCatalog())
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}

// a copy with a new id and name ("Sino 2")
export function duplicateVariant(c: Catalog, v: AlienVariant): AlienVariant {
  const ids = new Set(c.map(x => x.id)), names = new Set(c.map(x => x.name))
  let n = 2
  while (ids.has(`${v.id}-${n}`) || names.has(`${v.name} ${n}`)) n++
  return { ...structuredClone(v), id: `${v.id}-${n}`, name: `${v.name} ${n}`, builtin: false }
}

// the variation an alien of a song is: by its id, else its species' base
export function variantFor(c: Catalog, id: string | undefined, species: Species): AlienVariant {
  const sp: CatalogSpecies = species === 'dragonHead' ? 'dragon' : species
  return (id && c.find(v => v.id === id)) || c.find(v => v.id === sp) || baseVariant(sp)
}

// what an alien of this variation carries in its target's data (the combat reads its deaths and its undead from it)
export function variantData(v: AlienVariant) {
  return {
    kind: 'temple' as const, species: v.species, color: v.color, variant: v.id, size: v.size, magnet: v.magnet / 100,
    death: v.death, undead: v.undead,
  }
}
export const variantSize = (v: AlienVariant) => ({ w: SPECIES[v.species].w * v.size, h: SPECIES[v.species].h * v.size })
