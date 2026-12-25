// The drawings of "A entrega" (Dortmund, 3 March 1966): Chi, Pig and Ken with the faces of that night, the city in
// evening dress, the farm and the first sight of the Opera. All of it becomes images once (lib/cutscene/sprites.ts).
import * as H from '@/lib/chicken/humanoid'
import type { HumanPose, HumanSpec } from '@/lib/chicken/humanoid'
import { LOOK_ART } from '@/lib/chicken/look-art'
import { ITEM_SVG } from '@/lib/pigchicken/art'
import { characterPoses, sprite, tinted, type Box, type Sprite } from '../sprites'
import { chanceAt } from '../timeline'

const FIGURE: Box = [-230, -350, 460, 410], PERSON: Box = [-190, -345, 380, 385]

// ---------- gradients ----------
const DEFS = `<radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".4" stop-color="#ffb84a" stop-opacity=".28"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".5"/><stop offset="1" stop-color="#ffdf9a" stop-opacity=".04"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1128"/><stop offset=".7" stop-color="#1c2f58"/><stop offset="1" stop-color="#31476f"/></linearGradient>
<linearGradient id="warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3216"/><stop offset="1" stop-color="#b8742c"/></linearGradient>
<linearGradient id="beam"><stop offset="0" stop-color="#fff0b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient>
<radialGradient id="vig" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02040c" stop-opacity=".72"/></radialGradient>
<pattern id="mesh" width="44" height="40" patternUnits="userSpaceOnUse"><path d="M0 10L12 0H32L44 10V20L32 30H12L0 20zM12 30V40M32 30V40" fill="none" stroke="#c9ccd6" stroke-width="2.6"/></pattern>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter><filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>`

// ---------- faces of that night ----------
const pigFace = (mood: 'sad' | 'sleep') => mood === 'sleep'
  ? '<ellipse cx="-27" cy="-179" rx="16" ry="17" fill="#f4917f"/><ellipse cx="3" cy="-187" rx="10" ry="13" fill="#f4917f"/><path d="M-38 -177q11 9 22 0M-4 -185q7 7 13 0" stroke="#5b2a22" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M-26 -161q16 26 32 4l0 -8z" fill="#f4917f"/><path d="M-20 -149q10 6 20 -2" stroke="#7b1e27" stroke-width="3" fill="none" stroke-linecap="round"/>'
  : '<path d="M-44 -199L-10 -199L-10 -187L-44 -180z" fill="#f28a78"/><path d="M-10 -203L14 -203L14 -190L-10 -196z" fill="#f28a78"/><path d="M-42 -186L-14 -194M-6 -199L11 -192" stroke="#5b2a22" stroke-width="3.6" stroke-linecap="round"/><path d="M-28 -162L8 -156L6 -128L-28 -134z" fill="#f4917f"/><path d="M-18 -141q9 -9 20 -5" stroke="#7b1e27" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
// the red blanket over the shoulders, like a cape
const CAPE = '<path d="M-54 -128C-86 -112 -112 -50 -118 6Q-90 20 -64 8Q-36 22 -12 10Q8 18 20 6C24 -34 10 -76 -2 -98C10 -108 24 -112 30 -120C6 -134 -30 -140 -54 -128Z" fill="#c4231a"/><path d="M-54 -128C-30 -140 6 -134 30 -120L24 -108C0 -120 -30 -126 -58 -112Z" fill="#e4473a"/><path d="M-78 -90Q-92 -40 -92 8M-46 -100Q-54 -40 -52 10M-16 -88Q-12 -40 -16 8" stroke="#8d140f" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M-116 -4Q-90 10 -64 -2Q-36 12 -12 0Q8 8 21 -4" stroke="#f0b04a" stroke-width="5" fill="none"/>'
const kenMouth = '<path d="M-10 -152Q6 -147 22 -149Q22 -141 14 -139Q0 -138 -10 -145z" fill="#fae4c8"/><path d="M3 -144q8 -4 15 0" stroke="#3a1a14" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
const kenAsleep = '<path d="M-24 -174h36v18h-36z" fill="#f0801f"/><path d="M12 -174h26v18h-26z" fill="#f0801f"/><path d="M-19 -164q13 9 26 0M17 -165q8 7 17 0" stroke="#3a1a14" stroke-width="3.6" fill="none" stroke-linecap="round"/>'
/** Ken with his eyes wide open, looking `x` ahead (negative: over his shoulder). */
const kenWide = (x = 0) => `<ellipse cx="-6" cy="-165" rx="14" ry="13" fill="#fff8e8"/><ellipse cx="25" cy="-166" rx="9.5" ry="11.5" fill="#fff8e8"/><circle cx="${x}" cy="-164" r="6" fill="#2a1410"/><circle cx="${28 + x * .6}" cy="-165" r="5" fill="#2a1410"/><circle cx="${x - 2}" cy="-167" r="2" fill="#fff"/><circle cx="${26 + x * .6}" cy="-168" r="1.6" fill="#fff"/><path d="M-22 -186q12 -10 26 -5M17 -190q10 -5 17 3" stroke="#3a1a14" stroke-width="3" fill="none" stroke-linecap="round"/>${kenMouth}`
const moved = (inner: string, x: number, y: number) => `<g transform="translate(${x} ${y})">${inner}</g>`

