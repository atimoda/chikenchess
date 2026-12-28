// The humanoid boneco (docs/mechanics/chicken/humanoid.md): people drawn on a skeleton of their own, as breeds of the
// Vestiário (class Humano). Flat folk style with no outlines: a big round head and a tunic body, loose limbs drawn as
// one curve through the joint. One skeleton with two tables of measures (adult, child); a zombie is the same person
// with another base pose and art. Rig units as the chicken's: feet at y = 0, up is negative, facing +x. F is the near
// limb (drawn in front), B the far one. Pure: the engine (engine.ts) poses and draws it, the Vestiário shows it at rest.
import { HUMAN_LOOK_UP, lookUpPivot, turnUp, type LookUp } from './look-up'
import type { Outfit } from './accessories'
import { hatMarks } from './gear-wear'
import type { ChickenArtVariant, ChickenSlot } from './look-art'
import { msg } from '../i18n'
import { dressedCapArt, dressedHairArt, dressedTorso, skirtArt, isDressHair, trimArt, type DressHair, type HumanCut, type HumanTrim } from './human-dress'

type P = [number, number]
const RAD = Math.PI / 180
const r2 = (n: number) => Math.round(n * 100) / 100
const pt = (p: P) => `${r2(p[0])} ${r2(p[1])}`
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const rgb = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
const mix = (a: string, b: string, k: number) => '#' + rgb(a).map((v, i) => Math.round(v * (1 - k) + rgb(b)[i] * k).toString(16).padStart(2, '0')).join('')
// toward black (k > 0) or white (k < 0)
const shade = (c: string, k: number) => mix(c, k > 0 ? '#000000' : '#ffffff', Math.abs(k))

// the chicken rig's shoulder (engine.ts, the wing's pivot): held items sit on it, so the engine brings it onto the
// humanoid's near shoulder
export const RIG_SHOULDER: P = [14, -120]

// ---------- skeleton ----------
// 15 bones: pelvis (the root), torso, head; each arm: upper arm, forearm, hand; each leg: thigh, shin, foot
export type HumanSkelId = 'adult' | 'child'
export type HumanSkel = {
  hip: number; thigh: number; shin: number; ankle: number; torso: number; neck: number; headR: number
  shoulderDrop: number; upper: number; fore: number; handR: number; legW: number; armW: number
  hipSep: number; shoulderSep: number; footBack: number; footFront: number; footH: number
}
export const HUMAN_SKEL: Record<HumanSkelId, HumanSkel> = {
  adult: { hip: 104, thigh: 50, shin: 50, ankle: 5, torso: 66, neck: 6, headR: 34, shoulderDrop: 9, upper: 37, fore: 35, handR: 7.5, legW: 12, armW: 10, hipSep: 3, shoulderSep: 2, footBack: 8, footFront: 17, footH: 10 },
  child: { hip: 63.5, thigh: 30, shin: 30, ankle: 4.5, torso: 44, neck: 4, headR: 30, shoulderDrop: 7, upper: 24, fore: 22, handR: 6.5, legW: 10.5, armW: 9, hipSep: 2.5, shoulderSep: 1.5, footBack: 7, footFront: 14, footH: 9 },
}
/** How tall a skeleton stands, to the top of the head (rig units). */
export const humanHeight = (sk: HumanSkel) => sk.hip + sk.torso + sk.neck + sk.headR * 1.86
// lengths of the movements are the adult's; a child's scale with its legs
const lenK = (sk: HumanSkel) => sk.thigh / 50

// ---------- what a person is made of ----------
// cap: the hat's color (bone, chapeu, gorro, cartola, quepe); capMarks: the shots it has taken (gear-wear.ts); tie: a hair tie, a hat's band or a beanie's cuff
export type HumanHair = { style: 'curto' | 'rabo' | 'coques' | 'bone' | 'careca' | 'black' | 'longo' | 'moicano' | 'chapeu' | 'gorro' | DressHair; color: string; tie?: string; cap?: string; messy?: boolean; capMarks?: number }
// cut: tailored (human-dress.ts), instead of the plain tunic
export type HumanTop = { color: string; hem: number; wt: number; wb: number; pattern?: 'grid' | 'stripes' | 'dots'; pat?: string; band?: string; torn?: boolean; cut?: HumanCut }
export type HumanLegs = { type: 'full' | 'shorts' | 'bare'; color?: string; shoes: string; torn?: boolean }
// what one Vestiário part brings (ChickenArtVariant.human): comb: the hair or hat; face: the skin and the face;
// torso: the skeleton, the tunic and the bearing (a zombie's); wing: the sleeves and hands; legs: legs and shoes
export type HumanPart = {
  hair?: HumanHair
  skin?: string; zombieFace?: boolean
  skel?: HumanSkelId; top?: HumanTop; zombiePose?: boolean
  trim?: HumanTrim
  sleeve?: number; sleeveColor?: string; tornSleeve?: boolean; limpHands?: boolean; glove?: HumanGlove; cuff?: string
  legs?: HumanLegs
}
// a glove from this share of the arm to the hand
export type HumanGlove = { color: string; from: number }
export type HumanSpec = {
  outfit?: Outfit; trim?: HumanTrim; glove?: HumanGlove; cuff?: string
  skel: HumanSkelId; skin: string; ink: string; zombieFace: boolean; zombiePose: boolean
  hair: HumanHair; top: HumanTop; sleeve: number; sleeveColor: string; tornSleeve: boolean; limpHands: boolean; legs: HumanLegs
}
type HumanSlots = { outfit?: Outfit } & Record<'comb' | 'face' | 'torso' | 'wing' | 'legs', { human?: HumanPart }>
/** The person a set of parts makes; null when its body (torso) is not a humanoid's. */
export function humanSpec(A: HumanSlots): HumanSpec | null {
  const body = A.torso.human
  if (!body?.skel || !body.top) return null
  const face = A.face.human, arm = A.wing.human, zf = !!face?.zombieFace
  return {
    ...(A.outfit && { outfit: A.outfit }), ...(face?.trim && { trim: face.trim }), ...(arm?.glove && { glove: arm.glove }), ...(arm?.cuff && { cuff: arm.cuff }),
    skel: body.skel, top: body.top, zombiePose: !!body.zombiePose,
    skin: face?.skin ?? '#dba06f', zombieFace: zf, ink: zf ? '#232b1c' : '#2b1a14',
    hair: A.comb.human?.hair ?? { style: 'curto', color: '#5a3521' },
    sleeve: arm?.sleeve ?? 1, sleeveColor: arm?.sleeveColor ?? body.top.color, tornSleeve: !!arm?.tornSleeve, limpHands: !!arm?.limpHands,
    legs: A.legs.human?.legs ?? { type: 'bare', shoes: '#27324a' },
  }
}

// ---------- expressions: mood, blink and talk are separate dials ----------
// brow: [near angle, far angle, lift] (angle > 0: the inner end goes down); eye and mouth: shapes
export type HumanMood = 'neutral' | 'happy' | 'angry' | 'scared' | 'smug' | 'shocked' | 'sad' | 'determined'
type MoodDef = { label: string; brow: [number, number, number]; browLift?: [number, number]; eye: 'dot' | 'arc' | 'wide' | 'half' | 'flat'; pupil?: number; eyeDrop?: number; mouth: string; blush?: number }
export const HUMAN_MOODS: Record<HumanMood, MoodDef> = {
  neutral: { label: msg('neutro'), brow: [0, 0, 0], eye: 'dot', mouth: 'smile' },
  happy: { label: msg('feliz'), brow: [-8, -8, -0.05], eye: 'arc', mouth: 'grin', blush: 1.4 },
  angry: { label: msg('bravo'), brow: [26, 26, 0.09], eye: 'dot', mouth: 'teeth' },
  scared: { label: msg('assustado'), brow: [-24, -24, -0.05], eye: 'wide', pupil: 0.05, mouth: 'wavy' },
  smug: { label: msg('convencido'), brow: [-4, 10, 0.02], browLift: [-0.1, 0.05], eye: 'half', mouth: 'smirk' },
  shocked: { label: msg('chocado'), brow: [-6, -6, -0.15], eye: 'wide', pupil: 0.07, mouth: 'o' },
  sad: { label: msg('triste'), brow: [-22, -22, 0.02], eye: 'dot', eyeDrop: 0.03, mouth: 'frown' },
  determined: { label: msg('determinado'), brow: [14, 14, 0.08], eye: 'flat', mouth: 'flat' },
}
export type HumanFace = { mood?: HumanMood; blink?: number; talk?: number }
// in head units (the head is a circle of radius 1 around 0 0), three-quarter view: both eyes, moved to the front
const EYES = [[0.18, -0.05, 1], [0.68, -0.05, 0.84]]
const MOUTH: P = [0.44, 0.42]
/** The face (head units) of a mood, with the eyes closed by `blink` and the mouth opened by `talk` (0 to 1). */
export function humanFaceArt(v: Pick<HumanSpec, 'skin' | 'ink' | 'zombieFace'>, f: HumanFace = {}) {
  const m = HUMAN_MOODS[f.mood ?? 'neutral'], ink = v.ink, z = v.zombieFace, blink = f.blink ?? 0, talk = f.talk ?? 0
  let s = ''
  if (!z) [[0.05, 0.25], [0.8, 0.22]].forEach(([x, y], i) => { s += `<ellipse cx="${x}" cy="${y}" rx="${i ? 0.11 : 0.15}" ry="0.09" fill="#ee6a5f" opacity="${r2(0.3 * (m.blush ?? 1))}"/>` })
  else s += `<ellipse cx="-0.3" cy="0.5" rx="0.22" ry="0.15" fill="${shade(v.skin, 0.16)}"/><ellipse cx="0.55" cy="-0.72" rx="0.16" ry="0.1" fill="${shade(v.skin, 0.16)}"/><path d="M-0.12 0.52 l0.2 0.12 M-0.08 0.66 l0.09 -0.16 M0 0.7 l0.09 -0.16" stroke="${shade(v.skin, 0.38)}" stroke-width="0.035" stroke-linecap="round" fill="none"/>`
  EYES.forEach(([x, y, k], i) => {
    let shape = m.eye
    // a zombie: the near eye wide open, the far one small
    if (z) shape = i === 0 ? 'wide' : shape === 'wide' ? 'dot' : shape
    const lift = m.brow[2] + (m.browLift ? m.browLift[i] : 0), ang = (i ? -1 : 1) * m.brow[i]
    const bl = (i ? 0.2 : 0.27) / 2, by = y - (shape === 'wide' ? 0.34 : 0.27) + lift
    s += `<path d="M${-bl} 0 L ${bl} 0" transform="translate(${x} ${r2(by)}) rotate(${ang})" stroke="${ink}" stroke-width="0.068" stroke-linecap="round"/>`
    let e = ''
    if (blink > 0.8) e = `<path d="M-0.11 0.02 L 0.11 0.02" stroke="${ink}" stroke-width="0.065" stroke-linecap="round"/>`
    else if (shape === 'arc') e = `<path d="M-0.12 0.05 Q 0 -0.15 0.12 0.05" stroke="${ink}" stroke-width="0.07" stroke-linecap="round" fill="none"/>`
    else if (shape === 'wide') {
      const big = z ? 1.15 : 1
      e = `<ellipse rx="${r2(0.145 * big)}" ry="${r2(0.17 * big * (1 - blink))}" fill="${z ? '#f3efc4' : '#fffaf0'}" stroke="${ink}" stroke-width="0.03"/><circle cx="${z ? 0.04 : 0.02}" cy="${z ? -0.03 : 0}" r="${z ? 0.04 : m.pupil ?? 0.06}" fill="${ink}"/>`
    } else {
      e = `<ellipse rx="0.085" ry="${r2(0.125 * (1 - blink))}" fill="${ink}"/>`
      if (shape === 'half') e += `<rect x="-0.15" y="-0.16" width="0.3" height="0.15" fill="${v.skin}"/><path d="M-0.12 -0.01 L 0.12 -0.01" stroke="${ink}" stroke-width="0.05" stroke-linecap="round"/>`
      if (shape === 'flat') e += `<rect x="-0.15" y="-0.17" width="0.3" height="0.1" fill="${v.skin}"/>`
    }
    if (z) e += `<path d="M-0.13 ${i ? 0.17 : 0.24} Q 0 ${i ? 0.24 : 0.32} 0.13 ${i ? 0.17 : 0.24}" stroke="${shade(v.skin, 0.3)}" stroke-width="0.05" stroke-linecap="round" fill="none"/>`
    s += `<g transform="translate(${x} ${r2(y + (m.eyeDrop ?? 0))}) scale(${k})">${e}</g>`
  })
  let mo = m.mouth
  // a zombie's neutral face is the zombie's: the jaw hanging
  if (z && mo === 'smile') mo = 'zombie'
  const red = '#7c2020', tongue = '#f0736a'
  let mouth = ''
  if (talk > 0.05) mouth = `<ellipse rx="${r2(0.1 + (mo === 'grin' ? 0.05 : 0))}" ry="${r2(0.04 + 0.12 * talk)}" fill="${red}"/><ellipse cx="0" cy="${r2(0.05 + 0.07 * talk)}" rx="0.06" ry="${r2(0.05 * talk)}" fill="${tongue}"/>`
  else if (mo === 'smile') mouth = `<path d="M-0.12 0 Q 0 0.08 0.12 0" stroke="${ink}" stroke-width="0.06" stroke-linecap="round" fill="none"/>`
  else if (mo === 'grin') mouth = `<path d="M-0.18 -0.05 Q 0 -0.01 0.18 -0.05 Q 0.14 0.2 0 0.2 Q -0.14 0.2 -0.18 -0.05 Z" fill="${red}"/><ellipse cx="0" cy="0.14" rx="0.08" ry="0.05" fill="${tongue}"/>`
  else if (mo === 'teeth') mouth = `<rect x="-0.16" y="-0.07" width="0.32" height="0.16" rx="0.05" fill="#fffaf0" stroke="${ink}" stroke-width="0.045"/><path d="M-0.06 -0.07 L -0.06 0.09 M0.05 -0.07 L 0.05 0.09 M-0.16 0.01 L 0.16 0.01" stroke="${ink}" stroke-width="0.03"/>`
  else if (mo === 'wavy') mouth = `<path d="M-0.16 0.02 q 0.04 -0.08 0.08 0 t 0.08 0 t 0.08 0 t 0.08 0" stroke="${ink}" stroke-width="0.055" stroke-linecap="round" fill="none"/>`
  else if (mo === 'smirk') mouth = `<path d="M-0.13 0.03 Q 0.04 0.1 0.17 -0.07" stroke="${ink}" stroke-width="0.06" stroke-linecap="round" fill="none"/>`
  else if (mo === 'o') mouth = `<ellipse rx="0.075" ry="0.1" fill="${red}"/>`
  else if (mo === 'frown') mouth = `<path d="M-0.12 0.06 Q 0 -0.06 0.12 0.06" stroke="${ink}" stroke-width="0.06" stroke-linecap="round" fill="none"/>`
  else if (mo === 'flat') mouth = `<path d="M-0.11 0.02 L 0.11 0" stroke="${ink}" stroke-width="0.065" stroke-linecap="round"/>`
  else if (mo === 'zombie') mouth = `<path d="M-0.17 -0.04 L 0.16 -0.07 Q 0.15 0.16 0.02 0.17 Q -0.13 0.17 -0.17 -0.04 Z" fill="#3a1f1c"/><path d="M-0.08 -0.05 l0.04 0.09 l0.05 -0.1 Z M0.06 0.16 l0.03 -0.08 l0.04 0.07 Z" fill="#f3efc4"/>`
  return s + `<g transform="translate(${MOUTH[0]} ${MOUTH[1]})">${mouth}</g>`
}

