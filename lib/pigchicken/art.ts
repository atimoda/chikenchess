// SVG art of the items held in the chicken's wing: pointing right, grip at (0, 0), in rig units.
// `box` is the art's bounding box [x, y, width, height], used to draw it on the canvas (pickups, inventory).
import type { ItemId } from './items'
import { CAGE_ART, cageItemArt } from './cage-art'
import { MINE_BOMB_BOX, mineBombSvg } from './mine-bomb-art'
import { pikBillSvg } from './piks-art'
import { sticksSvg } from './sticks'
import { goldEggSvg } from './egg-art'

type Art = { svg: string; box: [number, number, number, number]; pic?: Pic }
// a drawing (PNG) placed in rig units: `len` along its height, the point (gx, gy) of the picture (0..1) at the grip,
// then turned `rot` degrees around the grip (90 turns its top to point forward, -90 its bottom)
type Pic = { src: string; iw: number; ih: number; len: number; gx: number; gy: number; rot: number }

function picture(p: Pic): Art {
  const h = p.len, w = (p.len * p.iw) / p.ih
  const x = -p.gx * w, y = -p.gy * h
  const r = (p.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [px * c - py * s, px * s + py * c])
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1])
  const l = Math.floor(Math.min(...xs)), t = Math.floor(Math.min(...ys))
  return {
    pic: p,
    box: [l, t, Math.ceil(Math.max(...xs)) - l, Math.ceil(Math.max(...ys)) - t],
    svg: `<g transform="rotate(${p.rot})"><image href="${p.src}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" preserveAspectRatio="none"/></g>`,
  }
}
// a red gummy bear standing at (cx, cy), translucent like the real candy: a darker rim, a lighter core and a shine
function gummyBear(cx: number, cy: number, rot: number) {
  const parts = (dx: number, dy: number, k: number) => `
      <circle cx="${cx - 4.6 * k + dx}" cy="${cy - 10.4 * k + dy}" r="${2.7 * k}"/><circle cx="${cx + 4.6 * k + dx}" cy="${cy - 10.4 * k + dy}" r="${2.7 * k}"/>
      <circle cx="${cx + dx}" cy="${cy - 6.4 * k + dy}" r="${5.6 * k}"/>
      <ellipse cx="${cx + dx}" cy="${cy + 3 * k + dy}" rx="${6.2 * k}" ry="${6.8 * k}"/>
      <ellipse cx="${cx - 6.4 * k + dx}" cy="${cy + 0.6 * k + dy}" rx="${2.5 * k}" ry="${3.4 * k}"/><ellipse cx="${cx + 6.4 * k + dx}" cy="${cy + 0.6 * k + dy}" rx="${2.5 * k}" ry="${3.4 * k}"/>
      <ellipse cx="${cx - 3.8 * k + dx}" cy="${cy + 9.4 * k + dy}" rx="${3.2 * k}" ry="${2.6 * k}"/><ellipse cx="${cx + 3.8 * k + dx}" cy="${cy + 9.4 * k + dy}" rx="${3.2 * k}" ry="${2.6 * k}"/>`
  return `<g transform="rotate(${rot} ${cx} ${cy})">
    <g fill="#a3101f">${parts(0, 0, 1.08)}</g>
    <g fill="#e3192f">${parts(0, 0, 1)}</g>
    <g fill="#ff5b6b" opacity="0.55">${parts(-0.6, -0.6, 0.62)}</g>
    <ellipse cx="${cx - 2.2}" cy="${cy - 8.6}" rx="1.8" ry="1.1" fill="#fff" opacity="0.75"/>
    <ellipse cx="${cx - 3}" cy="${cy + 0.6}" rx="1.2" ry="2.6" fill="#fff" opacity="0.5"/>
    <circle cx="${cx - 1.8}" cy="${cy - 6.4}" r="0.7" fill="#7a0a16"/><circle cx="${cx + 1.8}" cy="${cy - 6.4}" r="0.7" fill="#7a0a16"/>
  </g>`
}

// ---------- the Trombone de vara and the Trombone baixo, from the side along the aim ----------
// the slide's way out at the 7th position (rig units), and how many steps of it the held art is drawn at
export const SLIDE_EXT = 75, SLIDE_STEPS = 12
const BRASS = { dark: '#c4780c', mid: '#f2a31b', hi: '#ffd98a', deep: '#a85f08', mouth: '#6b3a05', silver: '#d9d4c7', steel: '#8d877a' }
/**
 * A trombone with its slide out `ext` (0 closed … SLIDE_EXT at the 7th position): the mouthpiece at her mouth, the
 * slide's two inner tubes going forward and its outer tubes with the crook sliding over them (the front wing on its
 * brace), the bell section over it going back over her shoulder and forward to the bell, open forward. bass: the
 * bigger bore, the bigger bell and the two rotary valves behind; shut: the plunger mute over the bell.
 */
export function tromboneSvg(ext = 0, shut = false, bass = false) {
  const e = Math.max(0, Math.min(SLIDE_EXT, ext)), w = bass ? 1.25 : 1, bell = bass ? 15 : 12, bx = bass ? 34 : 30, by = -11
  const tube = (d: string, k: number) => `<path d="${d}" fill="none" stroke="${BRASS.dark}" stroke-width="${(3.4 * k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${BRASS.mid}" stroke-width="${(2.1 * k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`
  const outer = (y: number) => tube(`M${(-6 + e).toFixed(1)} ${y} L${(44 + e).toFixed(1)} ${y}`, 1.35 * w)
  return `${tube(`M-44 0 L${(30 + e * 0.98).toFixed(1)} 0 M-44 8 L${(30 + e * 0.98).toFixed(1)} 8`, 0.75 * w)}
    ${outer(0)}${outer(8)}
    ${tube(`M${(44 + e).toFixed(1)} 0 Q${(50 + e).toFixed(1)} 0 ${(50 + e).toFixed(1)} 4 Q${(50 + e).toFixed(1)} 8 ${(44 + e).toFixed(1)} 8`, 1.35 * w)}
    <rect x="${(22 + e).toFixed(1)}" y="-1.2" width="3.2" height="10.4" rx="1" fill="${BRASS.silver}" stroke="${BRASS.steel}" stroke-width="0.5"/>
    <path d="M${(-4 + e).toFixed(1)} -1.6 L${(42 + e).toFixed(1)} -1.6" stroke="${BRASS.hi}" stroke-width="0.8" stroke-linecap="round"/>
    ${tube(`M-40 8 Q-40 ${by} -50 ${by} Q-62 ${by} -62 ${by - 6} Q-62 ${by - 12} -50 ${by - 12} L-46 ${by - 12} Q-38 ${by - 12} -38 ${by} L${bx - 14} ${by}`, 1.2 * w)}
    <rect x="-34" y="${by + 1}" width="3" height="${-by - 1}" rx="1" fill="${BRASS.silver}" stroke="${BRASS.steel}" stroke-width="0.5"/>
    ${bass ? `<g fill="${BRASS.silver}" stroke="${BRASS.deep}" stroke-width="0.6"><circle cx="-54" cy="${by - 6}" r="4"/><circle cx="-45" cy="${by - 6}" r="4"/></g><g fill="${BRASS.steel}"><circle cx="-54" cy="${by - 6}" r="1.2"/><circle cx="-45" cy="${by - 6}" r="1.2"/></g>` : ''}
    <path d="M${bx - 15} ${by - 2.2 * w} C${bx - 7} ${by - 2.6 * w} ${bx - 4} ${by - bell * 0.45} ${bx} ${by - bell} L${bx} ${by + bell} C${bx - 4} ${by + bell * 0.45} ${bx - 7} ${by + 2.6 * w} ${bx - 15} ${by + 2.2 * w} Z" fill="${BRASS.mid}" stroke="${BRASS.dark}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M${bx - 13} ${by - 1.4} C${bx - 6} ${by - 2} ${bx - 3} ${by - bell * 0.4} ${bx - 1} ${by - bell * 0.8}" fill="none" stroke="${BRASS.hi}" stroke-width="0.9" stroke-linecap="round"/>
    <ellipse cx="${bx - 0.6}" cy="${by}" rx="2.2" ry="${bell - 0.4}" fill="${BRASS.deep}"/>
    <ellipse cx="${bx}" cy="${by}" rx="1.2" ry="${bell - 2.6}" fill="${BRASS.mouth}"/>
    ${shut ? `<path d="M${bx + 1} ${by - bell + 1} Q${bx + 8} ${by} ${bx + 1} ${by + bell - 1} Z" fill="#7a3b22" stroke="#3f1c0f" stroke-width="0.8"/><path d="M${bx + 5} ${by} L${bx + 13} ${by}" stroke="#b07a45" stroke-width="2.2" stroke-linecap="round"/>` : ''}
    <path d="M-50 -2.2 L-45 -1.4 L-44 -1.2 L-44 1.2 L-45 1.4 L-50 2.2 Z" fill="${BRASS.silver}" stroke="${BRASS.steel}" stroke-width="0.6"/>`
}

const I = '/pigchicken/instruments/'

// ---------- the Corrente-gancho: an iron shackle on the wrist, a chain and a big hook (lib/pigchicken/grapple.ts) ----------
// the iron's colours, the same as the chain on the Pig's cuffs
export const HOOK_IRON = { ring: '#6b6a75', edge: '#4c4b55', hi: '#9d9ca8', cuff: '#3d3b45', cuffHi: '#55535f', rivet: '#a3a1ad' }
// the hook alone, its eye at (0, 0) and pointing along +x: the eye, the shank, the bend and the barb that points back
export const HOOK_PATHS = {
  eye: 'M0 0 m-3.4 0 a3.4 3.4 0 1 0 6.8 0 a3.4 3.4 0 1 0 -6.8 0',
  shank: 'M3.4 0 L20 0',
  bend: 'M20 0 C 31 0, 33 15, 23 17 C 15 18.5, 11 13, 13 7.5',
  barb: 'M13 7.5 L9.6 1.8 L16.4 5 Z',
}
const hookTip = (x: number) => `<g transform="translate(${x} 0)">
    <path d="${HOOK_PATHS.eye}" fill="none" stroke="${HOOK_IRON.edge}" stroke-width="2.6"/>
    <path d="${HOOK_PATHS.shank} ${HOOK_PATHS.bend}" fill="none" stroke="${HOOK_IRON.edge}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${HOOK_PATHS.shank} ${HOOK_PATHS.bend}" fill="none" stroke="${HOOK_IRON.ring}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5 -1.1 L19 -1.1 C 27 -1.1, 30 7, 28 11" fill="none" stroke="${HOOK_IRON.hi}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>
    <path d="${HOOK_PATHS.barb}" fill="${HOOK_IRON.ring}" stroke="${HOOK_IRON.edge}" stroke-width="1" stroke-linejoin="round"/></g>`
