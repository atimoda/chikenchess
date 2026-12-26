// The people of the story, posed anew in every frame from the game's humanoids (lib/chicken/humanoid.ts): the owner of
// the hens, and the city in evening dress, which is the same horde the playground sends (lib/chicken/humanoid-horde.ts).
import * as H from '@/lib/chicken/humanoid'
import type { HumanFace, HumanJoints, HumanPose, HumanSpec } from '@/lib/chicken/humanoid'
import { hordeZombie } from '@/lib/chicken/humanoid-horde'
import { ITEM_SVG } from '@/lib/pigchicken/art'
import type { Ctx } from '../timeline'
import { drawing, paint, plain, type Drawing, type Point, type Tone } from '../drawing'
import { headBehind, torsoBehind } from './behind'
import { stand, type Placing } from './rig'

const RAD = Math.PI / 180
export type Act = Placing & { pose: HumanPose; face?: HumanFace }
/** The owner of Chicken's Delivery: straw hat, green shirt, red neckerchief. */
export const OWNER: HumanSpec = {
  skel: 'adult', skin: '#f0bd92', ink: '#2b1a14', zombieFace: false, zombiePose: false, tornSleeve: false, limpHands: false,
  hair: { style: 'chapeu', color: '#8a5a34', cap: '#e3c26b', tie: '#b3271b' }, top: { color: '#3f7a52', hem: 12, wt: 44, wb: 54, band: '#5a3a22' }, sleeve: 1, sleeveColor: '#3f7a52', legs: { type: 'full', color: '#44567a', shoes: '#3a2a1e' },
}
/** The same man with the hat gone. */
export const BAREHEAD: HumanSpec = { ...OWNER, hair: { style: 'curto', color: '#8a5a34' } }
const adult = (seed: number, wear: 'gala' | 'maestro') => hordeZombie({ look: seed, child: false, wear })!
/** The city, dead and still dressed for the opening night. */
export const crowdOf = (seed: number) => adult(seed, 'gala')
export const maestro = () => adult(66, 'maestro')

type Piece = { kind: 'line'; color: string; width: number; dyn: (J: HumanJoints) => Record<string, string> } | { kind: 'dot'; rx: number; ry: number; color: string; dyn: (J: HumanJoints) => Record<string, string> } | { kind: 'art'; art: Drawing; key: string; dyn: (J: HumanJoints) => Record<string, string> }
const known = new WeakMap<HumanSpec, Map<string, Piece[]>>(), art = new Map<string, Drawing>()
const attributes = (text: string) => Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])) as Record<string, string>
const drawn = (markup: string) => { let d = art.get(markup); if (!d) art.set(markup, d = drawing(markup)); return d }
function pieces(v: HumanSpec, face: HumanFace) {
  const talk = Math.round((face.talk ?? 0) * 8) / 8, shut = (face.blink ?? 0) > .6 ? 1 : 0, key = `${face.mood ?? ''}|${talk}|${shut}`
  let faces = known.get(v); if (!faces) known.set(v, faces = new Map())
  let list = faces.get(key)
  if (!list) faces.set(key, list = H.humanNodes(v, { mood: face.mood, talk, blink: shut }).map((n): Piece => {
    const a = attributes(n.fixed)
    if (n.tag === 'path') return { kind: 'line', color: a.stroke, width: Number(a['stroke-width']), dyn: n.dyn }
    if (n.tag === 'g') return { kind: 'art', art: drawn(n.inner ?? ''), key: n.key, dyn: n.dyn }
    return { kind: 'dot', rx: Number(a.r ?? a.rx), ry: Number(a.r ?? a.ry), color: a.fill, dyn: n.dyn }
  }))
  return list
}
export type Wearing = {
  hat?: number // a top hat; how many degrees askew
  baton?: number // degrees from the forearm
  belt?: boolean // the pistol at the belt
  badge?: boolean // the hen of the house on the back
  back?: number // 1: seen from behind, 0: the face; in between the head is turning
  /** what goes in the near hand or under the far arm, drawn there in the figure's own units */
  hand?: (g: Ctx, J: HumanJoints) => void
  under?: (g: Ctx, J: HumanJoints) => void
}
const PLACE = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)(?: rotate\(([-\d.e]+)\))?(?: scale\(([-\d.e]+)\))?/
const topHat = () => drawn('<path d="M-25 -2L-22 -48Q0 -54 24 -48L25 -2z" fill="#191a23"/><path d="M-25 -5L25 -5L25 -15L-25 -15z" fill="#6a2636"/><path d="M-16 -46L-18 -18" stroke="#34374a" stroke-width="5" stroke-linecap="round"/><ellipse cx="0" cy="-1" rx="42" ry="7.5" fill="#1f2029"/>')
/** The hen on the sign, as a badge: `r` wide. */
export const henBadge = (r: number, ground = '#f6ecd2', hen = '#b3271b') => `<circle r="${r}" fill="${ground}"/><g transform="scale(${r / 20})"><path d="M-13 3C-14 -5 -9 -9 -4 -6C0 -4 2 -8 3 -12C4 -16 10 -17 12 -13L16 -11L12 -9C12 -2 11 6 3 9C-6 11 -12 9 -13 3Z" fill="${hen}"/><path d="M3 -14C2 -19 6 -19 6 -16C7 -20 11 -19 10 -15Z" fill="${hen}"/><path d="M-3 9V14M2 9V14" stroke="${hen}" stroke-width="2"/></g>`