// ---------- expressions by situation ----------
// What happens to her in the game picks her mood. The cues are in priority order: the first one that is on (or was
// until `linger` seconds ago) gives the face; with none, the neutral one. `talk` opens the mouth with the mood.
export type HumanCue = 'hurt' | 'blast' | 'heavy' | 'swing' | 'charged' | 'charge' | 'fire' | 'slam' | 'dive' | 'fall' | 'weak' | 'eat' | 'calm' | 'fizz' | 'seat' | 'leap' | 'run' | 'sneak'
export type HumanCueDef = { mood: HumanMood; talk?: number; linger?: number }
export const HUMAN_CUES: HumanCue[] = ['hurt', 'blast', 'heavy', 'swing', 'charged', 'charge', 'fire', 'slam', 'dive', 'fall', 'weak', 'eat', 'calm', 'fizz', 'seat', 'leap', 'run', 'sneak']
export const HUMAN_EXPRESSIONS: Record<HumanCue, HumanCueDef> = {
  hurt: { mood: 'shocked', linger: 0.45 },
  blast: { mood: 'scared' },
  heavy: { mood: 'angry', talk: 1, linger: 0.3 },
  swing: { mood: 'angry', linger: 0.3 },
  charged: { mood: 'angry' },
  charge: { mood: 'determined' },
  fire: { mood: 'determined', linger: 0.4 },
  slam: { mood: 'determined' },
  dive: { mood: 'determined' },
  fall: { mood: 'scared' },
  weak: { mood: 'sad' },
  eat: { mood: 'happy', talk: 0.8 },
  calm: { mood: 'happy' },
  fizz: { mood: 'happy' },
  seat: { mood: 'happy' },
  leap: { mood: 'happy' },
  run: { mood: 'determined' },
  sneak: { mood: 'smug' },
}
// fallScare: how long she has been coming down before a long fall scares her (seconds); weakHp: the share of her
// health under which she looks sad; mix: how long a change of movement blends (seconds); landMix: how long she takes
// to come out of the crouch that absorbs the running leap's landing
export type HumanFeel = { fallScare: number; weakHp: number; mix: number; landMix: number }
export const HUMAN_FEEL: HumanFeel = { fallScare: 0.55, weakHp: 0.3, mix: 0.14, landMix: 0.26 }
// what the engine knows of her this frame
export type HumanSituation = {
  state: string; gait: HumanGaitId | null; leap?: boolean
  /** she took damage in this frame */
  hurt?: boolean
  /** thrown by a blast, still in the air */
  blast?: boolean
  /** a blow going (Golpe, a staff's, the Soco), and whether it is the strong one */
  swing?: boolean; heavy?: boolean
  /** a strong blow, a throw or a bow being charged: 0..1, or null with none */
  charge?: number | null
  /** a shot going off (the held item kicking back) */
  fire?: boolean
  /** seconds she has been falling */
  fallT?: number
  /** her health left, 0..1 */
  hp?: number
  eat?: boolean; calm?: boolean; fizz?: boolean; seat?: boolean
}
/** The cues that are on in this situation. */
export function humanCues(s: HumanSituation): HumanCue[] {
  const on: HumanCue[] = []
  if (s.hurt) on.push('hurt')
  if (s.blast) on.push('blast')
  if (s.swing) on.push(s.heavy ? 'heavy' : 'swing')
  if (s.charge != null) on.push(s.charge >= 1 ? 'charged' : 'charge')
  if (s.fire) on.push('fire')
  if (s.state === 'shock') on.push('slam')
  if (s.state === 'fastFall') on.push('dive')
  else if ((s.fallT ?? 0) >= HUMAN_FEEL.fallScare) on.push('fall')
  if ((s.hp ?? 1) < HUMAN_FEEL.weakHp) on.push('weak')
  if (s.eat) on.push('eat')
  if (s.calm) on.push('calm')
  if (s.fizz) on.push('fizz')
  if (s.seat) on.push('seat')
  if (s.leap && s.state !== 'fastFall') on.push('leap')
  if (s.gait === 'run') on.push('run')
  if (s.gait === 'crouch' || s.gait === 'brood') on.push('sneak')
  return on
}
/** Seconds since each cue was last on (0: on now), stepped by `dt` with the cues on in this frame. */
export type HumanCueClock = Partial<Record<HumanCue, number>>
export function humanCueStep(clock: HumanCueClock, on: HumanCue[], dt: number) {
  for (const c of HUMAN_CUES) { const ago = clock[c]; if (ago !== undefined) clock[c] = ago + dt }
  for (const c of on) clock[c] = 0
  return clock
}
// a zombie feels no fear, sadness or joy: only the faces of a fight show on it
const ZOMBIE_MOODS: HumanMood[] = ['angry', 'determined', 'shocked']
/** The face of this moment: the first cue in priority order that is on or still lingering. */
export function humanExpression(clock: HumanCueClock, v: Pick<HumanSpec, 'zombieFace'>, table: Record<HumanCue, HumanCueDef> = HUMAN_EXPRESSIONS): { cue: HumanCue | null; mood: HumanMood; talk: number } {
  for (const c of HUMAN_CUES) {
    const ago = clock[c], d = table[c]
    if (ago === undefined || ago > (d.linger ?? 0)) continue
    if (v.zombieFace && !ZOMBIE_MOODS.includes(d.mood)) continue
    return { cue: c, mood: d.mood, talk: d.talk ?? 0 }
  }
  return { cue: null, mood: 'neutral', talk: 0 }
}
/** Speaking (a chat message): how open the mouth is `t` seconds into it, in three steps so the face is redrawn little. */
export function humanTalk(t: number) {
  const w = Math.sin(t * Math.PI * 2 * 4.5) * 0.6 + Math.sin(t * Math.PI * 2 * 7.3) * 0.4
  return w > 0.35 ? 1 : w > -0.25 ? 0.5 : 0
}
/** How long she speaks a message of `chars` characters (seconds). */
export const humanTalkTime = (chars: number) => Math.min(4, Math.max(0.6, chars * 0.07))