// ---------- the city in evening dress ----------
export type Dress = 'tails' | 'gown' | 'farmer'
/** What one person of the story wears; `undead`: green, torn and with a zombie's bearing. */
export function person(kind: Dress, undead: boolean, i = 0): HumanSpec {
  const skin = undead ? ['#9fb97c', '#8aa66f', '#b4c79a'][i % 3] : ['#f4c7a1', '#dba06f'][i % 2]
  const base = { skel: 'adult' as const, skin, ink: undead ? '#232b1c' : '#2b1a14', zombieFace: undead, zombiePose: undead, sleeve: 1, tornSleeve: undead, limpHands: undead }
  if (kind === 'tails') {
    const cloth = undead ? '#363b42' : '#1d1f29'
    return { ...base, hair: { style: 'curto', color: ['#2a1d1a', '#6b6358', '#4a3020'][i % 3], messy: undead }, top: { color: cloth, hem: 30, wt: 40, wb: 50, torn: undead }, sleeveColor: cloth, legs: { type: 'full', color: undead ? '#2b2f35' : '#15161d', shoes: '#0d0d10', torn: undead } }
  }
  if (kind === 'gown') return {
    ...base, hair: { style: (['longo', 'coques', 'rabo'] as const)[i % 3], color: ['#c9a24a', '#3d2418', '#8a4a26'][i % 3], tie: '#e8e0c8', messy: undead },
    top: { color: ['#8f2f5b', '#2e6f73', '#b08a3c', '#5a4390'][i % 4], hem: 88, wt: 32, wb: 104, band: '#e9dcae', torn: undead }, sleeve: .4, sleeveColor: '#efe9da', legs: { type: 'bare', shoes: '#efe9da', torn: false },
  }
  return { ...base, hair: { style: 'chapeu', color: '#6b4a2c', cap: '#d9b565', tie: '#6b2a1a' }, top: { color: '#3e6b4a', hem: 12, wt: 44, wb: 54, band: '#5a3a22' }, sleeveColor: '#3e6b4a', legs: { type: 'full', color: '#4a5a78', shoes: '#3a2a1e' } }
}
const TOP_HAT = '<g transform="translate(6 -258) rotate(6)"><path d="M-25 0L-22 -46Q0 -52 24 -46L25 0z" fill="#14151c"/><path d="M-25 -4L25 -4L25 -13L-25 -13z" fill="#5a2230"/><ellipse cx="0" cy="0" rx="40" ry="7" fill="#1b1c25"/></g>'
function figure(spec: HumanSpec, pose: HumanPose, { hat = false, baton = false, bucket = false, shocked = false } = {}) {
  const joints = H.humanSolve(H.HUMAN_SKEL.adult, pose), head = joints.head, hand = joints.wristF
  return H.humanFigure(spec, pose, shocked ? { mood: 'shocked' } : undefined)
    + (hat ? `<g transform="translate(${head[0] - 6} ${head[1] + 225})">${TOP_HAT}</g>` : '')
    + (baton ? `<path d="M${hand[0]} ${hand[1] - 4}l26 -52" stroke="#fff5dc" stroke-width="5" stroke-linecap="round"/>` : '')
    + (bucket ? `<path d="M${hand[0] - 17} ${hand[1] + 8}h34l-5 34h-24z" fill="#8a8f98"/><path d="M${hand[0] - 17} ${hand[1] + 10}q17 -22 34 0" stroke="#5c6068" stroke-width="3" fill="none"/>` : '')
}
const STEPS = 10
const steps = (undead: boolean) => Array.from({ length: STEPS }, (_, i) => H.humanGait(undead ? 'zombie' : 'walk', i / STEPS, { skel: 'adult', zombiePose: undead }))
const standing = (more: Partial<HumanPose> = {}, undead = false): HumanPose => ({ ...H.humanIdle({ skel: 'adult', zombiePose: undead }, 0), ...more })
const flying = standing({ lean: -20, head: -22, footF: { x: 38, y: 30, pitch: -30 }, footB: { x: -34, y: 22, pitch: 20 }, armF: { a: 128, b: 22 }, armB: { a: -70, b: -20 } })