// a chain along +x from x0, `n` links: rings seen flat and seen side on, one after the other
const chainSvg = (x0: number, n: number, link = 7) => Array.from({ length: n }, (_, i) => {
  const x = x0 + link * (i + 0.5)
  return i % 2 === 0
    ? `<ellipse cx="${x}" cy="0" rx="${link * 0.68}" ry="${link * 0.4}" fill="none" stroke="${HOOK_IRON.edge}" stroke-width="2.4"/><ellipse cx="${x}" cy="0" rx="${link * 0.68}" ry="${link * 0.4}" fill="none" stroke="${HOOK_IRON.ring}" stroke-width="1.3"/>`
    : `<path d="M${x - link * 0.62} 0 L${x + link * 0.62} 0" stroke="${HOOK_IRON.edge}" stroke-width="2.8" stroke-linecap="round"/><path d="M${x - link * 0.45} -0.5 L${x + link * 0.45} -0.5" stroke="${HOOK_IRON.hi}" stroke-width="0.8" stroke-linecap="round"/>`
}).join('')
// the shackle closed around her wrist, a bolt through its ears
const HOOK_CUFF = `<rect x="-5" y="-8.5" width="10" height="17" rx="3.2" fill="${HOOK_IRON.cuff}"/><rect x="-5" y="-8.5" width="3.4" height="17" rx="2" fill="${HOOK_IRON.cuffHi}"/>
    <circle cx="1.6" cy="-5" r="1.3" fill="${HOOK_IRON.rivet}"/><circle cx="1.6" cy="5" r="1.3" fill="${HOOK_IRON.rivet}"/>
    <rect x="4.6" y="-2.4" width="3" height="4.8" rx="1" fill="${HOOK_IRON.edge}"/>`
// while the chain spins or the hook is out, only the shackle (and the first link) stays in her hand: the rest is drawn
// on the canvas (components/pigchicken/draw/hook.ts)
export const HOOK_CUFF_SVG = HOOK_CUFF + chainSvg(7, 1)

// a tuba seen from the side, upright, its bell opening up (the Tuba Iberian at scale 1, the compact Tuba Elgar
// smaller): the mouthpiece at (-40, -6) × k, the lead pipe into the valves on the back branch (rotary discs or
// pistons with their finger buttons), the bottom bow, a coil of tube and the body widening up into the bell
// a painted band round the Didgeridoo, from x0 to x1 along it (the tube is a little wider at each end of it), a
// thin white line at each side
function didgeBand(x0: number, x1: number, fill: string) {
  const half = (x: number) => 3.45 + (x + 80) * 0.0272
  const h0 = half(x0).toFixed(2), h1 = half(x1).toFixed(2)
  return `<path d="M${x0} -${h0} L${x1} -${h1} L${x1} ${h1} L${x0} ${h0} Z" fill="${fill}"/><path d="M${x0} -${h0} L${x0} ${h0} M${x1} -${h1} L${x1} ${h1}" stroke="#f3ead8" stroke-width="0.9"/>`
}
function tubaBody(k: number, valves: 'rotor' | 'piston') {
  const n = (v: number) => +(v * k).toFixed(2)
  const tube = (d: string, w: number) => `<path d="${d}" fill="none" stroke="#c4780c" stroke-width="${n(w + 1.8)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f2a31b" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`
  const valve = valves === 'rotor'
    ? [-14, -5, 4, 13].map(y => `<circle cx="${n(6)}" cy="${n(y)}" r="${n(4)}" fill="#d9d4c7" stroke="#8a5207" stroke-width="0.6"/><circle cx="${n(6)}" cy="${n(y)}" r="${n(1.2)}" fill="#8d877a"/>`).join('')
    : [-2, 4, 10, 16].map(x => `<rect x="${n(x - 2.2)}" y="${n(-20)}" width="${n(4.4)}" height="${n(22)}" rx="${n(1.4)}" fill="#d9d4c7" stroke="#8a5207" stroke-width="0.6"/><rect x="${n(x - 1)}" y="${n(-26)}" width="${n(2)}" height="${n(6)}" fill="#8d877a"/><ellipse cx="${n(x)}" cy="${n(-27)}" rx="${n(2.8)}" ry="${n(1.4)}" fill="#f4efe0" stroke="#8d877a" stroke-width="0.5"/>`).join('')
  return `${tube(`M${n(-30)} ${n(-6)} L${n(-6)} ${n(-6)} Q${n(2)} ${n(-6)} ${n(4)} ${n(-14)}`, 2.4)}
    <path d="M${n(-43)} ${n(-8.4)} L${n(-37)} ${n(-7)} L${n(-30)} ${n(-6.8)} L${n(-30)} ${n(-5.2)} L${n(-37)} ${n(-5)} L${n(-43)} ${n(-3.6)} Z" fill="#d9d4c7" stroke="#8d877a" stroke-width="0.6"/>
    ${tube(`M${n(6)} ${n(-22)} L${n(6)} ${n(22)} Q${n(6)} ${n(36)} ${n(20)} ${n(36)} L${n(28)} ${n(36)} Q${n(40)} ${n(36)} ${n(40)} ${n(24)}`, 6)}
    ${tube(`M${n(14)} ${n(-18)} m${n(-9)} 0 a${n(9)} ${n(9)} 0 1 0 ${n(18)} 0 a${n(9)} ${n(9)} 0 1 0 ${n(-18)} 0`, 3)}
    <path d="M${n(30)} ${n(30)} L${n(30)} ${n(-14)} C${n(30)} ${n(-30)} ${n(20)} ${n(-38)} ${n(14)} ${n(-50)} L${n(56)} ${n(-50)} C${n(50)} ${n(-38)} ${n(42)} ${n(-30)} ${n(42)} ${n(-14)} L${n(42)} ${n(30)} Z" fill="#f2a31b" stroke="#c4780c" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M${n(33)} ${n(26)} L${n(33)} ${n(-14)} C${n(33)} ${n(-28)} ${n(25)} ${n(-36)} ${n(20)} ${n(-46)}" fill="none" stroke="#ffd98a" stroke-width="1.1" stroke-linecap="round"/>
    <ellipse cx="${n(35)}" cy="${n(-50)}" rx="${n(21)}" ry="${n(3.2)}" fill="#a85f08"/>
    <ellipse cx="${n(35)}" cy="${n(-50.4)}" rx="${n(18)}" ry="${n(1.8)}" fill="#6b3a05"/>
    ${valve}`
}