// hair and hats, in head units; back: behind the head, front: over it
function dressedHair(v: HumanSpec) {
  const hair = v.outfit?.hat ? bareHair(v.hair) : v.hair
  const art = hairArt(hair), trim = v.trim ? trimArt(v.trim, v.skin) : null
  return { back: art.back, under: trim?.under ?? '', trim: trim?.over ?? '', front: art.front + (v.outfit?.head ?? '') }
}
/** The same hair without the hat that comes with it. */
export const bareHair = (h: HumanHair): HumanHair => h.cap ? { ...h, style: 'curto', cap: undefined, capMarks: undefined } : h
// the hat that comes with the hair, in head units
function capArt(h: HumanHair) {
  if (isDressHair(h.style)) return dressedCapArt(h)
  const cap = h.cap ?? { bone: '#e5402a', chapeu: '#e3c26b', gorro: '#27a35a' }[h.style as string]
  if (!cap) return ''
  if (h.style === 'bone') return `<path d="M0.7 -0.63 Q 1.3 -0.68 1.68 -0.42 Q 1.2 -0.45 0.84 -0.4 Z" fill="${shade(cap, 0.22)}"/><path d="M-1.06 -0.22 A 1.083 1.083 0 0 1 0.92 -0.57 Z" fill="${cap}"/><circle cx="-0.2" cy="-1.07" r="0.09" fill="${shade(cap, 0.22)}"/>`
  if (h.style === 'chapeu') return `<ellipse cx="-0.02" cy="-0.6" rx="1.62" ry="0.27" fill="${shade(cap, 0.14)}"/><path d="M-0.84 -0.64 Q -0.86 -1.52 -0.04 -1.52 Q 0.78 -1.52 0.76 -0.64 Q -0.04 -0.5 -0.84 -0.64 Z" fill="${cap}"/><path d="M-0.84 -0.8 Q -0.04 -0.66 0.76 -0.8 L 0.76 -0.64 Q -0.04 -0.5 -0.84 -0.64 Z" fill="${h.tie ?? shade(cap, 0.3)}"/>`
  if (h.style === 'gorro') return `<path d="M-1.07 -0.2 A 1.085 1.085 0 0 1 0.96 -0.52 L 0.9 -0.3 Q 0 -0.62 -1.05 0.04 Z" fill="${cap}"/><path d="M-1.1 -0.16 Q 0 -0.86 0.98 -0.56 L 0.92 -0.28 Q 0 -0.56 -1.06 0.1 Z" fill="${h.tie ?? shade(cap, -0.3)}"/><circle cx="-0.22" cy="-1.14" r="0.19" fill="${h.tie ?? shade(cap, -0.3)}"/>`
  return ''
}
const capWear = (h: HumanHair) => h.capMarks ? `<g transform="translate(-0.05 ${h.style === 'chapeu' || h.style === 'cartola' ? -0.62 : -0.42}) scale(0.033)">${hatMarks(h.capMarks)}</g>` : ''
const wornCap = (h: HumanHair) => capArt(h) + capWear(h)
/** The hat that comes with this hair, on its own, with `marks` shots on it (null: none). */
export const hairCap = (h: HumanHair, marks = 0) => h.cap ? wornCap({ ...h, capMarks: marks }) : null
function hairArt(h: HumanHair) {
  if (isDressHair(h.style)) return dressedHairArt(h, capWear(h))
  const c = h.color, z = !!h.messy
  let back = '', front = ''
  if (h.style === 'curto') front = `<path d="M-1.035 0.1 A 1.04 1.04 0 0 1 0.84 -0.61 Q 0.52 -0.5 0.22 -0.58 Q -0.22 -0.68 -0.4 -0.28 Q -0.46 -0.05 -0.56 0.12 Q -0.8 0.22 -1.035 0.1 Z" fill="${c}"/>`
  if (h.style === 'rabo') {
    back = `<g transform="rotate(${z ? 38 : 0} -0.75 -0.7)"><path d="M-0.5 -0.84 C -1.05 -1.6 -2 -1.25 -1.86 -0.28 C -1.62 -0.8 -1.3 -0.74 -0.9 -0.4 Z" fill="${c}"/></g>`
    front = `<path d="M-1.03 0.3 A 1.07 1.07 0 0 1 0.82 -0.69 Q 0.5 -0.4 0.04 -0.5 Q -0.34 -0.52 -0.46 -0.1 Q -0.52 0.22 -0.66 0.44 Q -0.86 0.46 -1.03 0.3 Z" fill="${c}"/><circle cx="-0.74" cy="-0.72" r="0.13" fill="${h.tie ?? c}"/>`
  }
  if (h.style === 'coques') {
    back = `<circle cx="0.22" cy="-1.06" r="0.3" fill="${c}"/>`
    front = `<path d="M-1.03 0.3 A 1.07 1.07 0 0 1 0.87 -0.62 L 0.8 -0.45 Q 0.3 -0.4 -0.3 -0.45 Q -0.44 -0.1 -0.52 0.25 Q -0.6 0.5 -0.72 0.56 Q -0.9 0.5 -1.03 0.3 Z" fill="${c}"/><circle cx="-0.7" cy="-0.92" r="0.38" fill="${c}"/><path d="M-0.92 -0.66 Q -0.72 -0.56 -0.46 -0.7" stroke="${h.tie ?? c}" stroke-width="0.09" stroke-linecap="round" fill="none"/>`
  }
  if (h.style === 'bone') {
    front = `<path d="M-1.03 0.16 A 1.04 1.04 0 0 1 -0.7 -0.77 L -0.3 -0.3 Q -0.44 0 -0.56 0.18 Q -0.8 0.26 -1.03 0.16 Z" fill="${c}"/>` +
      `<g transform="rotate(${z ? -14 : 0})">${wornCap(h)}</g>`
  }
  // bald: a zombie keeps a few strands
  if (h.style === 'careca' && z) front = `<path d="M-0.55 -0.86 q -0.3 -0.5 -0.62 -0.2 M-0.2 -0.99 q 0 -0.5 -0.34 -0.36 M0.15 -1 q 0.24 -0.4 0.46 -0.1" stroke="${c}" stroke-width="0.07" stroke-linecap="round" fill="none"/>`
  if (h.style === 'black') {
    back = `<circle cx="-0.3" cy="-0.42" r="${z ? 1.2 : 1.3}" fill="${c}"/>`
    front = `<path d="M-1.035 0.1 A 1.04 1.04 0 0 1 0.86 -0.56 Q 0.5 -0.62 0.2 -0.56 Q -0.28 -0.5 -0.42 -0.16 Q -0.48 0.02 -0.56 0.14 Q -0.8 0.24 -1.035 0.1 Z" fill="${c}"/>`
  }
  if (h.style === 'longo') {
    back = `<path d="M-0.72 -0.78 C -1.5 -0.5 -1.62 0.9 -1.3 ${z ? 1.5 : 1.85} L -0.92 ${z ? 1.3 : 1.62} L -0.7 ${z ? 1.62 : 1.9} L -0.34 1.5 C -0.5 0.9 -0.5 0.2 -0.3 -0.4 Z" fill="${c}"/>`
    front = `<path d="M-1.03 0.34 A 1.07 1.07 0 0 1 0.84 -0.66 Q 0.5 -0.34 0.06 -0.46 Q -0.3 -0.5 -0.42 -0.06 Q -0.48 0.3 -0.6 0.56 Q -0.84 0.56 -1.03 0.34 Z" fill="${c}"/>`
  }
  if (h.style === 'moicano') front = `<path d="M0.62 -0.8 L 0.5 -1.42 L 0.26 -0.98 L 0.06 -1.62 L -0.2 -1.03 L -0.46 -1.56 L -0.64 -0.94 L -0.98 -1.22 L -0.92 -0.5 Q -0.2 -1.12 0.62 -0.8 Z" fill="${c}"/>`
  if (h.style === 'chapeu') {
    front = `<path d="M-1.03 0.2 A 1.04 1.04 0 0 1 -0.86 -0.56 L -0.36 -0.3 Q -0.46 0.04 -0.58 0.22 Q -0.82 0.3 -1.03 0.2 Z" fill="${c}"/>` +
      `<g transform="rotate(${z ? -11 : -5})">${wornCap(h)}</g>`
  }
  if (h.style === 'gorro') {
    front = `<path d="M-1.02 0.24 A 1.04 1.04 0 0 1 -0.92 -0.4 L -0.4 -0.26 Q -0.48 0.06 -0.6 0.26 Q -0.82 0.32 -1.02 0.24 Z" fill="${c}"/>` +
      `<g transform="rotate(${z ? -9 : 0})">${wornCap(h)}</g>`
  }
  if (z && h.style !== 'careca' && h.style !== 'chapeu' && h.style !== 'gorro') front += `<path d="M-0.5 -0.95 l-0.22 -0.36 l0.36 0.2 Z M-0.86 -0.62 l-0.4 -0.14 l0.3 0.3 Z M0.1 -1.03 l0.1 -0.34 l0.16 0.3 Z" fill="${c}"/>`
  return { back, front }
}

// ---------- a pose and its joints ----------
// foot: the ankle's place from the root on the ground (x forward, y up) and the foot's pitch (degrees, > 0: toe down)
export type HumanFoot = { x: number; y: number; pitch: number }
// arm: `a` from hanging straight down (forward is positive) and the elbow's bend `b` (degrees); or `to`: the point
// (rig units) its hand goes to, the elbow bending to reach it
export type HumanArm = { a: number; b: number; to?: P | null }
export type HumanPose = { lookUp?: LookUp; rootLift: number; hipDx: number; hipDrop: number; lean: number; head: number; footF: HumanFoot; footB: HumanFoot; armF: HumanArm; armB: HumanArm }
export type HumanJoints = {
  pelvis: P; neck: P; head: P; headDeg: number; leanDeg: number; mouth: P
  hipF: P; kneeF: P; ankleF: P; pitchF: number; hipB: P; kneeB: P; ankleB: P; pitchB: number
  shoulderF: P; elbowF: P; wristF: P; shoulderB: P; elbowB: P; wristB: P
}
// a two-bone limb from a to b: the joint between and the end it reaches. turn > 0: from the first bone to the second
// the limb turns clockwise on the screen (a knee points forward); < 0: the other way (an elbow points back)
function ik(a: P, b: P, l1: number, l2: number, turn: number): { mid: P; end: P } {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  let d = Math.hypot(dx, dy) || 1e-3, end = b
  const max = l1 + l2 - 0.01, min = Math.abs(l1 - l2) + 0.01
  if (d > max) { end = [a[0] + dx * max / d, a[1] + dy * max / d]; d = max }
  if (d < min) { end = [a[0] + dx * min / d, a[1] + dy * min / d]; d = min }
  const base = Math.atan2(end[1] - a[1], end[0] - a[0]), off = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1))
  const cand = [base - off, base + off].map(g => [a[0] + l1 * Math.cos(g), a[1] + l1 * Math.sin(g)] as P)
  const cross = (k: P) => ((k[0] - a[0]) * (end[1] - k[1]) - (k[1] - a[1]) * (end[0] - k[0])) * turn
  return { mid: cross(cand[0]) >= cross(cand[1]) ? cand[0] : cand[1], end }
}
/** Every joint of a skeleton in a pose (rig units). A foot on the ground stays there: the hips come down to it. */
export function humanSolve(sk: HumanSkel, pose: HumanPose): HumanJoints {
  const L = pose.lean * RAD
  const pel: P = [pose.hipDx, -(sk.hip - pose.hipDrop) - pose.rootLift]
  const feet = { F: pose.footF, B: pose.footB }, hipX = { F: -sk.hipSep, B: sk.hipSep }
  const reachMax = (sk.thigh + sk.shin) * 0.995
  for (const k of ['F', 'B'] as const) {
    const f = feet[k]
    if (f.y > 0.5) continue
    const dx = f.x - (pel[0] + hipX[k])
    if (Math.abs(dx) < reachMax) pel[1] = Math.max(pel[1], -sk.ankle - Math.sqrt(reachMax * reachMax - dx * dx))
  }
  const up: P = [Math.sin(L), -Math.cos(L)]
  const neck: P = [pel[0] + up[0] * sk.torso, pel[1] + up[1] * sk.torso]
  // the head stays mostly upright while the torso leans
  const hA = L * 0.4 + pose.head * RAD, hd = sk.neck + sk.headR * 0.86
  const head: P = [neck[0] + Math.sin(hA) * hd + sk.headR * 0.1, neck[1] - Math.cos(hA) * hd]
  const c = Math.cos(hA), s = Math.sin(hA), mx = MOUTH[0] * sk.headR, my = MOUTH[1] * sk.headR
  const J = { pelvis: pel, neck, head, headDeg: hA / RAD, leanDeg: pose.lean, mouth: [head[0] + mx * c - my * s, head[1] + mx * s + my * c] } as HumanJoints
  if (pose.lookUp?.angle) {
    const pivot = lookUpPivot('hum', pose.lookUp, neck)
    J.head = turnUp(J.head, pivot, pose.lookUp.angle)
    J.mouth = turnUp(J.mouth, pivot, pose.lookUp.angle)
    J.headDeg -= pose.lookUp.angle
  }
  const sh: P = [neck[0] - up[0] * sk.shoulderDrop, neck[1] - up[1] * sk.shoulderDrop]
  for (const k of ['F', 'B'] as const) {
    const f = feet[k], hip: P = [pel[0] + hipX[k], pel[1]]
    const leg = ik(hip, [f.x, -sk.ankle - f.y], sk.thigh, sk.shin, 1)
    J[`hip${k}`] = hip; J[`knee${k}`] = leg.mid; J[`ankle${k}`] = leg.end; J[`pitch${k}`] = f.pitch
    const arm = k === 'F' ? pose.armF : pose.armB
    const sp: P = [sh[0] + (k === 'F' ? -sk.shoulderSep : sk.shoulderSep), sh[1]]
    J[`shoulder${k}`] = sp
    if (arm.to) { const r = ik(sp, arm.to, sk.upper, sk.fore, -1); J[`elbow${k}`] = r.mid; J[`wrist${k}`] = r.end }
    else {
      const a = arm.a * RAD + L * 0.5, b = a + arm.b * RAD
      const el: P = [sp[0] + Math.sin(a) * sk.upper, sp[1] + Math.cos(a) * sk.upper]
      J[`elbow${k}`] = el; J[`wrist${k}`] = [el[0] + Math.sin(b) * sk.fore, el[1] + Math.cos(b) * sk.fore]
    }
  }
  return J
}