const backs = new WeakMap<HumanSpec, { head: Drawing; held: Drawing; past: Drawing; stole: boolean }>()
/** Somebody seen from behind, read once. */
function backOf(v: HumanSpec) {
  let b = backs.get(v)
  if (!b) { const { held, past } = torsoBehind(v); backs.set(v, b = { head: drawing(headBehind(v)), held: drawing(held), past: drawing(past), stole: !held }) }
  return b
}
/** Whoever is given a hat to wear leaves their own at home. */
const bareheaded = new WeakMap<HumanSpec, HumanSpec>()
const noHat = (v: HumanSpec) => { if (v.hair.style !== 'cartola') return v; let b = bareheaded.get(v); if (!b) bareheaded.set(v, b = { ...v, hair: { ...v.hair, style: 'lado' } }); return b }
export function person(g: Ctx, v: HumanSpec, t: number, act: (t: number) => Act, tone: Tone = plain, wearing: Wearing = {}) {
  if (wearing.hat !== undefined) v = noHat(v)
  const p = act(t), J = H.humanSolve(H.HUMAN_SKEL[v.skel], p.pose)
  stand(g, p, () => {
    for (const piece of pieces(v, p.face ?? {})) {
      const d = piece.dyn(J)
      if (piece.kind === 'line') { g.strokeStyle = tone(piece.color); g.lineWidth = piece.width; g.stroke(new Path2D(d.d)) }
      else if (piece.kind === 'dot') { g.fillStyle = tone(piece.color); g.beginPath(); g.ellipse(Number(d.cx), Number(d.cy), piece.rx, piece.ry, 0, 0, Math.PI * 2); g.fill() }
      else {
        const m = PLACE.exec(d.transform); if (!m) continue
        const at = (more: () => void) => { g.save(); g.translate(Number(m[1]), Number(m[2])); g.rotate(Number(m[3] ?? 0) * RAD); if (m[4]) g.scale(Number(m[4]), Number(m[4])); more(); g.restore() }
        const turned = wearing.back ?? 0, away = turned > .5
        if (away && piece.key === 'head') at(() => {
          // the hair narrows to one side as the head begins to turn; the face comes in from the other
          if (turned < 1) paint(g, piece.art, tone)
          g.translate(-1, 0); g.scale(1 - (1 - turned) * .8, 1); g.translate(1, 0); paint(g, backOf(v).head, tone)
        })
        else if (away && piece.key === 'torso') at(() => {
          const { held, past, stole } = backOf(v), cloth = piece.art[0]
          if (stole) paint(g, piece.art, tone); else { paint(g, [cloth], tone); g.save(); g.clip(cloth.path); paint(g, held, tone); g.restore() }
          paint(g, past, tone)
        })
        else at(() => paint(g, piece.art, tone))
        if (piece.key === 'torso') {
          if (wearing.badge) at(() => { g.translate(-4, -42); paint(g, drawn(henBadge(11)), tone) })
          if (wearing.belt) at(() => { g.translate(-19, 3); g.rotate(1.45); g.scale(.62, .62); paint(g, drawn(ITEM_SVG.pistol ?? ''), tone) })
          wearing.under?.(g, J)
        }
        if (piece.key === 'head' && turned && !away) {
          // the hair goes round the head as it turns
          const [hx, hy] = J.head; g.save(); g.translate(hx, hy); g.rotate(J.headDeg * RAD); g.beginPath(); g.arc(0, 0, 34.5, 0, Math.PI * 2); g.clip(); g.fillStyle = tone(v.hair.color); g.beginPath(); g.ellipse((turned - 1) * 66, -4, 37, 37, 0, 0, Math.PI * 2); g.fill(); g.restore()
        }
        if (piece.key === 'head' && wearing.hat !== undefined) { g.save(); g.translate(J.head[0], J.head[1]); g.rotate(J.headDeg * RAD); g.translate(2, -27); g.rotate(wearing.hat * RAD); paint(g, topHat(), tone); g.restore() }
      }
    }
    if (wearing.baton !== undefined) { const [x, y] = J.wristF, a = Math.atan2(y - J.elbowF[1], x - J.elbowF[0]) + wearing.baton * RAD; g.strokeStyle = tone('#fff5dc'); g.lineWidth = 3.6; g.beginPath(); g.moveTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6); g.lineTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58); g.stroke() }
    wearing.hand?.(g, J)
  })
}
/** Where the two eyes of somebody are on the stage. */
export function eyesOf(v: HumanSpec, { x, y, s = 1, flip, pose }: Act): Point[] {
  const { headR } = H.HUMAN_SKEL[v.skel], { head, headDeg } = H.humanSolve(H.HUMAN_SKEL[v.skel], pose), c = Math.cos(headDeg * RAD), n = Math.sin(headDeg * RAD)
  return [[.18, -.05], [.68, -.05]].map(([ex, ey]) => [x + (flip ? -s : s) * (head[0] + (ex * c - ey * n) * headR), y + s * (head[1] + (ex * n + ey * c) * headR)])
}
export const topHatAlone = (g: Ctx, tone: Tone = plain) => paint(g, topHat(), tone)
/** The straw hat alone, its brim at 0, 0. */
export const strawHat = (g: Ctx, tone: Tone = plain) => paint(g, drawn('<ellipse cx="0" cy="0" rx="55" ry="9.5" fill="#c4a552"/><path d="M-28 -2Q-29 -31 -1 -31Q27 -31 26 -2Q0 3 -28 -2Z" fill="#e3c26b"/><path d="M-28.5 -8Q0 -3 26 -8L26 -2Q0 3 -28 -2Z" fill="#b3271b"/>'), tone)