// ---------- scenery ----------
const place = (inner: string, x: number, y: number, s: number, more = '') => `<g transform="translate(${x} ${y}) scale(${s})${more}">${inner}</g>`
const tree = (x: number, y: number, s: number, c: string) => place(`<path d="M-9 0L-5 -120L5 -120L9 0z" fill="${c}"/><path d="M0 -420L-70 -250L-42 -258L-98 -130L-60 -140L-120 -40L120 -40L60 -140L98 -130L42 -258L70 -250z" fill="${c}"/>`, x, y, s)
const planks = (x: number, y: number, w: number, h: number, c1: string, c2: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}"/><path d="${Array.from({ length: Math.ceil((w - 50) / 64) }, (_, i) => `M${x + 50 + i * 64} ${y}v${h}`).join('')}" stroke="${c2}" stroke-width="4"/>`
const lamp = (on: boolean) => `${on ? '<path d="M-30 -330L-210 0L210 0L30 -330z" fill="url(#cone)"/>' : ''}<path d="M-5 0L-3 -340L3 -340L5 0z" fill="#10131f"/><path d="M-12 0h24v-14h-24z" fill="#10131f"/><path d="M-20 -340Q0 -364 20 -340L14 -318L-14 -318z" fill="${on ? '#ffe2a0' : '#3a4052'}"/><path d="M-26 -340Q0 -374 26 -340z" fill="#10131f"/>${on ? '<circle cy="-330" r="80" fill="url(#glow)"/>' : ''}`
// Dortmund's Opera: the copper shell on its three supports, over a lit foyer
const OPERA = `<ellipse cx="0" cy="-20" rx="420" ry="150" fill="url(#glow)" opacity=".8"/><path d="M-250 0L-236 -66L236 -66L250 0z" fill="#ffcf7a"/><path d="${Array.from({ length: 17 }, (_, i) => `M${-240 + i * 30} 0L${(-226 + i * 28.3).toFixed(1)} -66`).join('')}" stroke="#4a3320" stroke-width="4"/><path d="M-330 6Q-250 -30 -170 -92Q-60 -190 0 -196Q60 -190 170 -92Q250 -30 330 6Q200 -58 110 -70Q0 -84 -110 -70Q-200 -58 -330 6z" fill="#4f8f7d"/><path d="M0 -196Q-60 -190 -170 -92Q-250 -30 -330 6Q-200 -58 -110 -70Q-40 -78 0 -196z" fill="#6fb39d"/><path d="M0 -196Q-30 -120 -110 -70M0 -196Q30 -120 110 -70M0 -196V-80" stroke="#36705f" stroke-width="4" fill="none"/>`
function house(w: number, h: number, color: string, lit: number, seed: number) {
  let out = `<path d="M0 0v${-h}l${w / 2} ${-w * .32}l${w / 2} ${w * .32}v${h}z" fill="${color}"/>`
  for (let row = 0; row < Math.floor(h / 62); row++) for (let k = 0; k < Math.floor(w / 46); k++) {
    const n = seed * 97 + row * 13 + k
    out += `<rect x="${16 + k * 46}" y="${-h + 16 + row * 62}" width="22" height="34" fill="${chanceAt(n) < lit ? '#ffc861' : '#0a1022'}" opacity="${chanceAt(n + .5) < .5 ? .9 : .65}"/>`
  }
  return out
}
const bricks = (w: number, h: number) => `<rect width="${w}" height="${h}" fill="#8a5a34"/><path d="${Array.from({ length: Math.ceil(h / 50) }, (_, r) => `M0 ${r * 50}H${w}${Array.from({ length: Math.ceil(w / 100) }, (_, k) => `M${k * 100 + (r % 2) * 50} ${r * 50}v50`).join('')}`).join('')}" stroke="#74492a" stroke-width="4" fill="none"/><rect width="${w}" height="${h}" fill="#0d1530" opacity=".42"/>`
const frame = (x: number) => `<rect x="${x - 9}" y="101" width="468" height="678" fill="none" stroke="#2a1a10" stroke-width="24"/><rect x="${x - 20}" y="776" width="490" height="26" fill="#3b2516"/><path d="M${x - 20} 778h490" stroke="#6b4a2a" stroke-width="4"/>`
const plank = (y: number, h: number, r: number, seed: number) => `<g transform="rotate(${r} 800 ${y})"><rect x="-60" y="${y}" width="1720" height="${h}" fill="#143a1c"/><path d="M-60 ${y + 4}h1720" stroke="#2f7a3c" stroke-width="7"/><path d="M-60 ${y + h - 4}h1720" stroke="#071409" stroke-width="9"/><path d="${Array.from({ length: 6 }, (_, i) => `M${(chanceAt(seed + i) * 1500).toFixed(0)} ${(y + h * (.3 + chanceAt(seed + i + .3) * .5)).toFixed(0)}h${(80 + chanceAt(seed + i + .6) * 160).toFixed(0)}`).join('')}" stroke="#0f2c15" stroke-width="3"/></g>`