// ---------- drawing ----------
// a loose limb: one curve from a to c that passes through the joint b (`upTo` < 1: only its first share, a sleeve;
// `from` > 0: only from there on, a glove)
function limbD(a: P, b: P, c: P, upTo = 1, from = 0) {
  let q: P = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2], start = a, end = c
  if (from > 0) {
    const t = from, q1: P = [lerp(q[0], c[0], t), lerp(q[1], c[1], t)]
    start = [lerp(lerp(a[0], q[0], t), q1[0], t), lerp(lerp(a[1], q[1], t), q1[1], t)]; q = q1
  }
  if (upTo < 1) {
    const t = upTo, q0: P = [lerp(a[0], q[0], t), lerp(a[1], q[1], t)], q1: P = [lerp(q[0], c[0], t), lerp(q[1], c[1], t)]
    end = [lerp(q0[0], q1[0], t), lerp(q0[1], q1[1], t)]; q = q0
  }
  return `M${pt(start)} Q ${pt(q)} ${pt(end)}`
}
// the tunic, in the torso's own frame: the pelvis at 0 0, the neck straight up at -torso
function tunicD(sk: HumanSkel, t: HumanTop) {
  const T = sk.torso + 4, wt = t.wt / 2, wb = t.wb / 2, hem = t.hem, rt = Math.min(13, wt * 0.7), rb = 5
  let bottom: string
  if (t.torn) {
    const n = 7, pts: P[] = []
    for (let i = 0; i <= n; i++) pts.push([wb - (2 * wb * i) / n, hem - (i % 2 ? 9 + (i * 5) % 7 : (i * 3) % 4)])
    bottom = pts.map(p => 'L ' + pt(p)).join(' ')
  } else bottom = `L ${r2(wb)} ${r2(hem - rb)} Q ${r2(wb)} ${hem} ${r2(wb - rb)} ${hem} L ${r2(-wb + rb)} ${hem} Q ${r2(-wb)} ${hem} ${r2(-wb)} ${r2(hem - rb)}`
  return `M${r2(-wt)} ${r2(-T + rt)} Q ${r2(-wt)} ${-T} ${r2(-wt + rt)} ${-T} L ${r2(wt - rt)} ${-T} Q ${r2(wt)} ${-T} ${r2(wt)} ${r2(-T + rt)} ${bottom} Z`
}
// the clip's id comes from what it clips: the same drawing gives the same markup wherever it is made (server, browser)
const hash = (t: string) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0; return h.toString(36) }
function torsoArt(sk: HumanSkel, v: HumanSpec) {
  const t = v.top
  if (t.cut) return dressedTorso(t.cut, t, sk.torso, v.skin, `hum-c${hash(JSON.stringify([t, v.skin, v.skel]))}`)
  const d = tunicD(sk, t), T = sk.torso + 4
  let pat = ''
  if (t.pattern === 'grid') { let g = ''; for (let x = -30; x <= 30; x += 12) g += `M${x} ${-T} L ${r2(x * 1.9)} ${t.hem} `; for (let y = -T + 16; y < t.hem; y += 15) g += `M-60 ${y} L 60 ${y} `; pat = `<path d="${g}" stroke="${t.pat}" stroke-width="1.6" fill="none"/>` }
  if (t.pattern === 'stripes') for (let y = -T + 9; y < t.hem; y += 11) pat += `<rect x="-40" y="${y}" width="80" height="5" fill="${t.pat}"/>`
  if (t.pattern === 'dots') { let row = 0; for (let y = -T + 10; y < t.hem; y += 11, row++) for (let x = -32 + (row % 2) * 6; x <= 32; x += 12) pat += `<circle cx="${x}" cy="${y}" r="2.6" fill="${t.pat}"/>` }
  if (t.band) pat += `<rect x="-60" y="${t.hem - 8}" width="120" height="8" fill="${t.band}"/>`
  // torn: a stain and a hole showing the skin
  if (t.torn) pat += `<ellipse cx="8" cy="${r2(-T * 0.45)}" rx="9" ry="6" fill="${shade(t.color, 0.25)}"/><path d="M-14 ${r2(-T * 0.75)} l8 10 l-9 4 Z" fill="${v.skin}"/>`
  if (!pat) return `<path d="${d}" fill="${t.color}"/>`
  const id = `hum-t${hash(d + pat)}`
  return `<path d="${d}" fill="${t.color}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${pat}</g>`
}
const shoeD = (sk: HumanSkel) => {
  const h = sk.footH, a = sk.ankle
  return `M${-sk.footBack} ${r2(a)} L ${-sk.footBack} ${r2(a - h * 0.6)} Q ${-sk.footBack} ${r2(a - h)} ${r2(-sk.footBack + h * 0.45)} ${r2(a - h)} L ${r2(sk.footFront * 0.3)} ${r2(a - h)} Q ${sk.footFront} ${r2(a - h)} ${sk.footFront} ${r2(a - h * 0.3)} L ${sk.footFront} ${r2(a)} Z`
}

// One piece of the figure: what never changes (`fixed` attributes, `inner` markup) and what a pose sets (`dyn`).
// The engine keeps the elements (data-h) and only sets the changing attributes each frame.
export type HumanNode = { key: string; tag: 'path' | 'g' | 'circle' | 'ellipse'; layer: 'back' | 'front'; fixed: string; inner?: string; dyn: (J: HumanJoints) => Record<string, string> }
const stroke = (color: string, w: number, cap = 'round') => `stroke="${color}" stroke-width="${r2(w)}" stroke-linecap="${cap}" fill="none"`
/** The pieces of a person, in drawing order; the near arm is the front layer (a held item goes under it). */
export function humanNodes(v: HumanSpec, face: HumanFace = {}): HumanNode[] {
  const sk = HUMAN_SKEL[v.skel], nodes: HumanNode[] = []
  const arm = (k: 'F' | 'B') => {
    // the far limbs a tone darker; the near arm a little darker than the tunic so it reads over it
    const far = k === 'B', layer = far ? 'back' as const : 'front' as const, cloth = shade(v.sleeveColor, far ? 0.2 : 0.09), bare = far ? shade(v.skin, 0.16) : v.skin
    // (a zombie lost the glove of its near hand)
    const glove = v.glove && !(v.limpHands && !far) ? v.glove : null, skin = glove ? (far ? shade(glove.color, 0.16) : glove.color) : bare
    const sleeve = v.tornSleeve && !far ? Math.min(v.sleeve, 0.55) : v.sleeve
    const d = (upTo: number) => (J: HumanJoints) => ({ d: limbD(J[`shoulder${k}`], J[`elbow${k}`], J[`wrist${k}`], upTo) })
    // (no sleeve at all: the bare arm)
    if (sleeve < 0.05) nodes.push({ key: `arm${k}Skin`, tag: 'path', layer, fixed: stroke(bare, sk.armW * 0.86), dyn: d(1) })
    else if (sleeve < 1) nodes.push({ key: `arm${k}Skin`, tag: 'path', layer, fixed: stroke(bare, sk.armW * 0.86), dyn: d(1) }, { key: `arm${k}`, tag: 'path', layer, fixed: stroke(cloth, sk.armW + 1.5), dyn: d(sleeve) })
    else nodes.push({ key: `arm${k}`, tag: 'path', layer, fixed: stroke(cloth, sk.armW), dyn: d(1) })
    if (glove) nodes.push({ key: `glove${k}`, tag: 'path', layer, fixed: stroke(skin, sk.armW * 1.02), dyn: J => ({ d: limbD(J[`shoulder${k}`], J[`elbow${k}`], J[`wrist${k}`], 1, glove.from) }) })
    if (v.cuff && sleeve === 1) nodes.push({ key: `cuff${k}`, tag: 'path', layer, fixed: stroke(far ? shade(v.cuff, 0.16) : v.cuff, sk.armW + 1.5, 'butt'), dyn: J => {
      const a = J[`elbow${k}`], b = J[`wrist${k}`], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, at = (n: number): P => [b[0] - (b[0] - a[0]) / len * n, b[1] - (b[1] - a[1]) / len * n]
      return { d: `M${pt(at(8))} L ${pt(at(3.5))}` }
    } })
    // the hand: round; a limp one hangs from the wrist
    nodes.push(v.limpHands
      ? { key: `hand${k}`, tag: 'ellipse', layer, fixed: `rx="${r2(sk.handR * 0.8)}" ry="${r2(sk.handR * 1.25)}" fill="${skin}"`, dyn: J => ({ cx: String(r2(J[`wrist${k}`][0] + 1)), cy: String(r2(J[`wrist${k}`][1] + sk.handR * 0.7)) }) }
      : { key: `hand${k}`, tag: 'circle', layer, fixed: `r="${sk.handR}" fill="${skin}"`, dyn: J => ({ cx: String(r2(J[`wrist${k}`][0])), cy: String(r2(J[`wrist${k}`][1])) }) })
  }
  const leg = (k: 'F' | 'B') => {
    const legStroke = (color: string, width: number) => stroke(color, width, v.outfit?.shoes ? 'butt' : 'round')
    const far = k === 'B', dk = (c: string) => far ? shade(c, 0.16) : c, lg = v.legs, skin = dk(v.skin)
    const d = (upTo: number) => (J: HumanJoints) => ({ d: limbD(J[`hip${k}`], J[`knee${k}`], J[`ankle${k}`], upTo) })
    // torn: the near trouser leg ends at the knee, the far foot lost its shoe
    const cut = lg.type === 'bare' ? 0 : lg.type === 'shorts' ? 0.42 : lg.torn && !far ? 0.62 : 1
    if (cut < 1) nodes.push({ key: `leg${k}Skin`, tag: 'path', layer: 'back', fixed: legStroke(skin, sk.legW * 0.88), dyn: d(1) })
    if (cut > 0) nodes.push({ key: `leg${k}`, tag: 'path', layer: 'back', fixed: legStroke(dk(lg.color ?? '#27324a'), sk.legW + (cut < 1 ? 2 : 0)), dyn: d(cut) })
    const shoe = v.outfit?.shoes?.[k]
    const atAnkle = (svg: string) => `<g transform="translate(0 ${sk.ankle}) scale(${sk.footFront / 20})">${svg}</g>`
    if (shoe) {
      nodes.push({ key: `shaft${k}`, tag: 'g', layer: 'back', fixed: '', inner: atAnkle(shoe.shaft), dyn: J => {
        const a = J[`ankle${k}`], b = J[`knee${k}`]
        return { transform: `translate(${pt(a)}) rotate(${r2(Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD)})` }
      } })
    }
    nodes.push({ key: `foot${k}`, tag: 'g', layer: 'back', fixed: '', inner: shoe ? atAnkle(shoe.foot) : lg.torn && far ? `<circle r="${r2(sk.legW * 0.5)}" fill="${skin}"/>` : `<path d="${shoeD(sk)}" fill="${dk(lg.shoes)}"/>`,
      dyn: J => ({ transform: `translate(${pt(J[`ankle${k}`])}) rotate(${r2(J[`pitch${k}`])})` }) })
  }
  arm('B'); leg('B'); leg('F')
  nodes.push({ key: 'neck', tag: 'path', layer: 'back', fixed: stroke(shade(v.skin, 0.08), sk.armW * 0.95), dyn: J => ({ d: `M${pt(J.neck)} L ${pt(J.head)}` }) })
  // a gown's skirt goes where the knees go
  if (v.top.cut?.kind === 'gown') nodes.push({ key: 'skirt', tag: 'g', layer: 'back', fixed: '', inner: skirtArt(v.top.cut, v.top, sk.torso, `hum-s${hash(JSON.stringify([v.top, v.skel]))}`), dyn: J => {
    const dx = (J.kneeF[0] + J.kneeB[0]) / 2 - J.pelvis[0], dy = Math.max(4, (J.kneeF[1] + J.kneeB[1]) / 2 - J.pelvis[1])
    return { transform: `translate(${pt(J.pelvis)}) rotate(${r2(clamp(-Math.atan2(dx, dy) / RAD * 0.9, -50, 35))})` }
  } })
  nodes.push({ key: 'torso', tag: 'g', layer: 'back', fixed: '', inner: torsoArt(sk, v), dyn: J => ({ transform: `translate(${pt(J.pelvis)}) rotate(${r2(J.leanDeg)})` }) })
  const hair = dressedHair(v)
  nodes.push({ key: 'head', tag: 'g', layer: 'back', fixed: '', inner: `${hair.back}<circle r="1" fill="${v.skin}"/>${hair.under}<g data-h="face">${humanFaceArt(v, face)}</g>${hair.trim}${hair.front}`,
    dyn: J => ({ transform: `translate(${pt(J.head)}) rotate(${r2(J.headDeg)}) scale(${sk.headR})` }) })
  arm('F')
  return nodes
}
/** The markup of the pieces at the joints J (one layer, or both). */
export function humanMarkup(nodes: HumanNode[], J: HumanJoints, layer?: 'back' | 'front') {
  return nodes.filter(n => !layer || n.layer === layer).map(n => {
    const attrs = Object.entries(n.dyn(J)).map(([k, val]) => ` ${k}="${val}"`).join('')
    return `<${n.tag} data-h="${n.key}" ${n.fixed}${attrs}>${n.inner ?? ''}</${n.tag}>`
  }).join('')
}
/** A person posed (standing at rest when no pose is given), as SVG markup in rig units. */
export function humanFigure(v: HumanSpec, pose?: HumanPose, face?: HumanFace) {
  return humanMarkup(humanNodes(v, face), humanSolve(HUMAN_SKEL[v.skel], pose ?? humanIdle(v, 0)))
}
/** Only the head, around 0 0 with radius 1 (avatars). */
export function humanHead(v: HumanSpec, face?: HumanFace) {
  const hair = dressedHair(v)
  return `${hair.back}<circle r="1" fill="${v.skin}"/>${hair.under}${humanFaceArt(v, face)}${hair.trim}${hair.front}`
}