const foot = (x: number, y = 0, pitch = 0) => ({ x, y, pitch })
/** Standing, with whatever the moment changes. */
export const upright = (t: number, more: Partial<HumanPose> = {}): HumanPose => ({ ...H.humanIdle({ skel: 'adult', zombiePose: false }, t), ...more })
export const shambling = (t: number, more: Partial<HumanPose> = {}): HumanPose => ({ ...H.humanIdle({ skel: 'adult', zombiePose: true }, t), ...more })
export const walking = (p: number, more: Partial<HumanPose> = {}): HumanPose => ({ ...H.humanGait('walk', ((p % 1) + 1) % 1, { skel: 'adult', zombiePose: false }), ...more })
export const dragging = (p: number, more: Partial<HumanPose> = {}): HumanPose => ({ ...H.humanGait('zombie', ((p % 1) + 1) % 1, { skel: 'adult', zombiePose: true }), ...more })
/** Stage units a person at scale `s` covers in one cycle of a walk, for feet that do not slide. */
export const stride = (gait: 'walk' | 'zombie', s: number) => H.humanGaitDistance(gait, H.HUMAN_SKEL.adult) * s
export const sitting = (t: number, more: Partial<HumanPose> = {}): HumanPose => ({ ...H.humanSit({ skel: 'adult' }, t), ...more })
export const airborne = (more: Partial<HumanPose> = {}): HumanPose => ({ rootLift: 0, hipDx: 0, hipDrop: 0, lean: -20, head: -22, footF: foot(38, 30, -30), footB: foot(-34, 22, 20), armF: { a: 128, b: 22 }, armB: { a: -70, b: -20 }, ...more })
/** Between two poses: `k` of the way. */
export const between = H.humanBlend
/** From pose to pose, each reached at its second (`take`: how long the way there lasts). */
export function posing(t: number, list: readonly (readonly [at: number, pose: HumanPose, take?: number])[]): HumanPose {
  let now = list[0][1]
  for (let i = 1; i < list.length; i++) {
    const [at, pose, take = .35] = list[i], start = Math.max(at - take, list[i - 1][0])
    if (t <= start) break
    if (t >= at) { now = pose; continue }
    const k = (t - start) / (at - start)
    return H.humanBlend(now, pose, k * k * (3 - 2 * k))
  }
  return now
}
/** Where a point of a figure (one of its joints) is on the stage. */
export function jointAt(p: Act, name: 'head' | 'wristF' | 'wristB' | 'pelvis' | 'neck'): Point {
  const [x, y] = H.humanSolve(H.HUMAN_SKEL.adult, p.pose)[name], s = p.s ?? 1
  return [p.x + (p.flip ? -s : s) * (p.sx ?? 1) * x, p.y + s * (p.sy ?? 1) * y]
}