const ART: Partial<Record<ItemId, Art>> = {
  // Piks: one bill (the world draws the pile by its value, components/pigchicken/draw/piks.ts)
  piks: { box: [-21, -11, 42, 22], svg: pikBillSvg(0) },
  // Ovo de ouro: one golden egg (it goes into the cesto de ovos, lib/pigchicken/egg-art.ts)
  goldegg: { box: [-11, -13, 22, 26], svg: `<g transform="scale(1.2)">${goldEggSvg('item-gegg')}</g>` },
  // Corrente-gancho: the shackle at the grip, the chain hanging from it and the hook at its end
  hook: {
    box: [-7, -11, 82, 30],
    svg: HOOK_CUFF + chainSvg(7, 5) + hookTip(45.4),
  },
  // Taco: a wooden baseball bat, the knob and the taped handle at the grip, the barrel widening to a rounded end
  bat: {
    box: [-12, -9, 98, 18],
    svg: `<path d="M-6 -2.2 L30 -3 Q56 -7.5 80 -7.2 Q85 -7 85 0 Q85 7 80 7.2 Q56 7.5 30 3 L-6 2.2 Z" fill="#c8894a"/>
    <path d="M30 -3 Q56 -7.5 80 -7.2 Q84 -7 84.6 -3 Q60 -4.2 30 -1.2 Z" fill="#e2a868" opacity="0.8"/>
    <path d="M40 4.2 Q60 6 80 5.6" stroke="#9c6331" stroke-width="1" fill="none" opacity="0.7"/>
    <rect x="-6" y="-2.6" width="22" height="5.2" rx="1.4" fill="#2b2f38"/>
    <path d="M-2 -2.6 L1 2.6 M3 -2.6 L6 2.6 M8 -2.6 L11 2.6 M13 -2.6 L16 2.6" stroke="#4a5262" stroke-width="1"/>
    <ellipse cx="-8" cy="0" rx="3.4" ry="4.4" fill="#9c6331"/>`,
  },
  // Bastão Jedi: a metal hilt (pommel, black grip ridges, a switch and the emitter's shroud) and, from the emitter, a
  // long blade of light: a white core inside a blue glow, rounded at the tip
  lightstaff: {
    box: [-14, -10, 132, 20],
    svg: `<path d="M18 0 L108 0" stroke="#3d8bff" stroke-width="18" stroke-linecap="round" opacity="0.14"/>
    <path d="M18 0 L108 0" stroke="#4f97ff" stroke-width="11" stroke-linecap="round" opacity="0.4"/>
    <path d="M18 0 L108 0" stroke="#9cc8ff" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M18 0 L107 0" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
    <rect x="-10" y="-3.4" width="4" height="6.8" rx="1.2" fill="#8b929c"/>
    <rect x="-6.5" y="-3" width="15" height="6" fill="#c9ced6"/>
    <path d="M-4.5 -3 L-4.5 3 M-2 -3 L-2 3 M0.5 -3 L0.5 3 M3 -3 L3 3 M5.5 -3 L5.5 3" stroke="#22252b" stroke-width="1.4"/>
    <rect x="8.5" y="-3.4" width="3.2" height="6.8" fill="#5c626b"/>
    <rect x="9.2" y="-4.6" width="1.8" height="1.4" fill="#d43c3c"/>
    <path d="M11.7 -3.6 L17.5 -4.4 L17.5 4.4 L11.7 3.6 Z" fill="#aeb4bd"/>
    <path d="M12.5 -3.6 L17 -4.1" stroke="#eef1f5" stroke-width="0.8"/>`,
  },
  // Espada de esgrima: the pommel, the dark grip and the steel bell that guards the hand, and a thin blade that ends
  // in the red tape and the button of its point
  epee: {
    box: [-17, -9, 146, 18],
    svg: `<path d="M13 -2 L70 -1.4 L122 -0.9 L122 0.9 L70 1.4 L13 2 Z" fill="#c3cad4" stroke="#6f7783" stroke-width="0.6" stroke-linejoin="round"/>
    <path d="M14 -0.8 L118 -0.3" stroke="#ffffff" stroke-width="0.8" stroke-linecap="round"/>
    <path d="M111 0 L123 0" stroke="#d43c3c" stroke-width="2.2"/>
    <rect x="122.4" y="-1.7" width="3.8" height="3.4" rx="1.2" fill="#8b929c" stroke="#4c525b" stroke-width="0.5"/>
    <rect x="-9" y="-2.5" width="17" height="5" rx="2" fill="#2b2f38"/>
    <path d="M-6 -2.4 L-6 2.4 M-3 -2.4 L-3 2.4 M0 -2.4 L0 2.4 M3 -2.4 L3 2.4" stroke="#4a5262" stroke-width="1"/>
    <ellipse cx="-11.4" cy="0" rx="3.4" ry="3" fill="#aeb4bd" stroke="#6f7783" stroke-width="0.7"/>
    <path d="M7 -8 C12.5 -7 15 -3.6 15 0 C15 3.6 12.5 7 7 8 C8.6 4 8.6 -4 7 -8 Z" fill="#aeb4bd" stroke="#5c626b" stroke-width="0.9" stroke-linejoin="round"/>
    <path d="M9.2 -6 C12 -4.8 13.2 -2.6 13.3 -0.4" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/>`,
  },
  // Batuta: a cork bulb in the hand and a thin white stick
  baton: {
    box: [-11, -6, 72, 12],
    svg: `<path d="M5 -1.5 L58 -0.6 L58.6 0 L58 0.6 L5 1.5 Z" fill="#fffaf0" stroke="#8d8374" stroke-width="0.6" stroke-linejoin="round"/>
    <path d="M7 -0.6 L52 -0.2" stroke="#ffffff" stroke-width="0.6" stroke-linecap="round"/>
    <path d="M-9.5 0 C-9.5 -4.6 -4 -5 0 -3.4 C2.6 -2.4 5 -1.8 6.6 -1.6 L6.6 1.6 C5 1.8 2.6 2.4 0 3.4 C-4 5 -9.5 4.6 -9.5 0 Z" fill="#c8925a" stroke="#7a5230" stroke-width="0.8" stroke-linejoin="round"/>
    <path d="M-7 -2.2 C-5 -3.4 -2 -3 0.6 -2" fill="none" stroke="#e8bd88" stroke-width="0.9" stroke-linecap="round"/>`,
  },
  // Baquetas: the pair, crossed (in her hands: lib/pigchicken/sticks.ts)
  sticks: { box: [-12, -9, 76, 58], svg: sticksSvg(1) },
  // Passaguá: a hand-sized grip at (0,0), a light shaft and, stuck to its tip and going on the same way, the hoop
  // with its mesh (seen from the side of the net: the hoop is long along the shaft)
  passagua: {
    box: [-7, -16, 90, 32],
    svg: `<path d="M1 0 L45 0" stroke="#805b35" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M5 -1.5 L41 -1.5" stroke="#c99b61" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
    <path d="M-5 -3 L2 -3 L2 3 L-5 3 Z" fill="#70502f"/><path d="M-3 -2.5 L-3 2.5 M0 -2.5 L0 2.5" stroke="#d7bb8e" stroke-width="0.8"/>
    <ellipse cx="62" cy="0" rx="17" ry="12.5" fill="rgba(171,223,220,0.14)"/>
    <path d="M51 -9.5 L51 9.5 M56.5 -11.8 L56.5 11.8 M62 -12.5 L62 12.5 M67.5 -11.8 L67.5 11.8 M73 -9.5 L73 9.5 M47.1 -6 L76.9 -6 M45 0 L79 0 M47.1 6 L76.9 6" fill="none" stroke="#9bcac7" stroke-width="0.65" opacity="0.8"/>
    <ellipse cx="62" cy="0" rx="17" ry="12.5" fill="none" stroke="#d4eeeb" stroke-width="2.8"/>
    <rect x="42.5" y="-2.8" width="4.5" height="5.6" rx="1.2" fill="#b9c4c2"/>`,
  },
  // Martelo de Thor: a short war hammer. A leather-wrapped handle with a strap at the pommel and a heavy block of
  // grey steel across its end, bevelled at the corners, with an engraved band on each face
  mjolnir: {
    box: [-20, -19, 80, 38],
    svg: `<path d="M-8 0.6 C-13 -7 -19 -3 -17 1.5 C-15.5 5 -11 4.5 -8 -0.6" fill="none" stroke="#6b4226" stroke-width="1.9" stroke-linecap="round"/>
    <rect x="-3" y="-2.7" width="35" height="5.4" fill="#7a4a2b"/>
    <path d="M-3 -2.7 L32 -2.7 L32 -1 L-3 -1 Z" fill="#96603a" opacity="0.8"/>
    <path d="M0 -2.7 L3.4 2.7 M6 -2.7 L9.4 2.7 M12 -2.7 L15.4 2.7 M18 -2.7 L21.4 2.7 M24 -2.7 L27.4 2.7" stroke="#dfe4ea" stroke-width="1.1"/>
    <rect x="-9" y="-3.6" width="6.5" height="7.2" rx="1.5" fill="#aab2bc"/><path d="M-8 -2 L-3.5 -2" stroke="#e6eaef" stroke-width="1"/>
    <rect x="29.5" y="-4" width="3.5" height="8" rx="0.9" fill="#858d98"/>
    <path d="M32 -13 L36 -17 L54 -17 L58 -13 L58 13 L54 17 L36 17 L32 13 Z" fill="#b7bec8"/>
    <path d="M36 -17 L54 -17 L58 -13 L32 -13 Z" fill="#e3e8ee"/>
    <path d="M32 13 L58 13 L54 17 L36 17 Z" fill="#858d98"/>
    <path d="M32 -13 L36 -13 L36 13 L32 13 Z" fill="#9ea6b1"/>
    <path d="M36 -9.5 L58 -9.5 M36 9.5 L58 9.5" stroke="#737b86" stroke-width="0.8"/>
    <path d="M37.5 -11 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 M37.5 11.6 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4" fill="none" stroke="#6a727d" stroke-width="0.8"/>
    <path d="M40 -6 L55 -6" stroke="#d3d9e0" stroke-width="1.2" stroke-linecap="round" opacity="0.7"/>`,
  },
  // Cajado de Odin: a long golden staff, ringed along the shaft, a spike at the foot and at the top a pointed blade
  // between two horns that curl around it
  odinstaff: {
    box: [-11, -18, 138, 36],
    svg: `<path d="M-9 0 L-1 -2 L-1 2 Z" fill="#a86a12"/>
    <rect x="-2" y="-2.1" width="97" height="4.2" rx="1.6" fill="#d9982b"/>
    <path d="M0 -1 L93 -1" stroke="#ffd98a" stroke-width="1" stroke-linecap="round" opacity="0.85"/>
    <rect x="18" y="-3" width="3" height="6" rx="1" fill="#a86a12"/><rect x="52" y="-3" width="3" height="6" rx="1" fill="#a86a12"/><rect x="84" y="-3" width="3" height="6" rx="1" fill="#a86a12"/>
    <path d="M96 -3 C99 -15 113 -17 116 -8 C112 -12 104 -10 102 -3 Z" fill="#d9982b"/>
    <path d="M96 3 C99 15 113 17 116 8 C112 12 104 10 102 3 Z" fill="#c4841f"/>
    <path d="M97 -4.5 C91 -9 94 -14.5 99.5 -12" fill="none" stroke="#d9982b" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M97 4.5 C91 9 94 14.5 99.5 12" fill="none" stroke="#c4841f" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M96 -3.4 Q110 -6.5 126 0 Q110 6.5 96 3.4 Z" fill="#f0b540"/>
    <path d="M98 -1.6 Q110 -3.6 122 -0.4" fill="none" stroke="#fff0c2" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>
    <rect x="92" y="-3.8" width="5" height="7.6" rx="1.5" fill="#f0b540"/>`,
  },
  // Boomerang: a bent blade of light wood, darker at the edge, with two red bands near each tip. Held by one tip
  boomerang: {
    box: [-8, -37, 65, 45],
    svg: `<path d="M-2 0 L26 0 Q36 0 40 -9 L50 -30" fill="none" stroke="#8a5a2b" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-2 0 L26 0 Q36 0 40 -9 L50 -30" fill="none" stroke="#d9a05b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M0 -1.8 L26 -1.8 Q33.5 -1.8 37.4 -8.6" fill="none" stroke="#f3cf95" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
    <path d="M5 -4 L5 4 M9.5 -4 L9.5 4" stroke="#c0392b" stroke-width="2.2"/>
    <path d="M42.9 -24.3 L50.1 -20.9 M41.2 -20.7 L48.4 -17.3" stroke="#c0392b" stroke-width="2.2"/>`,
  },
  // Baralhos: three cards fanned out from the hand, their backs showing (red or blue, a diamond in the middle)
  cardsRed: {
    box: [-2, -23, 36, 46],
    svg: `<g transform="rotate(-22)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#d63a3a"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#8f1f1f" stroke-width="0.7" opacity="0.7"/></g>
    <g transform="rotate(22)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#d63a3a"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#8f1f1f" stroke-width="0.7" opacity="0.7"/></g>
    <g transform="rotate(0)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#d63a3a"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#8f1f1f" stroke-width="0.7" opacity="0.7"/></g>`,
  },
  cardsBlue: {
    box: [-2, -23, 36, 46],
    svg: `<g transform="rotate(-22)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#2f6fde"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#173f8f" stroke-width="0.7" opacity="0.7"/></g>
    <g transform="rotate(22)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#2f6fde"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#173f8f" stroke-width="0.7" opacity="0.7"/></g>
    <g transform="rotate(0)"><rect x="2" y="-9.5" width="29" height="19" rx="2.6" fill="#fbfbf6" stroke="#8d8d86" stroke-width="0.7"/><rect x="4.4" y="-7.1" width="24.2" height="14.2" rx="1.6" fill="#2f6fde"/><path d="M16.5 -5 L22 0 L16.5 5 L11 0 Z" fill="none" stroke="#fbfbf6" stroke-width="1.1"/><path d="M16.5 -2 L18.7 0 L16.5 2 L14.3 0 Z" fill="#fbfbf6"/><path d="M6.4 -5.1 L26.6 -5.1 M6.4 5.1 L26.6 5.1" stroke="#173f8f" stroke-width="0.7" opacity="0.7"/></g>`,
  },
  pistol: {
    box: [-6, -16, 64, 40],
    svg: `<g transform="scale(1.7)">
    <path d="M2 -1 L11 -1 L9 12 L1 12 Z" fill="#2b2f38"/>
    <path d="M11 0 Q16 1 15 6 L11 6" fill="none" stroke="#2b2f38" stroke-width="1.6"/>
    <rect x="-2" y="-8" width="32" height="8" fill="#566072"/>
    <rect x="-2" y="-8" width="32" height="2.5" fill="#7d8899"/>
    <rect x="28" y="-6.5" width="4" height="5" fill="#1c1f25"/>
  </g>`,
  },
  smg: {
    box: [-32, -14, 96, 38],
    svg: `<rect x="-26" y="-9" width="13" height="4" fill="#2b2f38"/>
    <rect x="-30" y="-12" width="5" height="12" rx="1" fill="#2b2f38"/>
    <path d="M-2 0 L8 0 L6 18 L-3 18 Z" fill="#2b2f38"/>
    <rect x="14" y="0" width="7" height="22" rx="1" fill="#3a3f4a"/>
    <rect x="-14" y="-12" width="58" height="13" rx="2" fill="#4a5262"/>
    <rect x="-14" y="-12" width="58" height="4" fill="#6b7587"/>
    <rect x="44" y="-9" width="18" height="5" fill="#2b2f38"/>`,
  },
  rifle: {
    box: [-46, -17, 154, 43],
    svg: `<path d="M-10 -11 L-44 -8 L-44 6 L-10 1 Z" fill="#6b4a2b"/>
    <path d="M0 0 L9 0 L6 18 L-3 18 Z" fill="#6b4a2b"/>
    <path d="M16 1 L26 1 L30 22 L20 24 Z" fill="#2b2f38"/>
    <rect x="-10" y="-11" width="60" height="12" rx="2" fill="#4b5320"/>
    <rect x="-4" y="-15" width="40" height="4" fill="#2b2f38"/>
    <rect x="50" y="-10" width="30" height="9" rx="2" fill="#3e451a"/>
    <rect x="80" y="-7.5" width="26" height="4" fill="#1c1f25"/>`,
  },
  pump: {
    box: [-48, -13, 154, 27],
    svg: `<path d="M-6 -9 L-46 -4 L-46 10 L-6 2 Z" fill="#7a4a24"/>
    <path d="M-6 -2 L4 -2 L0 12 L-9 12 Z" fill="#7a4a24"/>
    <rect x="-6" y="-11" width="34" height="12" rx="2" fill="#3a3f4a"/>
    <rect x="28" y="-11" width="76" height="6" fill="#2b2f38"/>
    <rect x="28" y="-4" width="60" height="5" fill="#23262d"/>
    <rect x="44" y="-6" width="26" height="9" rx="3" fill="#8b5a2b"/>`,
  },
  sniper: {
    box: [-54, -23, 198, 39],
    svg: `<path d="M-8 -8 L-50 -6 L-52 10 L-30 10 L-8 3 Z" fill="#5a6b3a"/>
    <path d="M-6 0 L4 0 L0 14 L-9 14 Z" fill="#46542c"/>
    <rect x="48" y="-6" width="88" height="4" fill="#1c1f25"/>
    <rect x="134" y="-7.5" width="8" height="7" fill="#2b2f38"/>
    <rect x="-8" y="-9" width="56" height="11" rx="2" fill="#5a6b3a"/>
    <rect x="10" y="-13" width="4" height="5" fill="#1c1f25"/><rect x="26" y="-13" width="4" height="5" fill="#1c1f25"/>
    <rect x="0" y="-20" width="38" height="8" rx="4" fill="#1c1f25"/>
    <rect x="36" y="-21" width="5" height="10" rx="2" fill="#7bdff2"/>`,
  },
  launcher: {
    box: [-52, -36, 156, 48],
    svg: `<path d="M-2 -9 L8 -9 L6 10 L-3 10 Z" fill="#2b2f38"/>
    <path d="M92 -22 L100 -17 L92 -12 Z" fill="#d6453d"/>
    <rect x="-40" y="-26" width="120" height="18" rx="3" fill="#56603a"/>
    <rect x="-30" y="-27" width="5" height="20" fill="#3a4027"/><rect x="60" y="-27" width="5" height="20" fill="#3a4027"/>
    <path d="M80 -28 L92 -30 L92 -4 L80 -6 Z" fill="#3a4027"/>
    <path d="M-40 -27 L-50 -31 L-50 -3 L-40 -7 Z" fill="#3a4027"/>
    <rect x="20" y="-34" width="6" height="8" fill="#2b2f38"/>`,
  },
  grenade: {
    box: [-4, -22, 26, 30],
    svg: `<circle cx="8" cy="-4" r="10" fill="#4b5320"/>
    <path d="M-1 -4 L17 -4 M8 -13 L8 5" stroke="#3a4019" stroke-width="1.5"/>
    <rect x="4" y="-18" width="8" height="5" fill="#8a8f98"/>
    <path d="M12 -16 Q20 -20 18 -10" fill="none" stroke="#c9c9c9" stroke-width="1.5"/>`,
  },
  bow: {
    box: [-22, -56, 58, 112],
    svg: `<path d="M-12 -52 L-12 52" stroke="#e8e2d0" stroke-width="1.2"/>
    <path d="M-20 0 L26 0" stroke="#c9a46a" stroke-width="2"/>
    <path d="M30 0 L22 -4 L22 4 Z" fill="#8a8f98"/>
    <path d="M-20 0 L-24 -4 M-20 0 L-24 4" stroke="#d6453d" stroke-width="2"/>
    <path d="M-12 -52 Q12 0 -12 52" fill="none" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/>
    <rect x="-3" y="-7" width="6" height="14" rx="2" fill="#3b2a1a"/>`,
  },
  // instruments: the drawings, held like their weapon family
  flute: picture({ src: `${I}flute.png`, iw: 58, ih: 363, len: 110, gx: 0.5, gy: 0.45, rot: -90 }),
  sax: picture({ src: `${I}sax.png`, iw: 136, ih: 262, len: 120, gx: 0.45, gy: 0.45, rot: 0 }),
  trumpet: picture({ src: `${I}trumpet.png`, iw: 110, ih: 349, len: 120, gx: 0.5, gy: 0.55, rot: 90 }),
  guitar: picture({ src: `${I}guitar.png`, iw: 136, ih: 375, len: 150, gx: 0.5, gy: 0.6, rot: 90 }),
  violin: picture({ src: `${I}violin.png`, iw: 123, ih: 320, len: 135, gx: 0.5, gy: 0.6, rot: 90 }),
  keys: picture({ src: `${I}keys.png`, iw: 119, ih: 375, len: 150, gx: 0.7, gy: 0.55, rot: 90 }),
  harp: picture({ src: `${I}harp.png`, iw: 162, ih: 229, len: 100, gx: 0.2, gy: 0.55, rot: 0 }),
  // special abilities (consumables)
  // Bear Gummy (Maryjane): one red gummy bear
  maryjane: {
    box: [-11, -17, 22, 32],
    svg: gummyBear(0, 0, -8),
  },
  // Cok: a little glass soda bottle with its contoured waist, the dark drink inside, the red label and cap
  cok: {
    box: [-20, -15, 78, 30],
    svg: `<path d="M-15 -8 Q-16 -11 -12 -11.5 L-3 -11 Q2 -8.6 6 -8.6 Q11 -8.6 15 -11 L21 -11 Q27 -10 31 -7 L41 -4.6 L47 -4.6 L47 4.6 L41 4.6 L31 7 Q27 10 21 11 L15 11 Q11 8.6 6 8.6 Q2 8.6 -3 11 L-12 11.5 Q-16 11 -15 8 Z" fill="#cfe3d8" opacity="0.55"/>
    <path d="M-13.5 -7.5 Q-14 -9.8 -11 -10 L-3 -9.6 Q2 -7.4 6 -7.4 Q11 -7.4 15 -9.6 L21 -9.6 Q26.5 -8.6 30 -6 L33 -5 L33 5 L30 6 Q26.5 8.6 21 9.6 L15 9.6 Q11 7.4 6 7.4 Q2 7.4 -3 9.6 L-11 10 Q-14 9.8 -13.5 7.5 Z" fill="#3b1a0c"/>
    <path d="M30 -6 L33 -5 L33 5 L30 6 Q31.5 0 30 -6 Z" fill="#6b3416"/>
    ${[[-7, -4, 1.1], [-2, 3, 0.8], [11, -2, 1], [18, 4, 0.7], [24, -3, 0.9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#a0602e" opacity="0.8"/>`).join('')}
    <rect x="-1" y="-9.4" width="19" height="18.8" rx="1.5" fill="#d7192a"/>
    <text x="8.5" y="3" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="8.5" fill="#fff">Cok</text>
    <path d="M-12 -8.6 L28 -8 M34 -3.6 L45 -3.6" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>
    <rect x="47" y="-5.6" width="5.2" height="11.2" rx="1" fill="#d7192a"/>
    <path d="M48 -5.6 L48 5.6 M49.8 -5.6 L49.8 5.6 M51.4 -5.6 L51.4 5.6" stroke="#9c0f1c" stroke-width="0.6"/>`,
  },
  // Chave: an old golden key, its bow a ring with a hole, the shaft and two teeth
  key: {
    box: [-14, -12, 52, 24],
    svg: `<circle cx="-3" cy="0" r="9" fill="#e7b43a" stroke="#8a5a12" stroke-width="1.6"/>
    <circle cx="-3" cy="0" r="3.6" fill="#2a1d08"/>
    <rect x="5" y="-2.2" width="30" height="4.4" rx="1.2" fill="#e7b43a" stroke="#8a5a12" stroke-width="1.2"/>
    <path d="M25 2 L25 8 L29 8 L29 2 M31 2 L31 6 L34 6 L34 2" fill="#e7b43a" stroke="#8a5a12" stroke-width="1.2"/>
    <path d="M-8 -5 Q-4 -8 0 -6.5 M8 -1 L32 -1" stroke="#fff3c4" stroke-width="1" fill="none" opacity="0.8"/>`,
  },
  // Chave dourada (Grade de blocos): a bright key with a red stone in its bow and three teeth
  goldkey: {
    box: [-16, -13, 56, 26],
    svg: `<circle cx="-4" cy="0" r="10.5" fill="#ffd34a" stroke="#9a6a10" stroke-width="1.6"/>
    <circle cx="-4" cy="0" r="4.2" fill="#e0453a" stroke="#7a1a14" stroke-width="1"/>
    <rect x="6" y="-2.6" width="31" height="5.2" rx="1.4" fill="#ffd34a" stroke="#9a6a10" stroke-width="1.2"/>
    <path d="M22 2.4 L22 8.5 L26 8.5 L26 2.4 M28 2.4 L28 6.5 L31 6.5 L31 2.4 M33 2.4 L33 9 L36.5 9 L36.5 2.4" fill="#ffd34a" stroke="#9a6a10" stroke-width="1.2"/>
    <path d="M-10 -6 Q-5 -10 1 -7.5 M9 -1.2 L34 -1.2" stroke="#fff8d6" stroke-width="1.1" fill="none" opacity="0.9"/>`,
  },
  // Chave de ouro (the prize of a Mesa de chickenchess): a heavy gold key whose bow is a crown, three teeth
  chesskey: {
    box: [-18, -16, 60, 30],
    svg: `<path d="M-15 -2 L-15 -12 L-10 -6 L-5 -14 L0 -6 L5 -12 L5 -2 Z" fill="#ffcf3a" stroke="#8a5a0c" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="-5" cy="4" r="9" fill="#ffcf3a" stroke="#8a5a0c" stroke-width="1.6"/>
    <circle cx="-5" cy="4" r="3.4" fill="#5a3a06"/>
    <circle cx="-10" cy="-12.5" r="1.4" fill="#fff2b0"/><circle cx="-5" cy="-14.5" r="1.4" fill="#fff2b0"/><circle cx="0" cy="-12.5" r="1.4" fill="#fff2b0"/>
    <rect x="4" y="1.6" width="34" height="4.8" rx="1.4" fill="#ffcf3a" stroke="#8a5a0c" stroke-width="1.2"/>
    <path d="M24 6 L24 12 L28 12 L28 6 M30 6 L30 10 L33 10 L33 6 M35 6 L35 13 L38.5 13 L38.5 6" fill="#ffcf3a" stroke="#8a5a0c" stroke-width="1.2"/>
    <path d="M-11 -1 Q-6 -4 -1 -2 M7 2.8 L36 2.8" stroke="#fff8d6" stroke-width="1.1" fill="none" opacity="0.9"/>`,
  },
  // Bomba (Grade de blocos): a disarmed one, a bundle of dynamite with its timer off and a cut wire
  minebomb: { box: MINE_BOMB_BOX, svg: mineBombSvg() },
  // Flauta tripla: three cedar pipes bound side by side (the drone on top, the melody's six holes in the middle, the
  // harmony pipe's three below), the mouth end at the left, the block (the "bird") on top and leather wraps
  tripleflute: {
    box: [-51, -16, 113, 27],
    svg: `${[[-9, '#8a4f27'], [-3, '#9b5a2e'], [3, '#8a4f27']].map(([y, c]) => `<rect x="-46" y="${y}" width="106" height="6" rx="3" fill="${c}"/><path d="M-44 ${Number(y) + 1.6} L58 ${Number(y) + 1.6}" stroke="#c98a52" stroke-width="1" opacity="0.6"/>`).join('')}
    <path d="M-50 -8 L-46 -9 L-46 9 L-50 7 Z" fill="#5e3318"/>
    <path d="M-30 -9 L-28 -15 L-15 -15 L-13 -9 Z" fill="#4a2a14"/>
    <path d="M-28 -15 L-26 -13 L-17 -13 L-15 -15" fill="none" stroke="#b07a46" stroke-width="0.8"/>
    ${[-36, 4, 54].map(x => `<rect x="${x}" y="-10" width="3.4" height="20" rx="1" fill="#3b2414"/>`).join('')}
    ${[12, 18, 24, 32, 38, 44].map(x => `<circle cx="${x}" cy="0" r="1.5" fill="#2a160a"/>`).join('')}
    ${[12, 18, 24].map(x => `<circle cx="${x}" cy="6" r="1.3" fill="#2a160a"/>`).join('')}`,
  },
  // Marimbula: the wooden box from the front, its round sound hole, the bridge and the wooden tongues under it, the
  // longest in the middle and shorter towards the sides, like a kalimba's
  marimbula: {
    box: [-1, -15, 50, 28],
    svg: `<rect x="0" y="-14" width="48" height="26" rx="3" fill="#8a5a30" stroke="#4e2f16" stroke-width="1.4"/>
    <path d="M3 -11 L45 -11" stroke="#b07a46" stroke-width="1" opacity="0.6"/>
    <circle cx="24" cy="7" r="3.6" fill="#2a160a"/>
    ${[[9, 6], [14, 8], [19, 10], [24, 11], [29, 10], [34, 8], [39, 6]].map(([x, len]) => `<rect x="${x - 1.6}" y="-9" width="3.2" height="${len}" rx="1.2" fill="#d9a866" stroke="#6b4220" stroke-width="0.5"/>`).join('')}
    <rect x="6" y="-10" width="36" height="2.6" rx="1" fill="#3b2414"/>`,
  },
  // Trompa: a French horn from the side, the mouthpiece at the mouth, the lead pipe going into the round coil (two turns
  // of tube), the three rotary valves with their levers on top and the bell flaring wide at the front
  horn: {
    box: [-54, -23, 117, 45],
    svg: `<path d="M-38 -6 L-26 -6 Q-21 -6 -19 -11" fill="none" stroke="#c4780c" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M-38 -6 L-26 -6 Q-21 -6 -19 -11" fill="none" stroke="#f2a31b" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-53 -8.2 L-47 -7 L-38 -6.8 L-38 -5.2 L-47 -5 L-53 -3.8 Z" fill="#d9d4c7" stroke="#8d877a" stroke-width="0.6"/>
    <circle cx="-4" cy="1" r="18" fill="none" stroke="#c4780c" stroke-width="6"/>
    <circle cx="-4" cy="1" r="18" fill="none" stroke="#f2a31b" stroke-width="4"/>
    <circle cx="-4" cy="1" r="11.5" fill="none" stroke="#c4780c" stroke-width="4.6"/>
    <circle cx="-4" cy="1" r="11.5" fill="none" stroke="#f2a31b" stroke-width="2.8"/>
    <path d="M-17 -10 A18 18 0 0 1 4 -15" fill="none" stroke="#ffd98a" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M10 10 L32 9 C44 8.5 52 4 57 -12 L61 -12 L61 16 L57 16 C52 10 44 14 32 13.5 L10 13.5 Z" fill="#f2a31b" stroke="#c4780c" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M14 10.6 L32 10 C42 9.6 50 6 55 -6" fill="none" stroke="#ffd98a" stroke-width="1" stroke-linecap="round"/>
    <ellipse cx="59.5" cy="2" rx="2.6" ry="14" fill="#a85f08"/>
    <ellipse cx="60.2" cy="2" rx="1.4" ry="11.5" fill="#6b3a05"/>
    <g fill="#e08e12" stroke="#8a5207" stroke-width="0.8">
    <circle cx="-15" cy="-7" r="3.4"/><circle cx="-8.5" cy="-11" r="3.4"/><circle cx="-1.5" cy="-12.6" r="3.4"/></g>
    <g fill="#ffd98a"><circle cx="-15.8" cy="-7.8" r="1"/><circle cx="-9.3" cy="-11.8" r="1"/><circle cx="-2.3" cy="-13.4" r="1"/></g>
    <path d="M-15 -7 L-21 -14 M-8.5 -11 L-12 -19 M-1.5 -12.6 L-3 -21" stroke="#8a5207" stroke-width="1.6" stroke-linecap="round"/>
    <g fill="#d9d4c7" stroke="#8a5207" stroke-width="0.5"><circle cx="-21" cy="-14" r="1.6"/><circle cx="-12" cy="-19" r="1.6"/><circle cx="-3" cy="-21" r="1.6"/></g>`,
  },
  // Fagote: a bassoon lying forward, its long maple body (the boot at the back, the long joint to the bell) with the
  // silver crook (the bocal) curling from the reed at her mouth into the wing joint, the ferrules, a row of keys and
  // the ivory ring at the top of the bell
  bassoon: {
    box: [-54, -18, 120, 30],
    svg: `<path d="M-53 -12.6 L-47 -11.8 L-47 -10.2 L-53 -9.4 Z" fill="#d9b77a" stroke="#8a6a32" stroke-width="0.5"/>
    <path d="M-47 -11 C-38 -11 -36 -16 -30 -16 C-25 -16 -24 -10 -22 -6" fill="none" stroke="#8d877a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-47 -11 C-38 -11 -36 -16 -30 -16 C-25 -16 -24 -10 -22 -6" fill="none" stroke="#e6e2d8" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M-30 -6 L60 -9 L60 3 L-30 6 Q-38 6 -38 0 Q-38 -6 -30 -6 Z" fill="#8b3a1a" stroke="#4a1c08" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M-30 -4 L58 -7" stroke="#c0683a" stroke-width="1.2" opacity="0.7"/>
    <path d="M-36 2 L-6 1" stroke="#4a1c08" stroke-width="0.8" opacity="0.8"/>
    ${[-14, 18].map(x => `<rect x="${x}" y="${(-6.4 - (x + 30) / 30).toFixed(2)}" width="3" height="12.8" rx="0.8" fill="#2b2b2b"/>`).join('')}
    <rect x="57" y="-10.5" width="6" height="15" rx="1.5" fill="#efe6cf" stroke="#9c8f6c" stroke-width="0.7"/>
    <g fill="#e6e2d8" stroke="#8d877a" stroke-width="0.5">${[-26, -20, -8, -2, 4, 26, 34, 42].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 2.4 : -1.6}" r="1.3"/>`).join('')}</g>
    <path d="M-26 -1.6 L-2 -1.6 M26 -1.6 L42 -1.6" stroke="#bdb8ac" stroke-width="0.7"/>`,
  },
  // Oboé: a slender black oboe, the double reed (cane, bound with thread) at her mouth, the silver ferrules of its three
  // joints, the keywork along it and the small flared bell
  oboe: {
    box: [-52, -10, 112, 20],
    svg: `<path d="M-51 -1.6 L-45 -1 L-45 1 L-51 1.6 Z" fill="#d9b77a" stroke="#8a6a32" stroke-width="0.5"/>
    <rect x="-45" y="-1.6" width="5" height="3.2" rx="0.6" fill="#b5473a"/>
    <path d="M-40 -2.4 L46 -3.6 L46 3.6 L-40 2.4 Z" fill="#1d1a1a" stroke="#000" stroke-width="0.6"/>
    <path d="M46 -3.6 C52 -4 55 -7 58 -8.5 L58 8.5 C55 7 52 4 46 3.6 Z" fill="#1d1a1a" stroke="#000" stroke-width="0.6"/>
    <ellipse cx="58" cy="0" rx="1.2" ry="8.4" fill="#3a3434"/>
    <path d="M-38 -1.4 L44 -2.4" stroke="#4a4444" stroke-width="0.8"/>
    ${[-40, -8, 26, 45].map(x => `<rect x="${x - 1.2}" y="${-3.6 - x * 0.007}" width="2.4" height="${7.2 + x * 0.014}" rx="0.6" fill="#d8d8d8" stroke="#8a8a8a" stroke-width="0.4"/>`).join('')}
    <g fill="#d8d8d8" stroke="#8a8a8a" stroke-width="0.4">${[-30, -24, -18, -2, 4, 10, 32, 38].map((x, i) => `<circle cx="${x}" cy="${i % 3 === 2 ? 1.2 : -0.4}" r="1.1"/>`).join('')}</g>
    <path d="M-31 1.8 L-17 1.6 M-3 1.6 L11 1.4 M31 1.3 L39 1.2" stroke="#d8d8d8" stroke-width="0.7"/>`,
  },
  // Clarinete: a black clarinet, the mouthpiece with its reed and silver ligature at her mouth, the barrel, the two
  // joints with their silver rings, the ring keys and the wide bell at the front
  // Harmônica: a ten-hole diatonic harmonica seen from the front, its holes at her beak: the two chrome cover plates
  // (a pressed rim along each, the rounded ends folded over the comb) and the black comb between them with its ten
  // square holes
  harmonica: {
    box: [-17, -8, 34, 16],
    svg: `<rect x="-16" y="-7.4" width="32" height="14.8" rx="2.6" fill="#c9ccd1" stroke="#6b7079" stroke-width="0.9"/>
    <rect x="-16" y="-2.2" width="32" height="4.4" fill="#1f1d1d"/>
    <path d="M-13.6 -5.2 L13.6 -5.2 M-13.6 5.2 L13.6 5.2" stroke="#f4f6f8" stroke-width="1" stroke-linecap="round"/>
    <path d="M-15 -3 L15 -3 M-15 3 L15 3" stroke="#8a9099" stroke-width="0.6"/>
    <g fill="#5a3c22">${Array.from({ length: 10 }, (_, i) => `<rect x="${(-14.2 + i * 2.95).toFixed(2)}" y="-1.3" width="1.9" height="2.6" rx="0.3"/>`).join('')}</g>
    <path d="M-16 -2.2 L-16 2.2 M16 -2.2 L16 2.2" stroke="#6b7079" stroke-width="0.9"/>`,
  },
  // Synth de mão: a pocket synth seen from above, held by its two ends: a dark slab with three orange knobs, a small
  // green screen drawing a sawtooth and a red light on its panel, and twelve white keys with their black ones below
  handsynth: {
    box: [-24, -11, 48, 22],
    svg: `<rect x="-23" y="-10" width="46" height="20" rx="3" fill="#2a2d3e" stroke="#12131c" stroke-width="1"/>
    <rect x="-21" y="-8.2" width="42" height="7.6" rx="1.6" fill="#3a3f58"/>
    ${[-17, -11.2, -5.4].map((x, i) => `<circle cx="${x}" cy="-4.4" r="2.1" fill="#f2a541" stroke="#12131c" stroke-width="0.5"/><path d="M${x} -4.4 l${[-1.2, 0, 1.3][i]} ${[-1.3, -1.8, -1.2][i]}" stroke="#12131c" stroke-width="0.7" stroke-linecap="round"/>`).join('')}
    <rect x="0.4" y="-7.3" width="13.6" height="5.8" rx="1" fill="#0d2b2a" stroke="#12131c" stroke-width="0.5"/>
    <path d="M1.8 -3 L4.8 -6 L4.8 -3 L7.8 -6 L7.8 -3 L10.8 -6 L10.8 -3 L12.8 -5" fill="none" stroke="#5ff2c8" stroke-width="0.7" stroke-linejoin="round"/>
    <circle cx="17.6" cy="-4.4" r="1.2" fill="#ff5d73" stroke="#12131c" stroke-width="0.4"/>
    <g fill="#f4f1e8" stroke="#12131c" stroke-width="0.4">${Array.from({ length: 12 }, (_, i) => `<rect x="${(-21 + i * 3.5).toFixed(1)}" y="1" width="3.5" height="7.6" rx="0.5"/>`).join('')}</g>
    <g fill="#12131c">${[0, 1, 3, 4, 5, 7, 8, 10].map(i => `<rect x="${(-21 + (i + 1) * 3.5 - 1).toFixed(1)}" y="1" width="2" height="4.6" rx="0.3"/>`).join('')}</g>`,
  },
  clarinet: {
    box: [-52, -10, 114, 20],
    svg: `<path d="M-51 -2 L-42 -3 L-42 3 L-51 1.2 Z" fill="#141212" stroke="#000" stroke-width="0.5"/>
    <path d="M-50 1.6 L-40 3.4" stroke="#d9b77a" stroke-width="1.3"/>
    <rect x="-44" y="-3.6" width="3" height="7.4" rx="0.7" fill="#d8d8d8" stroke="#8a8a8a" stroke-width="0.4"/>
    <rect x="-41" y="-3.8" width="9" height="7.6" rx="1.6" fill="#1d1a1a" stroke="#000" stroke-width="0.6"/>
    <rect x="-32" y="-3.2" width="76" height="6.4" fill="#1d1a1a" stroke="#000" stroke-width="0.6"/>
    <path d="M44 -3.2 C51 -3.6 55 -6.5 60 -9.5 L60 9.5 C55 6.5 51 3.6 44 3.2 Z" fill="#1d1a1a" stroke="#000" stroke-width="0.6"/>
    <ellipse cx="60" cy="0" rx="1.3" ry="9.4" fill="#3a3434"/>
    <path d="M-31 -1.8 L43 -1.8" stroke="#4a4444" stroke-width="0.8"/>
    ${[-33, -1, 5, 43].map(x => `<rect x="${x - 1.2}" y="-3.8" width="2.4" height="7.6" rx="0.6" fill="#d8d8d8" stroke="#8a8a8a" stroke-width="0.4"/>`).join('')}
    <g fill="none" stroke="#d8d8d8" stroke-width="0.8">${[-24, -17, -10, 13, 20, 27].map(x => `<circle cx="${x}" cy="0" r="1.6"/>`).join('')}</g>
    <g fill="#2a2525">${[-24, -17, -10, 13, 20, 27].map(x => `<circle cx="${x}" cy="0" r="0.9"/>`).join('')}</g>
    <path d="M-24 2.4 L-10 2.4 M13 2.4 L36 2.4" stroke="#d8d8d8" stroke-width="0.7"/>
    <g fill="#d8d8d8" stroke="#8a8a8a" stroke-width="0.4"><circle cx="34" cy="0.6" r="1.3"/><circle cx="38" cy="-0.6" r="1.3"/></g>`,
  },
  // Tuba Iberian: a big C contrabass tuba from the side, upright, the bell opening up over her head. The mouthpiece at
  // the mouth, the lead pipe into the four rotary valves (silver discs) on the back branch, the wide bottom bow and the
  // body widening up into the big bell, a coil of tube between them
  iberian: {
    box: [-44, -54, 102, 96],
    svg: `${tubaBody(1, 'rotor')}`,
  },
  // Tuba Elgar: a compact E♭ bass tuba, the same shape smaller, upright with the bell up, its four piston valves
  // standing in a row with their finger buttons on top
  elgar: {
    box: [-36, -44, 82, 78],
    svg: `${tubaBody(0.78, 'piston')}`,
  },
  // Cimbasso: a contrabass trombone with valves from the side, lying along the aim: the mouthpiece at the mouth, the
  // long straight tubes of a trombone, the compact block of four rotary valves under them and the bell pointing
  // straight forward
  cimbasso: {
    box: [-50, -22, 140, 40],
    svg: `<path d="M-38 -6 L-24 -6" stroke="#c4780c" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M-38 -6 L-24 -6" stroke="#f2a31b" stroke-width="2" stroke-linecap="round"/>
    <path d="M-49 -8 L-44 -7 L-38 -6.8 L-38 -5.2 L-44 -5 L-49 -4 Z" fill="#d9d4c7" stroke="#8d877a" stroke-width="0.6"/>
    <path d="M-24 -6 L56 -6 Q64 -6 64 2 Q64 9 56 9 L-6 9" fill="none" stroke="#c4780c" stroke-width="5.4" stroke-linecap="round"/>
    <path d="M-24 -6 L56 -6 Q64 -6 64 2 Q64 9 56 9 L-6 9" fill="none" stroke="#f2a31b" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M-20 -7.2 L55 -7.2" stroke="#ffd98a" stroke-width="0.9" stroke-linecap="round"/>
    <path d="M-6 9 Q-14 9 -14 2 L-14 -1" fill="none" stroke="#c4780c" stroke-width="5" stroke-linecap="round"/>
    <path d="M-6 9 Q-14 9 -14 2 L-14 -1" fill="none" stroke="#f2a31b" stroke-width="3.2" stroke-linecap="round"/>
    <rect x="2" y="4" width="34" height="10" rx="2.5" fill="#e08e12" stroke="#8a5207" stroke-width="0.9"/>
    <g fill="#d9d4c7" stroke="#8a5207" stroke-width="0.6">${[8, 15, 22, 29].map(x => `<circle cx="${x}" cy="9" r="3.6"/>`).join('')}</g>
    <g fill="#8d877a">${[8, 15, 22, 29].map(x => `<circle cx="${x}" cy="9" r="1.1"/>`).join('')}</g>
    <path d="M64 -6 L70 -6 C78 -6 82 -10 87 -19 L90 -19 L90 13 L87 13 C82 4 78 1 70 1 L64 1 Z" fill="#f2a31b" stroke="#c4780c" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M68 -4.6 C77 -4.8 81 -9 85 -15" fill="none" stroke="#ffd98a" stroke-width="1" stroke-linecap="round"/>
    <ellipse cx="88.6" cy="-3" rx="2.4" ry="15.6" fill="#a85f08"/>
    <ellipse cx="89.2" cy="-3" rx="1.3" ry="12.8" fill="#6b3a05"/>`,
  },
  // Trombone de vara: the slide closed (held, it goes out with the slide: tromboneSvg)
  trombone: {
    box: [-64, -30, 118, 42],
    svg: tromboneSvg(0),
  },
  // Trombone baixo: the bigger bore and bell, the two valves behind
  basstrombone: {
    box: [-64, -34, 122, 46],
    svg: tromboneSvg(0, false, true),
  },
  // Didgeridoo: the long eucalyptus tube from the side along the aim, a little wider towards the bell: the dark
  // beeswax ring of the mouthpiece at her mouth, the bare wood with a lighter grain, and three painted bands (red
  // ochre, black with white dots, yellow ochre, each between thin white lines: generic bands, no clan's design)
  didgeridoo: {
    box: [-88, -12, 178, 24],
    svg: `<path d="M-84 -3.2 L-80 -3.4 C-40 -3.9 20 -5.5 60 -7.2 Q76 -8 85 -9.6 L85 9.6 Q76 8 60 7.2 C20 5.5 -40 3.9 -80 3.4 L-84 3.2 Z" fill="#8a5a2b" stroke="#4a2c10" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M-76 -2 C-40 -2.5 20 -3.9 80 -6.8" fill="none" stroke="#b98347" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M-70 1.6 C-30 2 30 3.4 78 5.6" fill="none" stroke="#6e4520" stroke-width="0.8" stroke-linecap="round"/>
    ${didgeBand(-58, -46, '#a3381c')}${didgeBand(-8, 12, '#1c1612')}${didgeBand(40, 54, '#d99a2b')}
    <g fill="#f3ead8">${[-5, -1, 3, 7, 11].map((x, i) => `<circle cx="${x - 2}" cy="${i % 2 ? 2.2 : -2.2}" r="0.9"/>`).join('')}</g>
    <path d="M-87 -3.9 L-81 -4.1 L-81 4.1 L-87 3.9 Q-88.4 0 -87 -3.9 Z" fill="#2b2118" stroke="#15100b" stroke-width="0.6"/>
    <ellipse cx="85" cy="0" rx="2.2" ry="9.6" fill="#5a3a1a"/>
    <ellipse cx="85.6" cy="0" rx="1.2" ry="7.6" fill="#1d130a"/>`,
  },
  // Vuvuzela: the stadium horn from the side along the aim, one long straight plastic cone from the narrow mouthpiece
  // at the mouth to the wide bell, bright yellow with a green ring
  vuvuzela: {
    box: [-72, -16, 148, 32],
    svg: `<path d="M-71 -2.6 L-62 -2.6 L60 -11 Q68 -12 72 -14 L72 14 Q68 12 60 11 L-62 2.6 L-71 2.6 Z" fill="#ffd21f" stroke="#a88600" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M-60 -1.6 L58 -9.6" stroke="#fff1a6" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M38 -9.6 L46 -10.2 L46 10.2 L38 9.6 Z" fill="#1f9e4a" opacity="0.9"/>
    <path d="M-71 -2.6 L-66 -2.6 L-66 2.6 L-71 2.6 Z" fill="#e0b400"/>
    <ellipse cx="72" cy="0" rx="2.4" ry="14" fill="#c9a000"/>
    <ellipse cx="72.6" cy="0" rx="1.3" ry="11.6" fill="#5a4600"/>`,
  },
  // Harpejji: the tapping board seen from above, pointing forward. A long body of light wood with rounded ends, the
  // dark fretboard over most of it with its frets across and its strings along, the light markers under the strings
  // that draw the piano's white keys in slanting rows, the nut and the row of tuners at her end and the bridge with
  // its pickups at the far one
  harpejji: {
    box: [-34, -17, 114, 34],
    svg: `<rect x="-33" y="-16" width="112" height="32" rx="6" fill="#d7a15c" stroke="#6b4318" stroke-width="1.3"/>
    <path d="M-27 -13 L73 -13 M-27 13 L73 13" stroke="#f0cf96" stroke-width="0.8" opacity="0.7"/>
    <rect x="-20" y="-12" width="86" height="24" rx="1.2" fill="#2b1d14"/>
    <g fill="#efe6d2" opacity="0.9">${Array.from({ length: 8 }, (_, st) => Array.from({ length: 10 }, (_, fr) => ([0, 2, 4, 5, 7, 9, 11].includes((2 * st + fr) % 12) ? `<rect x="${(-18.6 + fr * 8.6).toFixed(1)}" y="${(-11.2 + st * 3).toFixed(1)}" width="5.8" height="1.4" rx="0.5"/>` : '')).join('')).join('')}</g>
    <g stroke="#8a7a66" stroke-width="0.5">${Array.from({ length: 9 }, (_, fr) => `<path d="M${(-11.4 + fr * 8.6).toFixed(1)} -12 L${(-11.4 + fr * 8.6).toFixed(1)} 12"/>`).join('')}</g>
    <rect x="-21.5" y="-12.6" width="1.8" height="25.2" rx="0.6" fill="#f4efe0"/>
    <rect x="66.5" y="-13" width="4.6" height="26" rx="1" fill="#3a3d44" stroke="#15171b" stroke-width="0.6"/>
    <g stroke="#e9edf2" stroke-width="0.4">${Array.from({ length: 8 }, (_, st) => `<path d="M-28 ${(-10.5 + st * 3).toFixed(1)} L69 ${(-10.5 + st * 3).toFixed(1)}"/>`).join('')}</g>
    <g fill="#c9ccd1" stroke="#6b7079" stroke-width="0.4">${Array.from({ length: 8 }, (_, st) => `<circle cx="-28.4" cy="${(-10.5 + st * 3).toFixed(1)}" r="1.1"/>`).join('')}</g>`,
  },
  // Baixo elétrico: a solid bass seen from the front, pointing forward. The sunburst body with its two horns, the dark
  // pickguard, two pickups, the bridge and the knobs; the long neck with its frets and dots, the four thick strings and
  // the head with the four tuners in a row
  ebass: {
    box: [-42, -23, 142, 46],
    svg: `<path d="M-38 -4 C-41 -17 -31 -22 -21 -19 C-12 -16.500 -7 -17 0 -20 C7 -23 15 -21 14 -16.500 C13 -12.500 4 -12 5 -5 L5 5 C4 11 10 11.500 10.500 15 C11 19 4 19.500 -2 17.500 C-9 15.500 -13 16.500 -21 19.500 C-32 22.500 -41 16 -38 4 Z" fill="#b5441e" stroke="#2a0f07" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-33 -4 C-35 -13 -28 -17 -20 -14.500 C-12 -12 -7 -12.500 -2 -14.500 L0 14 C-8 11.500 -13 12.500 -20 15 C-28 17.500 -35 13 -33 4 Z" fill="#e8963a" opacity="0.75"/>
    <path d="M-12 4.500 L4 4.500 L6 13 C2 16.500 -4 12.500 -13 13.500 Q-17 9 -12 4.500 Z" fill="#1c1a1a" stroke="#4a4644" stroke-width="0.5"/>
    <g fill="#15171b" stroke="#5b6068" stroke-width="0.5"><rect x="-22" y="-6.500" width="4.200" height="13" rx="1.200"/><rect x="-9" y="-6.500" width="4.200" height="13" rx="1.200"/></g>
    <rect x="-34" y="-6" width="4.600" height="12" rx="0.8" fill="#c9ced6" stroke="#6b7079" stroke-width="0.6"/>
    <g fill="#d8dce2" stroke="#6b7079" stroke-width="0.5"><circle cx="-13" cy="10.500" r="1.700"/><circle cx="-7.500" cy="10" r="1.700"/></g>
    <rect x="0" y="-4.300" width="80" height="8.600" rx="1" fill="#4a2c17" stroke="#2a160a" stroke-width="0.7"/>
    ${[9, 15, 21.4, 28, 35, 42.4, 50.2, 58.4, 67].map(x => `<rect x="${x}" y="-4.300" width="0.8" height="8.600" fill="#cfd3d8"/>`).join('')}
    <g fill="#f0e8d2"><circle cx="18.500" cy="0" r="1.100"/><circle cx="32" cy="0" r="1.100"/><circle cx="46.700" cy="0" r="1.100"/><circle cx="63" cy="0" r="1.100"/></g>
    <path d="M79 -4.300 C83 -5 84 -9 90 -8.500 L97 -6 Q100 -1 96 3.500 L86 5 L79 4.300 Z" fill="#d9a55c" stroke="#5e3a16" stroke-width="1" stroke-linejoin="round"/>
    <rect x="78.400" y="-4.500" width="1.600" height="9" fill="#f4efe0"/>
    <g fill="#c9ced6" stroke="#6b7079" stroke-width="0.5">${[[84, -8.6], [88, -10.6], [92, -10], [96, -8.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900"/>`).join('')}</g>
    <g stroke="#eef1f5">${[[-3, 1], [-1, 0.85], [1, 0.7], [3, 0.55]].map(([y, w]) => `<path d="M-32 ${y} L88 ${y}" stroke-width="${w}"/>`).join('')}</g>`,
  },
  // Balalaika: the Russian triangle seen from the front, pointing forward. The flat spruce top with its dark rim and
  // the ribs of the back peeking out, the small round sound hole with its rosette, the bridge with the three strings
  // (two tuned alike, the third the melody's) running up the long fretted neck to the bent head with its three pegs
  balalaika: {
    box: [-38, -27, 120, 54],
    svg: `<path d="M-36 -25 Q-38 0 -36 25 L10 3 Q12 0 10 -3 Z" fill="#7a3f17" stroke="#3b1d08" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M-33.5 -21 Q-35.4 0 -33.5 21 L7 2.2 Q8.6 0 7 -2.2 Z" fill="#e8c27a" stroke="#b88a42" stroke-width="0.6" stroke-linejoin="round"/>
    <path d="M-33.5 -21 L7 -2.2 M-33.5 21 L7 2.2" stroke="#2a1405" stroke-width="0.9" opacity="0.7"/>
    <circle cx="-10" cy="0" r="5.2" fill="#d9a85a" stroke="#6b3a12" stroke-width="0.9"/>
    <g fill="none" stroke="#3b7a3a" stroke-width="0.7"><circle cx="-10" cy="0" r="4.4"/></g>
    <g fill="#a3301f"><circle cx="-10" cy="-4.4" r="0.7"/><circle cx="-10" cy="4.4" r="0.7"/><circle cx="-14.4" cy="0" r="0.7"/><circle cx="-5.6" cy="0" r="0.7"/></g>
    <circle cx="-10" cy="0" r="3.2" fill="#2a1405"/>
    <rect x="-27" y="-4.6" width="2.4" height="9.2" rx="0.6" fill="#3b1d08"/>
    <rect x="4" y="-2.9" width="62" height="5.8" rx="1" fill="#3b2414"/>
    ${[12, 19, 25.5, 31.5, 37, 42, 46.5, 50.5, 54, 57.5].map(x => `<rect x="${x}" y="-2.9" width="0.7" height="5.8" fill="#cfc6b0"/>`).join('')}
    <path d="M65 -3.2 L79 -5.2 L80.5 5.2 L65 3.2 Z" fill="#7a3f17" stroke="#3b1d08" stroke-width="0.9" stroke-linejoin="round"/>
    <rect x="65" y="-3.2" width="1.6" height="6.4" fill="#e9e4d0"/>
    <g fill="#e9e4d0" stroke="#6b3a12" stroke-width="0.5"><circle cx="70" cy="-6.6" r="1.8"/><circle cx="75.5" cy="-7.4" r="1.8"/><circle cx="72.8" cy="7.2" r="1.8"/></g>
    <g stroke="#f4efe0" stroke-width="0.45"><path d="M-25.8 -2.2 L66 -2.2"/><path d="M-25.8 -0.5 L66 -0.5"/><path d="M-25.8 2 L66 2"/></g>`,
  },
  // Hangdrum: the hang seen from the side, two steel domes joined at the rim, the ding on top and dents of notes
  hangdrum: {
    box: [-2, -15, 64, 26],
    svg: `<path d="M0 1 Q30 15 60 1 Z" fill="#3e2a19"/>
    <ellipse cx="30" cy="7.5" rx="6" ry="1.6" fill="#1d130b"/>
    <path d="M0 1 Q30 -22 60 1 Z" fill="#7a5532"/>
    <path d="M7 -3 Q30 -16 53 -3" fill="none" stroke="#a37848" stroke-width="1.4" opacity="0.7"/>
    ${[[9, -2.4, 3.2], [51, -2.4, 3.2], [17, -6.4, 4], [43, -6.4, 4]].map(([x, y, rx]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="1.5" fill="#5f4126" stroke="#9c7244" stroke-width="0.6"/>`).join('')}
    <ellipse cx="30" cy="-10.6" rx="6.5" ry="2.4" fill="#8f6a40" stroke="#4a3220" stroke-width="0.8"/>
    <ellipse cx="28.5" cy="-11.2" rx="2.6" ry="0.8" fill="#d8b47a" opacity="0.7"/>
    <ellipse cx="30" cy="1" rx="30" ry="1.8" fill="#4f361f"/>`,
  },
  tambourine: {
    box: [-8, -24, 46, 48],
    svg: `<circle cx="14" cy="0" r="20" fill="#e8d3a6" stroke="#9a5b2e" stroke-width="5"/>
    <circle cx="14" cy="0" r="14" fill="#f4e6c4"/>
    ${[0, 60, 120, 180, 240, 300].map(a => { const r = (a * Math.PI) / 180; return `<rect x="${(14 + Math.cos(r) * 20 - 4).toFixed(1)}" y="${(Math.sin(r) * 20 - 2.5).toFixed(1)}" width="8" height="5" rx="2" fill="#c9ced6" stroke="#8a8f98" stroke-width="1" transform="rotate(${a + 90} ${(14 + Math.cos(r) * 20).toFixed(1)} ${(Math.sin(r) * 20).toFixed(1)})"/>` }).join('')}
    <path d="M6 -4 Q14 -10 22 -4" stroke="#d6453d" stroke-width="2" fill="none"/>`,
  },
}

// "Arco e Flecha" (lib/pigchicken/held-pose.ts): the bow and the arrow as separate drawings. `body` is the bow alone
// (no string, no arrow), `arrow` the arrow with its nock at (0, 0) pointing right, `string` the two ends of the
// string on the bow [x1, y1, x2, y2]; the string is drawn from one end to the arrow's nock to the other
export const ARCHERY_ART: Partial<Record<ItemId, { body: string; arrow: string; string: [number, number, number, number] }>> = {
  bow: {
    body: `<path d="M-12 -52 Q12 0 -12 52" fill="none" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/>
    <rect x="-3" y="-7" width="6" height="14" rx="2" fill="#3b2a1a"/>`,
    arrow: `<path d="M0 0 L43 0" stroke="#c9a46a" stroke-width="2"/>
    <path d="M50 0 L42 -4 L42 4 Z" fill="#8a8f98"/>
    <path d="M2 0 L-2 -4 M2 0 L-2 4 M6 0 L2 -4 M6 0 L2 4" stroke="#d6453d" stroke-width="2"/>`,
    string: [-12, -52, -12, 52],
  },
}

// the Gaiolas: each model's whole drawing (lib/pigchicken/cage-art.ts)
for (const id of Object.keys(CAGE_ART) as ItemId[]) ART[id] = cageItemArt(id)

// The hand of power cards a player of a Mesa de chickenchess holds on her stool (lib/pigchicken/held-pose.ts): five
// miniatures of the match's cards (Best, Worst, Mulligan, Freeze, Shield, in the colours of components/
// power-card-hand.tsx), fanned out from the hand like the Baralhos. Not an item: only this art.
const CHESS_HAND_COLORS = ['#39ff72', '#ff454e', '#cf65ff', '#36dcff', '#ffc337']
export const CHESS_HAND_SVG = CHESS_HAND_COLORS.map((color, i) => `<g transform="rotate(${(i - 2) * 17})">
<rect x="4" y="-13" width="40" height="26" rx="3.4" fill="#0b0f12" stroke="${color}" stroke-width="2"/>
<rect x="18" y="-9" width="22" height="18" rx="2.4" fill="${color}" opacity="0.9"/>
<path d="M11 -7.5 L11 7.5" stroke="#fff9e7" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/></g>`).join('')

export const ITEM_SVG: Partial<Record<ItemId, string>> = Object.fromEntries(Object.entries(ART).map(([k, a]) => [k, a!.svg]))
// each item's art box [x, y, width, height]: the viewBox to show ITEM_SVG inside an <svg>
export const ITEM_BOX: Partial<Record<ItemId, Art['box']>> = Object.fromEntries(Object.entries(ART).map(([k, a]) => [k, a!.box]))

// canvas images of the same art, built once per item (drawings are turned into a canvas the size of the box)
const images: Partial<Record<ItemId, HTMLImageElement>> = {}
const pics: Partial<Record<ItemId, HTMLCanvasElement>> = {}
export function itemImage(item: ItemId): { img: CanvasImageSource; box: Art['box'] } | null {
  const art = ART[item]
  if (!art || typeof window === 'undefined') return null
  if (art.pic) {
    if (pics[item]) return { img: pics[item]!, box: art.box }
    let img = images[item]
    if (!img) { img = new Image(); img.src = art.pic.src; images[item] = img }
    if (!img.complete || !img.naturalWidth) return null
    const p = art.pic, [bx, by, bw, bh] = art.box, k = 2
    const c = document.createElement('canvas'); c.width = Math.ceil(bw * k); c.height = Math.ceil(bh * k)
    const g = c.getContext('2d')!
    g.scale(k, k); g.translate(-bx, -by); g.rotate((p.rot * Math.PI) / 180)
    const h = p.len, w = (p.len * p.iw) / p.ih
    g.drawImage(img, -p.gx * w, -p.gy * h, w, h)
    pics[item] = c
    return { img: c, box: art.box }
  }
  let img = images[item]
  if (!img) {
    const [x, y, w, h] = art.box
    img = new Image()
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * 2}" height="${h * 2}">${art.svg}</svg>`)}`
    images[item] = img
  }
  return img.complete && img.naturalWidth ? { img, box: art.box } : null
}