// ---------- movement ----------
const ZPOSE = { lean: 13, head: 15, armF: { a: 74, b: 8 }, armB: { a: 50, b: 16 } }
const foot = (x: number, y = 0, pitch = 0): HumanFoot => ({ x, y, pitch })
/** Standing still, breathing (t: seconds). A zombie stands hunched, arms out. */
export function humanIdle(v: Pick<HumanSpec, 'skel' | 'zombiePose'>, t: number): HumanPose {
  const k = lenK(HUMAN_SKEL[v.skel]), br = Math.sin(t * 2.2)
  if (v.zombiePose) return { rootLift: 0, hipDx: 0, hipDrop: 6 * k, lean: ZPOSE.lean + br, head: ZPOSE.head, footF: foot(2 * k), footB: foot(-16 * k), armF: { a: ZPOSE.armF.a + br * 3, b: 8 }, armB: { a: ZPOSE.armB.a - br * 3, b: 16 } }
  return { rootLift: 0, hipDx: 0, hipDrop: br * 0.6, lean: 0, head: 0, footF: foot(2 * k), footB: foot(-9 * k), armF: { a: -9 - br, b: 16 }, armB: { a: 12 + br, b: 12 } }
}
/** Sitting on a seat, turned to where they look (t: seconds). */
export function humanSit(v: Pick<HumanSpec, 'skel'>, t: number): HumanPose {
  const sk = HUMAN_SKEL[v.skel], k = lenK(sk), br = Math.sin(t * 1.8)
  return { rootLift: 0, hipDx: -14 * k, hipDrop: sk.hip * 0.47, lean: -4 + br * 0.8, head: 2, footF: foot(34 * k), footB: foot(26 * k), armF: { a: 26 + br, b: 52 }, armB: { a: 30 - br, b: 46 } }
}
// The cyclic movements, as the numbers a cycle is built from (lengths for the adult). stride: how far a foot travels
// on the ground; duty: the share of the cycle it stays there; lift, liftSkew, swingIn: how the foot rises and comes
// forward; heel, toe, kick: the foot's pitch landing, leaving and in the air; bob, bobShift: the hips' rise and fall;
// rock, shift: the body tipping and moving away from the lifted leg; wide: the feet kept apart; arm, armBase, elbow,
// elbowSwing: the arms swinging against the legs; flap: the elbows opening with the lifted leg; legB: the far leg's own
// numbers (a limp)
export type HumanGait = {
  period: number; stride: number; duty: number; lift: number; liftSkew: number; swingIn: number; heel: number; toe: number; kick: number
  hipDrop: number; bob: number; bobShift: number; lean: number; head?: number; rock?: number; shift?: number; wide?: number
  arm: number; armBase: number; elbow: number; elbowSwing: number; flap?: number
  legB?: { duty: number; lift: number; drag: number; stride: number; offset: number }; limp?: boolean
}
export type HumanGaitId = 'walk' | 'run' | 'crouch' | 'brood' | 'zombie'
// walk, run, crouch, brood and zombie come from walk cycles #13, #05, #24, #30 and #15 of Titi's reference catalogue
export const HUMAN_GAITS: Record<HumanGaitId, HumanGait> = {
  walk: { period: 0.95, stride: 82, duty: 0.6, lift: 17, liftSkew: 0.62, swingIn: 1.5, heel: 16, toe: 30, kick: 24, hipDrop: 2, bob: 4, bobShift: 0, lean: 3, arm: 30, armBase: 0, elbow: 10, elbowSwing: 14 },
  run: { period: 0.56, stride: 124, duty: 0.4, lift: 38, liftSkew: 0.55, swingIn: 1.7, heel: 8, toe: 40, kick: 58, hipDrop: 9, bob: 7, bobShift: 0.2, lean: 15, arm: 52, armBase: 4, elbow: 82, elbowSwing: 14 },
  crouch: { period: 0.8, stride: 40, duty: 0.62, lift: 9, liftSkew: 0.8, swingIn: 1.2, heel: 6, toe: 14, kick: 8, hipDrop: 38, bob: 2, bobShift: 0, lean: 25, head: -12, arm: 12, armBase: 26, elbow: 62, elbowSwing: 6 },
  brood: { period: 1, stride: 30, duty: 0.66, lift: 46, liftSkew: 1, swingIn: 2.2, heel: 0, toe: 6, kick: 20, hipDrop: 30, bob: 5, bobShift: 0.08, lean: 6, rock: 10, shift: 9, wide: 33, arm: 0, armBase: -28, elbow: 118, elbowSwing: 0, flap: 10 },
  // the good leg (F) takes a short stiff step, the bad one (B) is dragged in a long slow swing; she sinks on the bad leg
  zombie: { period: 1.5, stride: 62, duty: 0.78, lift: 9, liftSkew: 0.9, swingIn: 1.1, heel: 4, toe: 10, kick: 4, hipDrop: 1, bob: 1.5, bobShift: 0.05, lean: 13, rock: -5, shift: -4, arm: 0, armBase: 0, elbow: 0, elbowSwing: 0,
    legB: { duty: 0.5, lift: 1.5, drag: 52, stride: 40, offset: 0.35 }, limp: true },
}
/** How far (rig units) a skeleton goes in one cycle of a gait: the phase runs with the ground, so feet do not slide. */
export const humanGaitDistance = (id: HumanGaitId | HumanGait, sk: HumanSkel) => { const G = typeof id === 'string' ? HUMAN_GAITS[id] : id; return G.stride / G.duty * lenK(sk) }
/** The gait at a speed (rig units/s): hurried, the step gets longer and the feet leave the ground sooner; almost
 *  stopped, it gets shorter. The feet still go with the ground. (A zombie keeps its own limp.) */
export function humanStep(id: HumanGaitId, sk: HumanSkel, speed: number): HumanGait {
  const G = HUMAN_GAITS[id]
  if (id === 'zombie' || id === 'brood') return G
  const rate = speed / (G.stride / G.duty * lenK(sk)), long = Math.max(1, Math.pow(rate / 2.1, 0.7)), short = clamp(Math.sqrt(rate / 1.1), 0.45, 1)
  return { ...G, duty: Math.max(0.24, G.duty / long), stride: G.stride * short, lift: G.lift * short, arm: G.arm * short }
}
/** The pose of a gait (one of the table's, or its numbers) at phase p (0 to 1). */
export function humanGait(id: HumanGaitId | HumanGait, p: number, v: Pick<HumanSpec, 'skel' | 'zombiePose'>): HumanPose {
  const G = typeof id === 'string' ? HUMAN_GAITS[id] : id, k = lenK(HUMAN_SKEL[v.skel])
  const legAt = (ph: number, c: number, L?: HumanGait['legB']) => {
    const duty = L?.duty ?? G.duty, stride = (L?.stride ?? G.stride) * k, lift = (L?.lift ?? G.lift) * k
    ph = ((ph % 1) + 1) % 1
    if (ph < duty) { const u = ph / duty; return { x: c + stride / 2 - stride * u, y: 0, pitch: u < 0.18 ? -G.heel * (1 - u / 0.18) : u > 0.72 ? G.toe * ((u - 0.72) / 0.28) : 0, air: 0 } }
    const u = (ph - duty) / (1 - duty), e = smooth(Math.pow(u, L?.drag ? 1 : G.swingIn)), up = Math.sin(Math.PI * Math.pow(u, G.liftSkew))
    return { x: c - stride / 2 + stride * e, y: lift * up, pitch: L?.drag ? L.drag * (1 - u * u) : lerp(G.toe + G.kick * Math.sin(Math.PI * Math.min(1, u * 1.6)), -G.heel, smooth(u)), air: up }
  }
  const w = (G.wide ?? 0) * k
  const F = legAt(p, w), B = legAt(p + (G.legB?.offset ?? 0.5), -w, G.legB)
  const cs = Math.cos(2 * Math.PI * p), tip = B.air - F.air
  const pose: HumanPose = {
    rootLift: 0, footF: foot(F.x, F.y, F.pitch), footB: foot(B.x, B.y, B.pitch),
    hipDrop: G.hipDrop * k + G.bob * k * Math.cos(4 * Math.PI * (p - G.bobShift)) + (G.limp ? 7 * k * F.air : 0),
    hipDx: (G.shift ?? 0) * k * tip, lean: G.lean + (G.rock ?? 0) * tip, head: (G.head ?? 0) - (G.rock ?? 0) * tip * 0.5,
    armF: { a: G.armBase - G.arm * cs, b: G.elbow + G.elbowSwing * (1 - cs) / 2 + (G.flap ?? 0) * F.air },
    armB: { a: G.armBase + G.arm * cs, b: G.elbow + G.elbowSwing * (1 + cs) / 2 + (G.flap ?? 0) * B.air },
  }
  if (v.zombiePose) {
    const sw = Math.sin(2 * Math.PI * p)
    pose.lean = Math.max(pose.lean, ZPOSE.lean + (G.rock ?? 0) * tip); pose.head = ZPOSE.head + 4 * sw
    pose.armF = { a: ZPOSE.armF.a + 6 * sw, b: 8 }; pose.armB = { a: ZPOSE.armB.a - 7 * sw, b: 16 }
  }
  return pose
}

// The running leap (walk cycle #09 of the catalogue): a jump that leaves the ground from a run. Its poses go with the
// jump the engine makes, not with a clock: the front leg kicked out as she rises, the legs split at the top, the
// front foot reaching for the ground as she comes down; landing, she gathers (absorb) before the run takes over.
// Feet from the root, which is in the air with her: [x, y, pitch]; arms: [a, b]
type LeapKey = { hipDrop: number; lean: number; head: number; footF: [number, number, number]; footB: [number, number, number]; armF: [number, number]; armB: [number, number] }
export type HumanLeapKey = 'kick' | 'fly' | 'land' | 'absorb'
export const HUMAN_LEAP: Record<HumanLeapKey, LeapKey> = {
  kick: { hipDrop: 0, lean: -14, head: 6, footF: [88, 56, -22], footB: [-34, 0, 34], armF: [-62, 18], armB: [82, 24] },
  fly: { hipDrop: 0, lean: -8, head: 4, footF: [86, 24, -10], footB: [-56, 20, 62], armF: [-40, 20], armB: [112, 16] },
  land: { hipDrop: 4, lean: 8, head: 0, footF: [46, 0, -12], footB: [-52, 42, 66], armF: [36, 30], armB: [-30, 26] },
  absorb: { hipDrop: 42, lean: 30, head: -14, footF: [16, 0, 0], footB: [-30, 14, 40], armF: [58, 44], armB: [34, 46] },
}
/** One pose of the running leap (a zombie keeps its arms out). */
export function humanLeapPose(v: Pick<HumanSpec, 'skel' | 'zombiePose'>, key: HumanLeapKey): HumanPose {
  const K = HUMAN_LEAP[key], k = lenK(HUMAN_SKEL[v.skel]), f = (a: [number, number, number]) => foot(a[0] * k, a[1] * k, a[2])
  return { rootLift: 0, hipDx: 0, hipDrop: K.hipDrop * k, lean: K.lean + (v.zombiePose ? 8 : 0), head: K.head + (v.zombiePose ? ZPOSE.head : 0), footF: f(K.footF), footB: f(K.footB),
    armF: v.zombiePose ? { ...ZPOSE.armF } : { a: K.armF[0], b: K.armF[1] }, armB: v.zombiePose ? { ...ZPOSE.armB } : { a: K.armB[0], b: K.armB[1] } }
}
/** The running leap at a vertical speed (px/s, up is negative): kick, the top, reaching down. */
export function humanLeap(v: Pick<HumanSpec, 'skel' | 'zombiePose'>, vy: number): HumanPose {
  const s = clamp(vy / 420, -1, 1)
  return humanBlend(humanLeapPose(v, 'fly'), humanLeapPose(v, s < 0 ? 'kick' : 'land'), smooth(Math.abs(s)))
}