const NOTE = (c: string) => `<ellipse rx="13" ry="9.5" transform="rotate(-20)" fill="${c}"/><path d="M11 -4V-52Q28 -44 26 -24" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`
const BLANKET = '<path d="M-120 0Q-112 -96 -30 -104Q66 -106 112 -40L118 0z" fill="#c4231a"/><path d="M-120 -4Q-60 8 0 -4T118 -4" stroke="#f0b04a" stroke-width="6" fill="none"/><path d="M-70 -84Q-60 -40 -74 0M-10 -104Q4 -50 -6 0M50 -90Q66 -46 58 0" stroke="#8d140f" stroke-width="4" fill="none"/>'
const WALK_BOX: Box = [-150, -330, 300, 345]

export type Walker = { steps: Sprite[] }
export type DeliveryArt = Awaited<ReturnType<typeof loadDeliveryArt>>

/** Draws everything once. `scale`: canvas pixels per stage unit. */
export async function loadDeliveryArt(scale: number) {
  const k = Math.max(.5, Math.min(1.6, scale))
  const art = (markup: string, box: Box, size = 1) => sprite(markup, box, size * k, DEFS)
  const all = (list: string[], box: Box, size = 1) => Promise.all(list.map(markup => art(markup, box, size)))
  const [idle, brood, crouch, jump, walk, armed, armedJump, pigIdle, pigBrood, kenIdle, kenBrood, kenJump, kenRun] = await Promise.all([
    characterPoses('caipira', 'idle'), characterPoses('caipira', 'brood'), characterPoses('caipira', 'crouch'), characterPoses('caipira', 'jump'), characterPoses('caipira', 'walk', { vx: 120, held: 'pistol', count: 10, every: 55 }),
    characterPoses('caipira', 'idle', { held: 'pistol' }), characterPoses('caipira', 'jump', { held: 'pistol' }),
    characterPoses('porco-rosa', 'idle'), characterPoses('porco-rosa', 'brood'),
    characterPoses('raposa-vermelha', 'idle'), characterPoses('raposa-vermelha', 'brood'), characterPoses('raposa-vermelha', 'jump'), characterPoses('raposa-vermelha', 'run', { vx: 260, count: 8, every: 45 }),
  ])
  const pose = steps(true), live = steps(false)
  const walker = async (kind: Dress, i: number, hat: boolean, size: number): Promise<Walker> => ({ steps: await all(pose.map(p => figure(person(kind, true, i), p, { hat })), WALK_BOX, size)  })
  const farmer = person('farmer', false), tails = person('tails', true, 0), maestro = person('tails', true, 2)
  const bent = standing({ lean: 10, head: 14, armF: { a: 52, b: 18 }, armB: { a: 20, b: 14 } })
  const dark = async (markup: string) => art(`<g filter="url(#shadow)">${markup}</g>`, PERSON, 1.2).then(s => tinted(s, '#120d14', 1))
  const headBox: Box = [-60, -300, 210, 200]
  const kenHead = (face: string) => art(kenIdle[0] + face, [-70, -290, 210, 200], 5.4)

  const [chi, pig, ken, farm, crowd, shadows, city, notes] = await Promise.all([
    (async () => ({
      idle: await art(idle[0], FIGURE, 2), brood: await art(brood[0], FIGURE), crouch: await art(crouch[0], FIGURE, 1.8), jump: await art(jump[0], FIGURE), big: await art(idle[0], [-120, -300, 260, 320], 3),
      face: await art(idle[0], headBox, 5.2), armed: await art(armed[0], FIGURE, 1.1), armedJump: await art(armedJump[0], FIGURE), walk: await all(walk, FIGURE, 1.1),
      head: await art(moved(LOOK_ART.headSvg(LOOK_ART.breedLook('caipira')), -48, 194), [-60, -70, 130, 130], 2.4),
      pistol: await art(ITEM_SVG.pistol ?? '', [-60, -40, 120, 80], 3.6),
    }))(),
    (async () => ({ sad: await art(pigIdle[0] + pigFace('sad') + CAPE, FIGURE, 1.1), asleep: await art(pigBrood[0] + moved(pigFace('sleep'), 12, 24), FIGURE), blanket: await art(BLANKET, [-130, -115, 260, 130]) }))(),
    (async () => ({
      idle: await art(kenIdle[0], FIGURE), longing: await art(kenIdle[0] + kenMouth, FIGURE, 1.7), longingBlink: await art(kenIdle[0] + kenAsleep + kenMouth, FIGURE, 1.7), asleep: await art(kenBrood[0] + moved(kenAsleep, 10, 22), FIGURE), wide: await art(kenIdle[0] + kenWide(), FIGURE),
      jump: await art(kenJump[0] + moved(kenWide(), 3, -8), FIGURE), run: await all(kenRun, FIGURE), face: await kenHead(kenWide(3)), away: await kenHead(kenWide(-7)), shut: await kenHead(kenAsleep + kenMouth),
    }))(),
    (async () => ({
      pour: await all([0, 3, 6, 3].map(d => figure(farmer, { ...bent, armF: { a: 52 + d, b: 18 - d } }, { bucket: true })), PERSON, 1.45),
      walk: await all(live.map(p => figure(farmer, { ...p, armF: { a: 22, b: 10 } }, { bucket: true })), PERSON, 1.45),
      free: await all(live.map(p => figure(farmer, p)), PERSON), drive: await art(figure(farmer, standing({ lean: 4, armF: { a: 62, b: 20 }, armB: { a: 58, b: 16 } })), PERSON),
    }))(),
    (async () => ({
      walkers: await Promise.all([walker('gown', 0, false, 1.4), walker('tails', 1, true, 1.4), walker('gown', 1, false, 1.4), walker('tails', 0, true, 1.4), walker('gown', 3, false, 1.4), walker('tails', 2, false, 1.4)]),
      maestro: await all([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return figure(maestro, standing({ lean: -4, head: -14 + Math.sin(a) * 4, armF: { a: 128 + Math.cos(a) * 26, b: -26 + Math.sin(a) * 22 }, armB: { a: 96 + Math.sin(a) * 14, b: -60 } }), { baton: true }) }), PERSON, 1.5),
      flying: await Promise.all([art(figure(person('gown', true, 0), flying, { shocked: true }), PERSON), art(figure(person('tails', true, 1), flying, { shocked: true }), PERSON), art(figure(person('gown', true, 1), flying, { shocked: true }), PERSON), art(figure(person('tails', true, 2), flying, { shocked: true }), PERSON)]),
    }))(),
    (async () => ({
      walk: await Promise.all(live.map(p => dark(figure(farmer, p)))), stand: await dark(figure(farmer, standing())), groom: await dark(figure(farmer, standing({ head: -6, armF: { a: 150, b: 34 } }))),
      ring: await dark(figure(farmer, standing({ lean: 4, armF: { a: 88, b: 0 } }))), back: await dark(figure(farmer, standing({ lean: -14, head: -16, hipDx: -8, armF: { a: 120, b: 30 }, armB: { a: -20, b: 60 } }))),
      wait: await dark(figure(tails, standing({}, true), { hat: true })), lunge: await dark(figure(tails, standing({ lean: 34, head: 16, hipDx: 12, armF: { a: 92, b: -4 }, armB: { a: 74, b: 6 } }, true), { hat: true })),
      step: await Promise.all(pose.map(p => dark(figure(tails, p, { hat: true })))), hen: await art(`<g filter="url(#shadow)">${idle[0]}</g>`, FIGURE).then(s => tinted(s, '#120d14', 1)),
    }))(),
    (async () => ({
      sky: await art('<rect x="-200" y="-400" width="2000" height="1400" fill="url(#sky)"/>', [-200, -400, 2000, 1400], .4),
      // the three windows, wall and frames only: what lives in them is drawn between the two
      wall: await art(planks(0, 0, 1600, 900, '#1c1320', '#120c16'), [0, 0, 1600, 900], 1.4),
      frames: await art(frame(70) + frame(575) + frame(1080), [0, 0, 1600, 900], 1.4),
      barn: await art(`<rect x="70" y="110" width="450" height="660" fill="url(#warm)"/>${planks(70, 110, 450, 480, '#7a4a22', '#5e3617')}<rect x="70" y="700" width="450" height="80" fill="#a8742e"/><path d="M70 712h450" stroke="#d8a24a" stroke-width="5" stroke-dasharray="22 9"/><circle cx="300" cy="150" r="230" fill="url(#glow)"/><path d="M300 100V146" stroke="#2a1a10" stroke-width="5"/><path d="M276 168Q300 124 324 168z" fill="#2a1a10"/><circle cx="300" cy="172" r="11" fill="#fff1b8"/>`, [70, 110, 450, 670], 1.6),
      trough: await art('<path d="M-49 -34h98l-14 34h-70z" fill="#7b8592"/>', [-50, -40, 100, 42], 1.6),
      woods: await art(`<rect x="575" y="110" width="450" height="660" fill="url(#sky)"/>${tree(640, 640, 1.05, '#0f1c38')}${tree(760, 630, 1.2, '#13233f')}${tree(985, 640, 1.25, '#0d1934')}${tree(890, 630, 1, '#142645')}<path d="M575 610Q780 570 1025 616V780H575z" fill="#16294a"/><ellipse cx="905" cy="560" rx="150" ry="120" fill="#7f9fdc" opacity=".22" filter="url(#soft)"/>`, [575, 110, 450, 670], 1.4),
      mesh: await art('<path d="M575 700h450v80h-450z" fill="#2a1a12"/><circle cx="600" cy="560" r="260" fill="url(#glow)" opacity=".5"/><rect x="575" y="110" width="450" height="660" fill="url(#mesh)" opacity=".5"/>', [575, 110, 450, 670], 1.6),
      yard: await art(`<rect x="1080" y="110" width="450" height="660" fill="#101b36"/>${planks(1080, 110, 450, 560, '#2a2333', '#1d1826')}<rect x="1080" y="670" width="450" height="110" fill="#16294a"/><rect x="1250" y="190" width="260" height="280" fill="url(#warm)"/><circle cx="1385" cy="300" r="260" fill="url(#glow)" opacity=".9"/><rect x="1250" y="440" width="260" height="30" fill="#d8a24a"/>`, [1080, 110, 450, 670], 1.6),
      pane: await art('<path d="M1380 190v280M1250 326h260" stroke="#2a1a10" stroke-width="9"/><rect x="1250" y="190" width="260" height="280" fill="none" stroke="#2a1a10" stroke-width="16"/>', [1236, 176, 288, 308], 1.6),
      // the farm at night, for the ride's start
      farm: await art(`${[60, 180, 420, 560, 1180, 1330, 1500].map((x, i) => tree(x, 650, .8 + chanceAt(i) * .5, i % 2 ? '#101d3a' : '#0c1730')).join('')}<path d="M-200 640Q700 600 1800 650V900H-200z" fill="#152544"/><path d="M60 650V400L250 290L440 400V650z" fill="#3a1d1c"/><path d="M40 410L250 280L460 410" stroke="#1c0f14" stroke-width="20" fill="none"/><rect x="200" y="420" width="100" height="90" fill="#ffc861"/><path d="M250 420v90M200 465h100" stroke="#2a1414" stroke-width="7"/><circle cx="250" cy="465" r="150" fill="url(#glow)"/><path d="M-200 770Q800 730 1800 780V1000H-200z" fill="#0e1a34"/>`, [-200, 0, 2000, 1000]),
      gate: await art('<path d="M30 790V560M170 790V560M30 600H170M30 660H170M30 720H170M30 740L170 590" stroke="#2c1a14" stroke-width="15"/><path d="M382 790V560" stroke="#2c1a14" stroke-width="20"/>', [10, 540, 400, 260]),
      beam: await art('<path d="M0 -28L340 -112V148L0 8z" fill="url(#beam)"/><circle r="70" fill="url(#glow)"/>', [-80, -120, 430, 280]),
      opera: await art(OPERA, [-430, -215, 860, 260], 1.3),
      houses: await Promise.all([[230, 330, '#16223f', .35], [190, 250, '#1a2949', .3], [200, 280, '#1a2949', .25], [260, 370, '#16223f', .35], [210, 300, '#131d38', .15]].map(([w, h, c, lit], i) => art(house(w as number, h as number, c as string, lit as number, i + 1), [0, -(h as number) - (w as number) * .33, w as number, (h as number) + (w as number) * .33]))),
      lamp: await art(lamp(true), [-215, -415, 430, 420], 1.5), lampOff: await art(lamp(false), [-40, -385, 80, 390], 1.5),
      slats: await art(`${plank(-40, 246, -.4, 1)}${plank(566, 60, .3, 20)}${plank(752, 200, -.3, 40)}<rect x="-60" y="-20" width="170" height="960" fill="#0c2412"/><path d="M106 -20V940" stroke="#2f7a3c" stroke-width="6"/><rect x="1500" y="-20" width="170" height="960" fill="#0c2412"/><path d="M1503 -20V940" stroke="#071409" stroke-width="8"/>`, [-60, -50, 1720, 1000]),
      brick: await art(bricks(1600, 720), [0, 0, 1600, 720]), light: await art('<g filter="url(#soft)"><path d="M1260 150L380 -40V800L1260 700z" fill="#ffc861" opacity=".34"/><path d="M1260 170L620 40V730L1260 690z" fill="#ffd98a" opacity=".32"/></g>', [300, -80, 1000, 900], .4),
      hall: await art('<rect x="1272" y="152" width="246" height="578" fill="#ffd98a"/><circle cx="1395" cy="420" r="330" fill="url(#glow)"/>', [1060, 80, 540, 680]),
      doorFrame: await art('<path d="M1250 130h290v600h-22V152h-246v578h-22z" fill="#2c1a10"/><path d="M1220 716h350v22h-350z" fill="#4a3a34"/><rect x="1196" y="400" width="30" height="46" rx="6" fill="#d9c9a0"/><circle cx="1211" cy="423" r="8" fill="#a02a1c"/>', [1190, 120, 390, 625]),
      mist: await art('<circle r="100" fill="#eef6ff" filter="url(#soft)" opacity=".8"/>', [-150, -150, 300, 300], .3), smoke: await art('<circle r="80" fill="#9fb0d4" filter="url(#soft)"/>', [-130, -130, 260, 260], .4),
      vignette: await art('<rect width="1600" height="900" fill="url(#vig)"/>', [0, 0, 1600, 900], .4),
    }))(),
    Promise.all(['#ffe27a', '#ff9c6b', '#8fe3ff', '#ff7a8a'].map(c => art(NOTE(c), [-20, -60, 60, 76], 1.8))),
  ])
  const night = (s: Sprite) => tinted(s, '#0b1534', .38)
  return {
    chi: { ...chi, night: night(chi.idle), nightCrouch: night(chi.crouch), nightBig: tinted(chi.big, '#0b1534', .22) }, pig, ken: { ...ken, night: night(ken.asleep), dark: tinted(ken.idle, '#0b1534', .25) }, farm, shadows, city, notes,
    crowd: { ...crowd, black: crowd.walkers.map(w => ({ steps: w.steps.map(s => tinted(s, '#0e0d17', 1)) })), far: crowd.walkers.map(w => ({ steps: w.steps.map(s => tinted(s, '#1a2748', .82)) })) },
  }
}