// What the engine's state asks of the body. state: the engine's (motion-state.ts, plus 'cling', 'seat', 'held' and
// 'shock', the shocking jump's preparation); moving: over the standing speed; vy: px/s, up is negative; tilt: the
// lean a grab on a wall asks for (degrees); p: the gait's phase; t: seconds; leap: this jump left the ground from a run;
// gait: the walk's numbers at this speed (humanStep)
export type HumanMotion = { state: string; moving: boolean; vy: number; tilt: number; p: number; t: number; leap?: boolean; gait?: HumanGait }
/** The gait a state walks with, if it walks. */
export function humanGaitOf(v: Pick<HumanSpec, 'zombiePose'>, state: string, moving: boolean): HumanGaitId | null {
  if (state === 'run') return 'run'
  if (state === 'walk') return v.zombiePose ? 'zombie' : 'walk'
  if (!moving) return null
  return state === 'crouch' ? 'crouch' : state === 'brood' ? 'brood' : null
}
/** The pose of an engine state. Walking, running, crouching and brooding along come from the gaits; the rest are held poses. */
export function humanStatePose(v: Pick<HumanSpec, 'skel' | 'zombiePose'>, m: HumanMotion): HumanPose {
  const k = lenK(HUMAN_SKEL[v.skel]), gait = humanGaitOf(v, m.state, m.moving)
  if (gait) return humanGait(m.gait ?? gait, m.p, v)
  const base = humanIdle(v, m.t), z = v.zombiePose
  const arms = (f: [number, number], b: [number, number]) => z ? { armF: base.armF, armB: base.armB } : { armF: { a: f[0], b: f[1] }, armB: { a: b[0], b: b[1] } }
  const P = (o: Partial<HumanPose>): HumanPose => ({ ...base, ...o })
  switch (m.state) {
    case 'lookUp': return P({ lookUp: HUMAN_LOOK_UP })
    case 'crouch': return P({ hipDrop: 38 * k, lean: 22, head: -10, footF: foot(10 * k), footB: foot(-12 * k), ...arms([24, 58], [34, 56]) })
    case 'brood': return P({ hipDrop: 36 * k, lean: 8, head: -4, footF: foot(33 * k), footB: foot(-33 * k), ...arms([-28, 118], [-28, 118]) })
    case 'shock': return P({ hipDrop: 55 * k, lean: 26, head: -14, footF: foot(14 * k), footB: foot(-18 * k), ...arms([-50, 30], [-40, 34]) })
    // down on the bent back leg, the front one straight ahead, a hand reaching back for the ground
    case 'slide': return P({ hipDrop: 50 * k, hipDx: -14 * k, lean: -26, head: 16, footF: foot(74 * k, 2 * k, -30), footB: foot(12 * k, 0, 0), ...arms([66, 24], [-58, 8]) })
    // out of a run she stops on the front foot, leaning back
    case 'brake': return P({ hipDrop: 12 * k, hipDx: -5 * k, lean: -13, head: 8, footF: foot(38 * k, 0, -14), footB: foot(-12 * k), ...arms([44, 34], [-34, 34]) })
    // a sword's lunge: the front leg far forward, the back one stretched, the other arm thrown behind
    case 'lunge': return P({ hipDrop: 34 * k, lean: 20, head: -12, footF: foot(50 * k), footB: foot(-54 * k, 0, 26), ...arms([90, 6], [-70, 12]) })
    case 'seat': return P({ hipDrop: 40 * k, lean: -3, footF: foot(40 * k), footB: foot(32 * k), ...arms([30, 50], [36, 46]) })
    case 'cling': return P({ hipDrop: 36 * k, lean: clamp(m.tilt, -70, 70) + 10, head: -6, footF: foot(12 * k), footB: foot(-14 * k), ...arms([70, 30], [84, 24]) })
    case 'held': return P({ rootLift: 0, hipDrop: 0, lean: 0, head: 8, footF: foot(-2 * k, 6 * k, 30), footB: foot(6 * k, 8 * k, 34), ...arms([150, 10], [164, 8]) })
    case 'fastFall': return P({ hipDrop: 0, lean: 4, head: 10, footF: foot(0, 8 * k, 38), footB: foot(6 * k, 10 * k, 40), ...arms([168, 6], [176, 4]) })
    case 'jump': case 'fly': {
      if (m.leap) return humanLeap(v, m.vy)
      // rising: knees up, arms thrown up; falling: legs reaching down, arms out
      const up = clamp(-m.vy / 500, -1, 1), u = (up + 1) / 2
      return P({ hipDrop: 0, lean: lerp(-4, 8, u), head: lerp(8, -6, u),
        footF: foot(lerp(8, 20, u) * k, lerp(10, 34, u) * k, lerp(30, 10, u)), footB: foot(lerp(-8, -22, u) * k, lerp(14, 22, u) * k, lerp(36, 46, u)),
        ...arms([lerp(70, 140, u), 20], [lerp(-60, 120, u), 24]) })
    }
  }
  return base
}
// Keep the walking feet and arm gestures of the current pose. In the air the ankles can
// tuck right up or reach the full length of the leg, including on a child's skeleton.
export function humanJumpPose(sk: HumanSkel, base: HumanPose, phase: 'superPrepare' | 'fold' | 'stretch'): HumanPose {
  const k = lenK(sk)
  if (phase === 'superPrepare') return { ...base, hipDrop: base.hipDrop + 10 * k }
  if (phase === 'fold') return { ...base, hipDrop: 0, footF: foot(12 * k, 65 * k, 40), footB: foot(-18 * k, 58 * k, 55) }
  const lift = sk.thigh + sk.shin + sk.ankle - sk.hip + 3 * k
  return { ...base, hipDrop: 0, rootLift: lift, footF: foot(7 * k, 2 * k, 28), footB: foot(-20 * k, 4 * k, 38) }
}

// a pose as numbers, to ease from one to the next
const flat = (p: HumanPose) => [p.rootLift, p.hipDx, p.hipDrop, p.lean, p.head, p.footF.x, p.footF.y, p.footF.pitch, p.footB.x, p.footB.y, p.footB.pitch, p.armF.a, p.armF.b, p.armB.a, p.armB.b]
const unflat = (n: number[]): HumanPose => ({ rootLift: n[0], hipDx: n[1], hipDrop: n[2], lean: n[3], head: n[4], footF: foot(n[5], n[6], n[7]), footB: foot(n[8], n[9], n[10]), armF: { a: n[11], b: n[12] }, armB: { a: n[13], b: n[14] } })
/** The pose `u` of the way from a to b (0 to 1). */
export function humanBlend(a: HumanPose, b: HumanPose, u: number): HumanPose {
  const x = flat(a), y = flat(b)
  return unflat(x.map((val, i) => lerp(val, y[i], u)))
}

// ---------- the eight standard people, as breeds of the Vestiário ----------
const SKIN = { s1: '#f4c7a1', s2: '#dba06f', s3: '#a96b43', s4: '#75462c' }
const ZSKIN = { s1: '#b4c79a', s2: '#9fb97c', s3: '#8aa66f', s4: '#77946e' }
const C = { red: '#e5402a', yellow: '#f7c531', green: '#27a35a', blue: '#2f55b5', cream: '#f6efe2', navy: '#27324a', brown: '#7a3b24' }
type Person = { id: string; label: string; skel: HumanSkelId; tone: keyof typeof SKIN; hair: HumanHair; top: HumanTop; sleeve: number; legs: HumanLegs }
const PEOPLE: Person[] = [
  { id: 'mulher', label: msg('Muié'), skel: 'adult', tone: 's3', hair: { style: 'rabo', color: '#2a1d1a', tie: C.yellow },
    top: { color: C.red, hem: 36, wt: 36, wb: 74, pattern: 'grid', pat: '#b82c1c', band: C.yellow }, sleeve: 1, legs: { type: 'full', color: C.green, shoes: C.navy } },
  { id: 'homem', label: msg('Homi'), skel: 'adult', tone: 's1', hair: { style: 'curto', color: '#5a3521' },
    top: { color: C.blue, hem: 9, wt: 42, wb: 52, band: '#22408c' }, sleeve: 1, legs: { type: 'full', color: C.yellow, shoes: C.brown } },
  { id: 'menina', label: msg('Minina'), skel: 'child', tone: 's2', hair: { style: 'coques', color: '#3d2418', tie: C.red },
    top: { color: C.yellow, hem: 22, wt: 30, wb: 62, pattern: 'dots', pat: C.red }, sleeve: 0.42, legs: { type: 'bare', shoes: C.red } },
  { id: 'menino', label: msg('Minino'), skel: 'child', tone: 's4', hair: { style: 'bone', color: '#1f1512', cap: C.red },
    top: { color: C.cream, hem: 7, wt: 34, wb: 42, pattern: 'stripes', pat: C.blue }, sleeve: 0.42, legs: { type: 'shorts', color: C.green, shoes: C.blue } },
]
// a zombie is the same person: the same clothes faded and torn, greenish skin, the bearing fallen
const ROT = '#7d8468'
export const rot = (c: string) => mix(c, ROT, 0.5)
const zombieOf = (p: Person): Person => ({
  ...p, id: `${p.id}-zumbi`,
  hair: zHair(p.hair), top: zTop(p.top), legs: zLegs(p.legs),
})
const ZOMBIE_LABEL: Record<string, string> = { mulher: msg('Muié zumbi'), homem: msg('Homi zumbi'), menina: msg('Minina zumbi'), menino: msg('Minino zumbi') }
const PREFIX = 'humano-'
// where the near hand rests from the rig's shoulder (the arm hanging): the engine aims blows and items from it
const restHand = (sk: HumanSkel): P => [RIG_SHOULDER[0], r2(RIG_SHOULDER[1] + (sk.upper + sk.fore) * 0.97)]
function parts(p: Person, zombie: boolean): Partial<Record<ChickenSlot, ChickenArtVariant>> {
  const sk = HUMAN_SKEL[p.skel], q = zombie ? zombieOf(p) : p, who = zombie ? ZOMBIE_LABEL[p.id] : p.label
  return {
    comb: { label: who, human: { hair: q.hair } },
    face: { label: who, ownEyes: true, human: { skin: (zombie ? ZSKIN : SKIN)[p.tone], zombieFace: zombie } },
    torso: { label: who, human: { skel: p.skel, top: q.top, zombiePose: zombie } },
    wing: { label: who, hand: restHand(sk), human: { sleeve: p.sleeve, sleeveColor: q.top.color, tornSleeve: zombie, limpHands: zombie } },
    legs: { label: who, human: { legs: q.legs } },
  }
}

// ---------- more parts for the same people ----------
// Parts that are no one's whole look: they show in the Vestiário's part tabs (Cabeça, Braços, Corpo, Pernas) and are
// what the random people draw from. Each has its zombie version (faded, torn, messy), like the eight people's.
const BLOND = '#ecc558'
const HAIRS: { id: string; label: string; zlabel: string; hair: HumanHair }[] = [
  { id: 'careca', label: msg('Careca'), zlabel: msg('Careca zumbi'), hair: { style: 'careca', color: '#2a1d1a' } },
  { id: 'black', label: msg('Black power'), zlabel: msg('Black power zumbi'), hair: { style: 'black', color: '#1f1512' } },
  { id: 'longo', label: msg('Cabelo longo ruivo'), zlabel: msg('Cabelo longo ruivo zumbi'), hair: { style: 'longo', color: '#c4622a' } },
  { id: 'loiro-curto', label: msg('Cabelo curto loiro'), zlabel: msg('Cabelo curto loiro zumbi'), hair: { style: 'curto', color: BLOND } },
  { id: 'loiro-longo', label: msg('Cabelo longo loiro'), zlabel: msg('Cabelo longo loiro zumbi'), hair: { style: 'longo', color: BLOND } },
  { id: 'loiro-rabo', label: msg('Rabo de cavalo loiro'), zlabel: msg('Rabo de cavalo loiro zumbi'), hair: { style: 'rabo', color: BLOND, tie: C.red } },
  { id: 'loiro-coques', label: msg('Coques loiros'), zlabel: msg('Coques loiros zumbi'), hair: { style: 'coques', color: BLOND, tie: C.blue } },
  { id: 'moicano', label: msg('Moicano rosa'), zlabel: msg('Moicano rosa zumbi'), hair: { style: 'moicano', color: '#d6336c' } },
  { id: 'palha', label: msg('Chapéu de palha'), zlabel: msg('Chapéu de palha zumbi'), hair: { style: 'chapeu', color: '#3d2418', cap: '#e3c26b', tie: C.red } },
  { id: 'gorro', label: msg('Gorro verde'), zlabel: msg('Gorro verde zumbi'), hair: { style: 'gorro', color: '#d9b65a', cap: C.green, tie: C.cream } },
]
const TOPS: { id: string; label: string; zlabel: string; skel: HumanSkelId; top: HumanTop }[] = [
  { id: 'vestido-verde', label: msg('Vestido verde de bolinhas'), zlabel: msg('Vestido verde de bolinhas zumbi'), skel: 'adult', top: { color: C.green, hem: 30, wt: 34, wb: 70, pattern: 'dots', pat: C.cream } },
  { id: 'camisa-listrada', label: msg('Camisa listrada'), zlabel: msg('Camisa listrada zumbi'), skel: 'adult', top: { color: C.cream, hem: 6, wt: 42, wb: 50, pattern: 'stripes', pat: C.red } },
  { id: 'tunica-roxa', label: msg('Túnica roxa'), zlabel: msg('Túnica roxa zumbi'), skel: 'adult', top: { color: '#7b4bb5', hem: 20, wt: 38, wb: 60, band: C.yellow } },
  { id: 'vestido-xadrez', label: msg('Vestido azul xadrez (criança)'), zlabel: msg('Vestido azul xadrez zumbi (criança)'), skel: 'child', top: { color: C.blue, hem: 20, wt: 30, wb: 60, pattern: 'grid', pat: '#22408c', band: C.cream } },
  { id: 'camiseta-laranja', label: msg('Camiseta laranja (criança)'), zlabel: msg('Camiseta laranja zumbi (criança)'), skel: 'child', top: { color: '#f08a24', hem: 6, wt: 34, wb: 42 } },
  { id: 'tunica-rosa', label: msg('Túnica rosa de bolinhas (criança)'), zlabel: msg('Túnica rosa de bolinhas zumbi (criança)'), skel: 'child', top: { color: '#ef7fa8', hem: 14, wt: 32, wb: 52, pattern: 'dots', pat: C.cream } },
]
const SLEEVES: { id: string; label: string; zlabel: string; sleeve: number; color?: string }[] = [
  { id: 'sem', label: msg('Sem mangas'), zlabel: msg('Sem mangas zumbi'), sleeve: 0 },
  { id: 'brancas', label: msg('Mangas compridas brancas'), zlabel: msg('Mangas compridas brancas zumbi'), sleeve: 1, color: C.cream },
  { id: 'pretas', label: msg('Mangas curtas escuras'), zlabel: msg('Mangas curtas escuras zumbi'), sleeve: 0.42, color: C.navy },
]
const LEGS: { id: string; label: string; zlabel: string; legs: HumanLegs }[] = [
  { id: 'calca-azul', label: msg('Calça azul e tênis brancos'), zlabel: msg('Calça azul e tênis brancos zumbi'), legs: { type: 'full', color: '#3b6fb5', shoes: C.cream } },
  { id: 'bermuda-vermelha', label: msg('Bermuda vermelha e tênis'), zlabel: msg('Bermuda vermelha e tênis zumbi'), legs: { type: 'shorts', color: C.red, shoes: C.navy } },
  { id: 'botas', label: msg('Pernas de fora e botas'), zlabel: msg('Pernas de fora e botas zumbi'), legs: { type: 'bare', shoes: '#3a2a22' } },
]
/** The same hair, clothes and legs on a zombie: faded, torn, messy. */
export const zHair = (h: HumanHair): HumanHair => ({ ...h, color: mix(h.color, '#4a4f3c', 0.45), messy: true, ...(h.tie ? { tie: rot(h.tie) } : {}), ...(h.cap ? { cap: rot(h.cap) } : {}) })
export const zTop = (t: HumanTop): HumanTop => ({ ...t, color: rot(t.color), torn: true, ...(t.pat ? { pat: rot(t.pat) } : {}), ...(t.band ? { band: rot(t.band) } : {}), ...(t.cut ? { cut: zCut(t.cut) } : {}) })
// (the cloth fades; the jewels and buttons do not)
const zCut = (c: HumanCut): HumanCut => ({ ...c, ...(c.accent ? { accent: mix(c.accent, ROT, 0.35) } : {}), ...(c.shirt ? { shirt: mix(c.shirt, ROT, 0.28) } : {}), ...(c.fur ? { fur: mix(c.fur, ROT, 0.4) } : {}), ...(c.tie ? { tie: mix(c.tie, ROT, 0.3) } : {}), ...(c.flower ? { flower: mix(c.flower, '#5b4a34', 0.5) } : {}) })
export const zLegs = (l: HumanLegs): HumanLegs => ({ ...l, shoes: rot(l.shoes), torn: true, ...(l.color ? { color: rot(l.color) } : {}) })
export type HumanSlot = 'comb' | 'face' | 'torso' | 'wing' | 'legs'
export type HumanPartEntry = { id: string; slot: HumanSlot; zombie: boolean; child?: boolean; variant: ChickenArtVariant }
/** The parts that belong to no breed, with the id each has in its slot of the Vestiário's catalogue. */
export const HUMAN_EXTRA_PARTS: HumanPartEntry[] = [false, true].flatMap(zombie => {
  const z = zombie ? '-zumbi' : ''
  return [
    ...HAIRS.map(h => ({ id: `${PREFIX}cabelo-${h.id}${z}`, slot: 'comb' as const, zombie, variant: { label: zombie ? h.zlabel : h.label, human: { hair: zombie ? zHair(h.hair) : h.hair } } })),
    ...TOPS.map(t => ({ id: `${PREFIX}roupa-${t.id}${z}`, slot: 'torso' as const, zombie, child: t.skel === 'child', variant: { label: zombie ? t.zlabel : t.label, human: { skel: t.skel, top: zombie ? zTop(t.top) : t.top, zombiePose: zombie } } })),
    ...SLEEVES.map(a => ({ id: `${PREFIX}mangas-${a.id}${z}`, slot: 'wing' as const, zombie, variant: { label: zombie ? a.zlabel : a.label, hand: restHand(HUMAN_SKEL.adult), human: { sleeve: a.sleeve, ...(a.color ? { sleeveColor: zombie ? rot(a.color) : a.color } : {}), tornSleeve: zombie, limpHands: zombie } } })),
    ...LEGS.map(l => ({ id: `${PREFIX}pernas-${l.id}${z}`, slot: 'legs' as const, zombie, variant: { label: zombie ? l.zlabel : l.label, human: { legs: zombie ? zLegs(l.legs) : l.legs } } })),
  ]
})
export type HumanCat = 'humanos' | 'zumbis' | 'criancas'
// the Vestiário's order: the two adults, their zombies, the two children, their zombies
export const HUMAN_BREEDS = [false, true].flatMap(child => [false, true].flatMap(zombie => PEOPLE.filter(p => (p.skel === 'child') === child).map(p => ({
  id: PREFIX + p.id + (zombie ? '-zumbi' : ''), label: zombie ? ZOMBIE_LABEL[p.id] : p.label,
  cat: (zombie ? 'zumbis' : child ? 'criancas' : 'humanos') as HumanCat, klass: 'humano' as const, child, zombie, parts: parts(p, zombie),
}))))
/** People with a trade, for the NPCs (Vestiário and character selection leave them out). */
const TRADES: (Omit<Person, 'skel'> & { trim: HumanTrim; cuff?: string; sleeveColor?: string })[] = [
  // the caretaker of a square in the Ruhr, 1966: the grey-blue work coat, the peaked cap, the keys
  { id: 'zelador', label: msg('Zelador'), tone: 's1', hair: { style: 'quepe', color: '#a9adb5', cap: '#34435c', tie: C.yellow }, trim: { ear: true, moustache: '#d5d8de', old: true },
    top: { color: '#5c7391', hem: 44, wt: 44, wb: 54, cut: { kind: 'smock', shirt: '#efe7d6', accent: '#4b607c', tie: '#8a3b32', metal: '#d9b04a' } }, sleeve: 1, cuff: '#efe7d6', legs: { type: 'full', color: '#54463c', shoes: '#2c211b' } },
  // the lady of the box office: a beehive, cat-eye glasses, the house's red uniform
  { id: 'bilheteira', label: msg('Bilheteira'), tone: 's2', hair: { style: 'colmeia', color: '#6b2f1d', tie: '#f2d79a' }, trim: { lips: '#c5283c', earring: '#f6efe3', glasses: 'cat', frame: '#3a1530' },
    top: { color: '#a3263a', hem: 14, wt: 36, wb: 44, cut: { kind: 'uniform', shirt: C.cream, accent: '#e7b94a', metal: '#f3cf6a', tie: '#f0e2c2' } }, sleeve: 1, cuff: '#e7b94a', legs: { type: 'full', color: '#2b2230', shoes: '#1a141c' } },
  // the drummer of an artists' bar by the Rhine, 1970: long hair, a drooping moustache, a fringed suede vest
  { id: 'baterista', label: msg('Baterista'), tone: 's2', hair: { style: 'longo', color: '#5a3421' }, trim: { moustache: '#4a2a1a', glasses: 'round', frame: '#3a2320' },
    top: { color: '#a8703c', hem: 12, wt: 42, wb: 46, cut: { kind: 'vest', shirt: '#f1e4c6', accent: '#c8543a', beads: '#d9b04a' } }, sleeve: 1, sleeveColor: '#f1e4c6', cuff: '#c8543a', legs: { type: 'full', color: '#3c4a74', shoes: '#6a3f26' } },
]
export const HUMAN_TRADES = TRADES.map(p => {
  const own = parts({ ...p, skel: 'adult' }, false)
  return { id: PREFIX + p.id, label: p.label, cat: 'oficios', klass: 'humano' as const, npc: true as const, parts: {
    ...own, face: { ...own.face!, human: { ...own.face!.human, trim: p.trim } }, wing: { ...own.wing!, human: { ...own.wing!.human, ...(p.cuff ? { cuff: p.cuff } : {}), ...(p.sleeveColor ? { sleeveColor: p.sleeveColor } : {}) } },
  } as Partial<Record<ChickenSlot, ChickenArtVariant>> }
})
export const isTrade = (id: string) => HUMAN_TRADES.some(b => b.id === id)
export const isHumanId = (id: string) => id.startsWith(PREFIX)
/** Every part a person can wear, the eight people's and the others: what a random person draws from. */
export const HUMAN_PARTS: HumanPartEntry[] = [
  ...HUMAN_BREEDS.flatMap(b => (Object.keys(b.parts) as HumanSlot[]).map(slot => ({ id: b.id, slot, zombie: b.zombie, ...(slot === 'torso' ? { child: b.child } : {}), variant: b.parts[slot]! }))),
  ...HUMAN_EXTRA_PARTS,
]
export const HUMAN_SLOTS: HumanSlot[] = ['comb', 'face', 'torso', 'wing', 'legs']
/**
 * A random person of a kind (adult or child, zombie or not): one part per slot, drawn with `rand` (0 to 1, as
 * Math.random; a seeded one gives the same person everywhere). The parts' ids, as a look holds them.
 */
export function randomHumanLook(rand: () => number, kind: { zombie?: boolean; child?: boolean } = {}): Record<HumanSlot, string> {
  const zombie = !!kind.zombie, child = !!kind.child, out = {} as Record<HumanSlot, string>
  for (const slot of HUMAN_SLOTS) {
    const list = HUMAN_PARTS.filter(p => p.slot === slot && p.zombie === zombie && (slot !== 'torso' || !!p.child === child))
    out[slot] = list[Math.min(list.length - 1, Math.floor(rand() * list.length))].id
  }
  return out
}
/** A steady random source from a whole number (mulberry32): the same seed draws the same people on every screen. */
export function humanRandom(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
// the names of the parts when the body is a person's (the Vestiário's sections)
export const HUMAN_SLOT_LABEL: Partial<Record<ChickenSlot, string>> = { comb: msg('Cabelo e chapéu'), face: msg('Rosto e pele'), torso: msg('Roupa'), wing: msg('Mangas'), legs: msg('Pernas e sapatos') }
/** The child a person turns into as a Kid (and the child itself for a child): the same kind, zombie or not. */
export function humanKidOf(breedId: string) {
  const zombie = breedId.endsWith('-zumbi'), boy = /homem|menino/.test(breedId)
  return `${PREFIX}${boy ? 'menino' : 'menina'}${zombie ? '-zumbi' : ''}`
}

const NO_PART: ChickenArtVariant = { label: '', svg: '' }
/** A person's whole set of parts (the slots a person has not are empty), for a body drawn apart from a look (a Kid). */
export function humanArtSet(breedId: string): Record<ChickenSlot, ChickenArtVariant> | null {
  const b = HUMAN_BREEDS.find(x => x.id === breedId)
  return b ? { comb: NO_PART, face: NO_PART, beak: NO_PART, wattle: NO_PART, neck: NO_PART, torso: NO_PART, wing: NO_PART, tail: NO_PART, legs: NO_PART, ...b.parts } : null
}
/** The frame (an SVG viewBox) of a person standing: the whole figure, or one of its parts (the Vestiário's thumbnails). */
export function humanView(v: Pick<HumanSpec, 'skel' | 'zombiePose' | 'outfit'>, slot?: ChickenSlot) {
  const sk = HUMAN_SKEL[v.skel], J = humanSolve(sk, humanIdle(v, 0)), top = humanHeight(sk)
  const box = (cx: number, cy: number, w: number, h = w) => [cx - w / 2, cy - h / 2, w, h].map(r2).join(' ')
  if (slot === 'comb' || slot === 'face') return box(J.head[0], J.head[1] - (slot === 'comb' ? sk.headR * 0.25 : 0), sk.headR * (slot === 'comb' ? 3.1 : 2.4))
  if (slot === 'torso') return box((J.pelvis[0] + J.neck[0]) / 2, (J.pelvis[1] + J.neck[1]) / 2 + sk.torso * 0.15, sk.torso * 1.75)
  if (slot === 'wing') return box((J.shoulderF[0] + J.wristF[0]) / 2, (J.shoulderF[1] + J.wristF[1]) / 2, (sk.upper + sk.fore) * 1.3)
  if (slot === 'legs') return box(J.pelvis[0], J.pelvis[1] / 2, sk.hip * 1.25)
  const extra = v.outfit?.hat ? sk.headR * 1.35 : 0
  return `${r2(J.pelvis[0] - 100)} ${r2(-top - 22 - extra)} 200 ${r2(top + 40 + extra)}`
}

// ---------- tuning: what the Vestiário's Humanoide editor changes (admin) ----------
// The skeletons, the gaits, the faces of each situation and the times above are the game's values: the central
// configuration (config.ts) holds them and sets them here in place, so everything that draws a person follows.
export type HumanTuning = { skel: Record<HumanSkelId, HumanSkel>; gaits: Record<HumanGaitId, HumanGait>; faces: Record<HumanCue, HumanCueDef>; feel: HumanFeel }
type Key<T> = { key: keyof T & string; label: string; min: number; max: number; step: number }
export const HUMAN_SKEL_KEYS: Key<HumanSkel>[] = [
  { key: 'hip', label: msg('Altura do quadril'), min: 20, max: 200, step: 0.5 }, { key: 'thigh', label: msg('Coxa'), min: 10, max: 100, step: 0.5 }, { key: 'shin', label: msg('Canela'), min: 10, max: 100, step: 0.5 },
  { key: 'ankle', label: msg('Altura do tornozelo'), min: 0, max: 20, step: 0.5 }, { key: 'torso', label: msg('Tronco'), min: 15, max: 130, step: 0.5 }, { key: 'neck', label: msg('Pescoço'), min: 0, max: 30, step: 0.5 },
  { key: 'headR', label: msg('Raio da cabeça'), min: 10, max: 60, step: 0.5 }, { key: 'shoulderDrop', label: msg('Ombro abaixo do pescoço'), min: 0, max: 30, step: 0.5 },
  { key: 'upper', label: msg('Braço'), min: 8, max: 80, step: 0.5 }, { key: 'fore', label: msg('Antebraço'), min: 8, max: 80, step: 0.5 }, { key: 'handR', label: msg('Raio da mão'), min: 2, max: 16, step: 0.5 },
  { key: 'legW', label: msg('Espessura da perna'), min: 3, max: 30, step: 0.5 }, { key: 'armW', label: msg('Espessura do braço'), min: 3, max: 30, step: 0.5 },
  { key: 'hipSep', label: msg('Distância entre os quadris'), min: 0, max: 20, step: 0.5 }, { key: 'shoulderSep', label: msg('Distância entre os ombros'), min: 0, max: 20, step: 0.5 },
  { key: 'footBack', label: msg('Pé: calcanhar'), min: 0, max: 30, step: 0.5 }, { key: 'footFront', label: msg('Pé: ponta'), min: 4, max: 40, step: 0.5 }, { key: 'footH', label: msg('Pé: altura'), min: 3, max: 25, step: 0.5 },
]
export const HUMAN_GAIT_KEYS: Key<HumanGait>[] = [
  { key: 'stride', label: msg('Comprimento do passo'), min: 5, max: 220, step: 1 }, { key: 'duty', label: msg('Tempo do pé no chão'), min: 0.25, max: 0.9, step: 0.01 },
  { key: 'lift', label: msg('Altura do pé no ar'), min: 0, max: 90, step: 0.5 }, { key: 'liftSkew', label: msg('Pico da subida do pé'), min: 0.3, max: 1.6, step: 0.01 },
  { key: 'swingIn', label: msg('Arranque da perna no ar'), min: 0.5, max: 3, step: 0.05 }, { key: 'heel', label: msg('Calcanhar ao pisar'), min: 0, max: 45, step: 1 },
  { key: 'toe', label: msg('Ponta do pé ao sair'), min: 0, max: 70, step: 1 }, { key: 'kick', label: msg('Chute do pé no ar'), min: 0, max: 90, step: 1 },
  { key: 'hipDrop', label: msg('Quadril abaixado'), min: 0, max: 70, step: 0.5 }, { key: 'bob', label: msg('Sobe e desce do quadril'), min: 0, max: 20, step: 0.5 },
  { key: 'bobShift', label: msg('Atraso do sobe e desce'), min: 0, max: 0.5, step: 0.01 }, { key: 'lean', label: msg('Inclinação do tronco'), min: -30, max: 60, step: 1 },
  { key: 'head', label: msg('Cabeça baixa ou erguida'), min: -40, max: 40, step: 1 }, { key: 'rock', label: msg('Balanço do tronco'), min: -30, max: 30, step: 1 },
  { key: 'shift', label: msg('Quadril de um lado ao outro'), min: -30, max: 30, step: 0.5 }, { key: 'wide', label: msg('Abertura das pernas'), min: 0, max: 60, step: 0.5 },
  { key: 'arm', label: msg('Balanço dos braços'), min: 0, max: 90, step: 1 }, { key: 'armBase', label: msg('Braços à frente'), min: -90, max: 90, step: 1 },
  { key: 'elbow', label: msg('Cotovelo dobrado'), min: 0, max: 150, step: 1 }, { key: 'elbowSwing', label: msg('Balanço do cotovelo'), min: 0, max: 60, step: 1 },
  { key: 'flap', label: msg('Cotovelo abre com o pé no ar'), min: 0, max: 40, step: 1 },
]
export const HUMAN_FEEL_KEYS: Key<HumanFeel>[] = [
  { key: 'mix', label: msg('Troca de movimento (s)'), min: 0.02, max: 0.6, step: 0.01 }, { key: 'landMix', label: msg('Sair do pouso do pulo correndo (s)'), min: 0.05, max: 0.8, step: 0.01 },
  { key: 'fallScare', label: msg('Queda longa: tempo até o susto (s)'), min: 0.1, max: 3, step: 0.05 }, { key: 'weakHp', label: msg('Vida baixa: abaixo de'), min: 0, max: 0.9, step: 0.05 },
]
export const HUMAN_SKEL_LABEL: Record<HumanSkelId, string> = { adult: msg('Adulto'), child: msg('Criança') }
export const HUMAN_GAIT_LABEL: Record<HumanGaitId, string> = { walk: msg('Caminhada'), run: msg('Corrida'), crouch: msg('Agachado andando'), brood: msg('Andar chocando'), zombie: msg('Caminhada zumbi') }
export const HUMAN_CUE_LABEL: Record<HumanCue, string> = {
  hurt: msg('Levou dano'), blast: msg('Arremessado por explosão'), heavy: msg('Golpe forte'), swing: msg('Golpe'), charged: msg('Carga completa'), charge: msg('Carregando'),
  fire: msg('Atirando'), slam: msg('Pulo chocante'), dive: msg('Mergulho'), fall: msg('Queda longa'), weak: msg('Vida baixa'), eat: msg('Comendo ou bebendo'), calm: msg('Estado buda'),
  fizz: msg('Efeito do refrigerante'), seat: msg('Sentado tocando'), leap: msg('Pulo correndo'), run: msg('Correndo'), sneak: msg('Andando agachado ou chocando'),
}
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
// the values written in this file, before any saved version is set over them
const CODE_TUNING: HumanTuning = copy({ skel: HUMAN_SKEL, gaits: HUMAN_GAITS, faces: HUMAN_EXPRESSIONS, feel: HUMAN_FEEL })
export const defaultHumanTuning = (): HumanTuning => copy(CODE_TUNING)
const num = (v: unknown, def: number, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : def
const rec = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
/** Keeps only the known values, each within its range; whatever is missing or broken is the code's. */
export function normalizeHumanTuning(raw: unknown): HumanTuning {
  const out = defaultHumanTuning(), src = rec(raw)
  for (const id of Object.keys(out.skel) as HumanSkelId[]) { const from = rec(rec(src.skel)[id]); for (const k of HUMAN_SKEL_KEYS) out.skel[id][k.key] = num(from[k.key], out.skel[id][k.key], k.min, k.max) }
  for (const id of Object.keys(out.gaits) as HumanGaitId[]) {
    const from = rec(rec(src.gaits)[id]), g = out.gaits[id] as Record<string, unknown>
    for (const k of HUMAN_GAIT_KEYS) { const v = num(from[k.key], (g[k.key] as number | undefined) ?? 0, k.min, k.max); if (v !== 0 || g[k.key] !== undefined) g[k.key] = v }
  }
  for (const c of HUMAN_CUES) {
    const from = rec(rec(src.faces)[c]), d = out.faces[c]
    if (typeof from.mood === 'string' && from.mood in HUMAN_MOODS) d.mood = from.mood as HumanMood
    const talk = num(from.talk, d.talk ?? 0, 0, 1), linger = num(from.linger, d.linger ?? 0, 0, 3)
    if (talk > 0) d.talk = talk; else delete d.talk
    if (linger > 0) d.linger = linger; else delete d.linger
  }
  for (const k of HUMAN_FEEL_KEYS) out.feel[k.key] = num(rec(src.feel)[k.key], out.feel[k.key], k.min, k.max)
  return out
}
let tuningRev = 0
/** Counts every change of the values in use: who keeps something drawn from them compares it. */
export const humanTuningRev = () => tuningRev
/** Sets the values in use (null: the code's). Says whether anything changed. */
export function setHumanTuning(t: HumanTuning | null) {
  const next = normalizeHumanTuning(t)
  if (JSON.stringify(next) === JSON.stringify({ skel: HUMAN_SKEL, gaits: HUMAN_GAITS, faces: HUMAN_EXPRESSIONS, feel: HUMAN_FEEL })) return false
  const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from) }
  for (const id of Object.keys(next.skel) as HumanSkelId[]) put(HUMAN_SKEL[id], next.skel[id])
  for (const id of Object.keys(next.gaits) as HumanGaitId[]) put(HUMAN_GAITS[id], next.gaits[id])
  for (const c of HUMAN_CUES) put(HUMAN_EXPRESSIONS[c], next.faces[c])
  put(HUMAN_FEEL, next.feel)
  tuningRev++
  return true
}
