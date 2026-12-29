// Clothes, hair and faces with more to them than the Vestiário's flat pieces (humanoid.ts): the opera's evening dress of
// 1966, its ticket seller and the square's caretaker. The same folk style, no outlines: the cut of the cloth, its folds,
// buttons, jewels. Rig units in the torso's own frame (the pelvis at 0 0, the neck straight up at -T, facing +x); hair
// and faces in head units (a circle of radius 1). Pure: markup only.
type P = [number, number]
const n2 = (n: number) => Math.round(n * 100) / 100
const rgb = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
const mix = (a: string, b: string, k: number) => '#' + rgb(a).map((v, i) => Math.round(v * (1 - k) + rgb(b)[i] * k).toString(16).padStart(2, '0')).join('')
const dark = (c: string, k: number) => mix(c, '#0c0a18', k), light = (c: string, k: number) => mix(c, '#ffffff', k)
const poly = (pts: P[]) => 'M' + pts.map(p => `${n2(p[0])} ${n2(p[1])}`).join(' L ') + ' Z'
const fill = (color: string, d: string, more = '') => `<path d="${d}" fill="${color}"${more}/>`
const line = (color: string, w: number, d: string, more = '') => `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"${more}/>`
const dot = (color: string, x: number, y: number, r: number) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${r}" fill="${color}"/>`

// ---------- clothes ----------
/**
 * How a top is cut. tails: a tailcoat; tux: a dinner jacket; gown: a bodice, a waist and a skirt; uniform: a short
 * jacket with two rows of buttons; smock: a long work coat; vest: a sleeveless one, open, with its fringes. `accent`: lapels, sash, piping; `metal`: buttons and jewels.
 */
export type HumanCut = {
  kind: 'tails' | 'tux' | 'gown' | 'uniform' | 'smock' | 'vest'
  accent?: string; metal?: string; shirt?: string; tie?: string
  /** a flower or a folded handkerchief on the chest, a stole, beads around the neck, a sash with its bow */
  flower?: string; hanky?: string; fur?: string; beads?: string; bow?: boolean
}
type Cloth = { color: string; hem: number; wt: number; wb: number; torn?: boolean }

// the outline, clockwise from the back of the neck; every cut has shoulders, a chest and a back
function outline(c: HumanCut, t: Cloth, T: number): string {
  const k = T / 70, a = t.wt / 2, b = t.wb / 2, h = t.hem
  const line = (pts: P[]) => pts.map(p => `L ${n2(p[0])} ${n2(p[1])}`).join(' ')
  if (c.kind === 'gown') {
    const w = a * 0.74, y = -T * 0.27
    return `M${n2(-a * 0.8)} ${n2(-T + 5)} Q ${n2(-a * 0.2)} ${n2(-T + 1)} ${n2(a * 0.62)} ${n2(-T + 7)} Q ${n2(a * 1.14)} ${n2(-T * 0.74)} ${n2(w)} ${n2(-T * 0.38)} L ${n2(w + 1)} ${n2(y)} Q 0 ${n2(y + 5)} ${n2(-w - 1)} ${n2(y)} L ${n2(-w)} ${n2(-T * 0.38)} Q ${n2(-a * 0.98)} ${n2(-T * 0.7)} ${n2(-a * 0.8)} ${n2(-T + 5)} Z`
  }
  // the shoulders and the chest of a jacket
  const top = `M${n2(-a)} ${n2(-T + 14 * k)} Q ${n2(-a + 1)} ${n2(-T + 2)} ${n2(-a * 0.35)} ${n2(-T - 1)} L ${n2(a * 0.45)} ${n2(-T - 1)} Q ${n2(a)} ${n2(-T + 2)} ${n2(a + 1)} ${n2(-T * 0.7)}`
  const back = `Q ${n2(-a * 0.86)} ${n2(-T * 0.32)} ${n2(-a)} ${n2(-T + 14 * k)} Z`
  if (c.kind === 'tails') {
    // short in front, down to the knee behind
    const w = -T * 0.06, tail = t.torn ? line([[-b * 0.1, h * 0.62], [-b * 0.34, h * 1.2], [-b * 0.5, h * 0.92], [-b * 0.78, h * 1.35], [-b * 0.92, h]]) : `Q ${n2(-b * 0.05)} ${n2(h * 0.7)} ${n2(-b * 0.42)} ${n2(h * 1.45)} Q ${n2(-b * 0.72)} ${n2(h * 1.55)} ${n2(-b * 1.02)} ${n2(h * 1.4)}`
    return `${top} Q ${n2(a + 1)} ${n2(-T * 0.3)} ${n2(a * 0.86)} ${n2(w)} L ${n2(a * 0.3)} ${n2(w + 5)} ${tail} Q ${n2(-b * 0.94)} ${n2(h * 0.2)} ${n2(-a * 0.92)} ${n2(-T * 0.22)} ${back}`
  }
  const hem = t.torn ? ragged(b, -b, h) : `L ${n2(b)} ${n2(h - 5)} Q ${n2(b)} ${h} ${n2(b - 6)} ${h} L ${n2(-b + 4)} ${h} Q ${n2(-b)} ${h} ${n2(-b)} ${n2(h - 4)}`
  return `${top} Q ${n2(a * 0.96)} ${n2(-T * 0.3)} ${n2(b)} ${n2(h * 0.4)} ${hem} L ${n2(-b)} ${n2(h * 0.3)} Q ${n2(-a * 0.96)} ${n2(-T * 0.2)} ${n2(-a * 0.9)} ${n2(-T * 0.32)} ${back}`
}

// the ragged edge of a hem, from x0 to x1
function ragged(x0: number, x1: number, y: number, step = 9) {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / step))
  return Array.from({ length: n + 1 }, (_, i) => `L ${n2(x0 + (x1 - x0) * i / n)} ${n2(y - (i % 2 ? 8 + (i * 5) % 9 : (i * 3) % 5))}`).join(' ')
}
/** A gown's skirt, from the waist down: it swings with the legs, apart from the bodice (dressedTorso). */
export function skirtArt(c: HumanCut, t: Cloth, torso: number, id: string): string {
  const T = torso + 4, k = T / 70, b = t.wb / 2, h = t.hem, w = t.wt * 0.36, y = -T * 0.36
  const hem = t.torn ? ragged(b, -b * 1.06, h) : `L ${n2(b)} ${h} Q ${n2(b * 0.75)} ${h + 4} ${n2(b * 0.5)} ${h} Q ${n2(b * 0.25)} ${h + 4} 0 ${h + 1} Q ${n2(-b * 0.28)} ${h + 5} ${n2(-b * 0.52)} ${h + 1} Q ${n2(-b * 0.8)} ${h + 5} ${n2(-b * 1.06)} ${h - 1}`
  const d = `M${n2(-w)} ${n2(y)} L ${n2(w)} ${n2(y)} Q ${n2(w + 5 * k)} ${n2(y + 14 * k)} ${n2(b * 0.72)} ${n2(h * 0.45)} Q ${n2(b * 0.95)} ${n2(h * 0.8)} ${n2(b)} ${n2(h)} ${hem} Q ${n2(-b * 0.96)} ${n2(h * 0.5)} ${n2(-w - 7 * k)} ${n2(y + 17 * k)} Q ${n2(-w - 2)} ${n2(y + 6 * k)} ${n2(-w)} ${n2(y)} Z`
  let s = fill(dark(t.color, 0.24), `M-80 ${n2(y - 4)} H ${n2(-w * 0.3)} Q ${n2(-b * 0.2)} ${n2(h * 0.4)} ${n2(-b * 0.34)} ${h + 50} L -80 ${h + 50} Z`)
  // its folds open towards the hem
  for (const [u, wide, col] of [[-0.62, 0.15, dark(t.color, 0.38)], [-0.12, 0.13, dark(t.color, 0.2)], [0.26, 0.1, light(t.color, 0.16)], [0.62, 0.12, dark(t.color, 0.2)]] as const)
    s += fill(col, `M${n2(w * u * 0.6)} ${n2(y + 4)} Q ${n2(b * u * 0.7)} ${n2(h * 0.3)} ${n2(b * (u - wide))} ${h + 8} L ${n2(b * (u + wide))} ${h + 8} Q ${n2(b * u * 0.86)} ${n2(h * 0.3)} ${n2(w * u * 0.6)} ${n2(y + 4)} Z`)
  // a band of brocade over the hem
  if (c.accent) { s += line(c.accent, 2.2, `M${n2(-b * 1.2)} ${h - 9} Q 0 ${h - 4} ${n2(b * 1.2)} ${h - 10}`); for (let i = -4; i <= 4; i++) s += dot(c.accent, i * b * 0.25, h - 15 - Math.abs(i % 2) * 3, 1.7) }
  return `<path d="${d}" fill="${t.color}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}</g>`
}

/** A dressed torso (a gown's bodice alone). skin: of who wears it; id: what its clip is called. */
export function dressedTorso(c: HumanCut, t: Cloth, torso: number, skin: string, id: string): string {
  const T = torso + 4, k = T / 70, d = outline(c, t, T), a = t.wt / 2, b = t.wb / 2, h = t.hem, x = (u: number) => n2(u * a), y = (u: number) => n2(-T * u)
  const metal = c.metal ?? '#e7b94a', accent = c.accent ?? dark(t.color, 0.35)
  let s = '', over = ''
  // the far side of the body is in the shade, the chest catches the light
  const shade = `<path d="M-80 ${-T - 8} L ${x(-0.42)} ${-T - 8} Q ${x(-0.2)} ${y(0.4)} ${n2(-b * 0.34)} ${h + 50} L -80 ${h + 50} Z" fill="${dark(t.color, 0.24)}"/>`
  if (c.kind === 'gown') {
    s += shade
    // the bodice: bare shoulders, the edge of the neckline, light on the chest
    s += fill(skin, `M-60 ${-T - 8} H60 V ${y(0.88)} Q ${x(0.6)} ${y(0.8)} ${x(0.1)} ${y(0.85)} Q ${x(-0.5)} ${y(0.93)} -60 ${y(0.96)} Z`)
    s += line(c.accent ?? light(t.color, 0.3), 2.4, `M${x(-1.2)} ${y(0.95)} Q ${x(-0.5)} ${y(0.93)} ${x(0.1)} ${y(0.85)} Q ${x(0.6)} ${y(0.8)} ${x(1.4)} ${y(0.88)}`)
    s += fill(light(t.color, 0.14), `M${x(0.3)} ${y(0.8)} Q ${x(0.95)} ${y(0.72)} ${x(0.66)} ${y(0.44)} Q ${x(0.6)} ${y(0.62)} ${x(0.3)} ${y(0.8)} Z`)
    const sash = c.accent ?? dark(t.color, 0.3)
    s += fill(sash, `M-60 ${y(0.4)} Q 0 ${y(0.34)} 60 ${y(0.4)} V ${y(0.29)} Q 0 ${y(0.24)} -60 ${y(0.29)} Z`)
    if (c.bow) over += fill(dark(sash, 0.12), `M${x(-0.7)} ${y(0.34)} Q ${x(-1.5)} ${y(0.55)} ${x(-1.7)} ${y(0.3)} Q ${x(-1.5)} ${y(0.16)} ${x(-0.7)} ${y(0.34)} Z M${x(-0.75)} ${y(0.33)} L ${x(-1.5)} ${n2(18 * k)} L ${x(-1.15)} ${n2(14 * k)} L ${x(-0.95)} ${n2(20 * k)} Z`)
  } else {
    s += shade
    const front = c.kind === 'smock' ? 0.52 : 0.62, deep = c.kind === 'smock' ? 0.7 : c.kind === 'uniform' ? 0.76 : 0.3
    // the shirt, and the lapels folded over it
    if (c.shirt && c.kind !== 'vest') {
      s += fill(c.shirt, poly([[a * 0.02, -T - 4], [a * 0.9, -T - 4], [a * front, -T * deep], [a * front - 3, -T * deep]]))
      if (c.kind === 'tails') s += fill(c.shirt, `M${x(0.02)} ${-T - 4} H ${x(0.95)} Q ${x(1.1)} ${y(0.4)} ${x(0.92)} ${y(0.02)} L ${x(0.4)} ${y(0)} Q ${x(0.36)} ${y(0.5)} ${x(0.02)} ${-T - 4} Z`) + fill(dark(c.shirt, 0.1), `M${x(0.42)} ${y(0.24)} L ${x(1.1)} ${y(0.26)} L ${x(0.95)} ${y(-0.02)} L ${x(0.62)} ${y(-0.08)} L ${x(0.38)} ${y(0)} Z`)
      s += fill(accent, `M${x(-0.12)} ${-T - 3} Q ${x(-0.28)} ${y(0.86)} ${x(-0.2)} ${y(0.72)} L ${x(0.02)} ${y(0.7)} L ${x(-0.1)} ${y(0.62)} L ${n2(a * front - 2)} ${y(deep)} Q ${x(0.2)} ${y(0.7)} ${x(0.08)} ${-T - 3} Z`)
      s += fill(accent, `M${x(0.86)} ${-T - 3} L ${x(1.15)} ${y(0.8)} L ${x(1)} ${y(0.66)} L ${n2(a * front - 2)} ${y(deep)} Q ${x(0.74)} ${y(0.66)} ${x(0.68)} ${-T - 3} Z`)
    }
    const at = (u: number): P => [a * front, -T * u]
    if (c.kind === 'tux') { s += line(dark(t.color, 0.4), 1.6, `M${at(0.3)[0]} ${at(0.3)[1]} Q ${x(0.66)} ${y(0)} ${x(0.6)} ${h}`) + dot(metal, a * front + 1, -T * 0.23, 2); s += line(dark(t.color, 0.36), 1.8, `M${x(-0.3)} ${y(0.12)} l ${n2(13 * k)} -2`) }
    if (c.kind === 'tails') { for (const u of [0.56, 0.44, 0.34]) s += dot(metal, a * 0.66, -T * u, 1.2); s += dot(metal, a * 0.2, -T * 0.2, 1.8) + dot(metal, a * 0.3, -T * 0.09, 1.8) }
    if (c.kind === 'uniform') {
      s += line(accent, 2.2, `M${x(0.6)} ${y(0.76)} L ${x(0.62)} ${h}`) + fill(accent, `M-60 ${h - 5} H 60 V ${h + 4} H -60 Z`)
      for (const u of [0.62, 0.44, 0.26, 0.08]) s += dot(metal, a * 0.3, -T * u, 2.3) + dot(metal, a * 0.86, -T * u + 1, 2)
      s += `<rect x="${x(-0.36)}" y="${y(0.62)}" width="${n2(13 * k)}" height="${n2(5.5 * k)}" rx="1.2" fill="${metal}"/>`
      over += line(accent, 5, `M${x(-0.86)} ${y(0.9)} L ${x(-0.4)} ${y(0.98)}`)
    }
    if (c.kind === 'vest') {
      // the shirt all the way down between its two sides, striped, its big collar open on the chest
      const shirt = c.shirt ?? '#efe7d6', edge = dark(t.color, 0.3), hang = light(t.color, 0.12), low = h - 6
      s += fill(shirt, `M${x(0.02)} ${-T - 6} H 60 V ${y(0.55)} Q ${x(0.9)} ${y(0.2)} ${x(0.98)} ${h + 6} H ${x(0.18)} Q ${x(0.3)} ${y(0.3)} ${x(0.02)} ${-T - 6} Z`)
      for (const u of [0.42, 0.62, 0.82]) s += line(accent, 2, `M${x(u * 0.95)} ${y(0.84)} Q ${x(u + 0.06)} ${y(0.3)} ${x(u)} ${h + 6}`)
      s += fill(skin, poly([[a * 0.34, -T - 6], [a * 0.92, -T - 6], [a * 0.62, -T * 0.72]]))
      over += fill(light(shirt, 0.25), `M${x(0.3)} ${y(1)} L ${x(-0.16)} ${y(0.82)} L ${x(0.3)} ${y(0.68)} L ${x(0.6)} ${y(0.76)} Z M${x(0.86)} ${y(0.98)} L ${x(1.16)} ${y(0.78)} L ${x(0.84)} ${y(0.68)} L ${x(0.64)} ${y(0.76)} Z`)
      // the near side's edge stitched, the suede worn lighter on the back
      s += line(edge, 1.8, `M${x(0.02)} ${-T - 6} Q ${x(0.3)} ${y(0.3)} ${x(0.18)} ${h + 6}`) + line(light(t.color, 0.2), 1.3, `M${x(-0.1)} ${y(0.8)} Q ${x(0.12)} ${y(0.3)} ${x(0.04)} ${h}`, ' stroke-dasharray="3 3"')
      // fringes: a row across the back of the chest, a longer one along the hem
      const fringe = (x0: number, x1: number, y0: number, y1: number, len: number, each: number) => {
        const n = Math.max(3, Math.round(Math.abs(x1 - x0) / each))
        return line(edge, 2.2, `M${n2(x0)} ${n2(y0)} L ${n2(x1)} ${n2(y1)}`) + Array.from({ length: n + 1 }, (_, i) => line(i % 2 ? hang : edge, 2, `M${n2(x0 + (x1 - x0) * i / n)} ${n2(y0 + (y1 - y0) * i / n)} q -1 ${n2(len * 0.5)} ${i % 3 ? -1.5 : 1} ${n2(len + (i * 5) % 4)}`)).join('')
      }
      s += fringe(-a * 0.8, a * 0.06, -T * 0.6, -T * 0.55, 11 * k, 3.6)
      over += fringe(-b * 0.92, a * 0.14, low, low + 2, 15 * k, 3.8) + fringe(a * 0.94, b * 0.96, low, low, 13 * k, 3.4)
      if (c.beads) over += line('#6b4a2f', 1.1, `M${x(0.36)} ${y(0.98)} Q ${x(0.62)} ${y(0.6)} ${x(0.9)} ${y(0.96)}`)
    }
    if (c.kind === 'smock') {
      // buttoned down the front, a breast pocket with a pencil, the deep one with a rag, the keys on their ring
      s += line(dark(t.color, 0.34), 1.6, `M${x(front)} ${y(deep)} Q ${x(front + 0.06)} ${y(0)} ${x(front + 0.1)} ${h}`)
      for (const u of [0.55, 0.36, 0.17, -0.02, -0.21]) s += dot(dark(t.color, 0.5), a * front + 4, -T * u, 1.7)
      const pocket = (px: number, py: number, w: number, hh: number) => `<path d="M${n2(px)} ${n2(py)} h${n2(w)} v${n2(hh - 3)} q0 3 -3 3 h${n2(6 - w)} q-3 0 -3 -3 Z" fill="${light(t.color, 0.1)}"/>` + line(dark(t.color, 0.3), 1.6, `M${n2(px)} ${n2(py + 2)} h${n2(w)}`)
      s += line('#e8b13c', 2.4, `M${x(-0.12)} ${y(0.6)} v-7`) + line('#c9ccd6', 1.8, `M${x(0.02)} ${y(0.6)} v-6`) + pocket(a * -0.3, -T * 0.58, 12 * k, 13 * k)
      s += fill('#b5463a', `M${x(-0.42)} ${y(0.02)} q3 -8 8 -4 q5 -4 6 3 q3 5 -1 9 l-11 2 Z`) + dot('#f2dcc8', a * -0.2, -T * 0.05, 1.2) + dot('#f2dcc8', a * 0, -T * 0.01, 1.2) + pocket(a * -0.5, 2 * k, 18 * k, 21 * k)
      over += `<g transform="translate(${n2(-b * 0.72)} ${n2(-3 * k)})">` + line(metal, 1.5, 'M0 -3 a4.5 4.5 0 1 0 0.1 0') + line('#c9ccd6', 2, 'M-2 6 l-3 11 m0 -3 l3 1 M1 6 l1 12 m0 -3 l3 0') + line(metal, 2, 'M3 5 l5 9 m-1.5 -3 l2.5 -1.5') + '</g>'
    }
  }
  if (c.fur) {
    let puffs = ''
    for (let i = 0; i < 9; i++) { const u = i / 8, px = -a * 1.18 + u * a * 2.3, py = -T * (0.86 - Math.sin(u * Math.PI) * 0.12); puffs += dot(i % 2 ? c.fur : dark(c.fur, 0.1), px, py, n2(7.2 * k)) + dot(light(c.fur, 0.2), px + 1, py - 3, n2(3 * k)) }
    over += puffs
  }
  if (c.beads) for (let i = 0; i < 7; i++) { const u = i / 6; over += dot(c.beads, a * (-0.25 + u * 0.95), -T * (0.99 - Math.sin(u * Math.PI) * 0.1), 1.9) }
  if (c.tie && c.kind !== 'smock' && c.kind !== 'uniform') { const tx = a * 0.42, ty = -T * 0.93; over += fill(c.tie, t.torn ? `M${n2(tx)} ${n2(ty)} l-3 -5 l-6 3 l2 6 Z M${n2(tx)} ${n2(ty)} l4 9 l3 -1 l-3 -9 Z M${n2(tx - 2)} ${n2(ty)} l-5 13 l4 0 l4 -11 Z` : `M${n2(tx)} ${n2(ty)} l-9 -5 q-2 5 0 10 Z M${n2(tx)} ${n2(ty)} l9 -5 q2 5 0 10 Z`) + dot(dark(c.tie, 0.18), tx, ty, 2.2) }
  if (c.tie && c.kind === 'smock') s += fill(c.tie, poly([[a * 0.36, -T], [a * 0.62, -T], [a * 0.6, -T * 0.72], [a * 0.48, -T * 0.68], [a * 0.36, -T * 0.74]]))
  if (c.tie && c.kind === 'uniform') over += fill(c.tie, `M${x(-0.05)} ${y(1.02)} H ${x(0.95)} Q ${x(0.8)} ${y(0.86)} ${x(0.46)} ${y(0.87)} Q ${x(0.1)} ${y(0.88)} ${x(-0.05)} ${y(1.02)} Z M${x(0.6)} ${y(0.9)} l9 7 l-3 6 l-9 -9 Z`)
  if (c.hanky) s += fill(c.hanky, `M${x(-0.34)} ${y(0.64)} l3 -7 l3 4 l4 -5 l2 7 Z`)
  if (c.flower) over += [0, 1, 2, 3, 4].map(i => dot(c.flower!, a * -0.16 + Math.cos(i * 1.257) * 3, -T * 0.72 + Math.sin(i * 1.257) * 3, 2.6)).join('') + dot(light(c.flower, 0.55), a * -0.16, -T * 0.72, 1.7) + line('#4f7a45', 1.4, `M${x(-0.13)} ${y(0.67)} l2 7`)
  if (t.torn) s += fill(dark(t.color, 0.42), `M${x(0.1)} ${y(0.36)} q8 -5 13 1 q2 7 -7 8 q-9 -1 -6 -9 Z`, ' opacity=".7"') + fill(skin, `M${x(-0.7)} ${y(0.6)} l9 9 l-4 1 l3 6 l-10 -5 Z`) + line(dark(skin, 0.35), 1.2, `M${x(-0.52)} ${y(0.5)} l4 2`)
  return `<path d="${d}" fill="${t.color}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}</g>${over}`
}

// ---------- hair and hats ----------
/** lado: combed to the side; colmeia: a beehive with its ribbon; coque: a chignon with a jewelled comb; virado: to the
 * shoulders, the ends turned out; topete: a pompadour; cartola: a top hat; quepe: a caretaker's peaked cap. */
export const DRESS_HAIRS = ['lado', 'colmeia', 'coque', 'virado', 'topete', 'cartola', 'quepe'] as const
export type DressHair = (typeof DRESS_HAIRS)[number]
export const isDressHair = (s: string): s is DressHair => (DRESS_HAIRS as readonly string[]).includes(s)
const strands = (c: string, d: string, w = 0.04) => line(c, w, d)
/** The hat of a hair that comes with one (cartola, quepe), on its own, in head units ('': none). */
export function dressedCapArt(h: { style: string; tie?: string; cap?: string; messy?: boolean }): string {
  const z = !!h.messy, gem = h.tie ?? '#f4e3b0'
  if (h.style === 'cartola') {
    const cap = h.cap ?? '#1c1c26'
    return fill(cap, 'M-0.86 -0.66 L -0.94 -1.98 Q -0.06 -2.16 0.82 -1.98 L 0.74 -0.66 Z') + fill(light(cap, 0.16), 'M0.3 -2.06 Q 0.6 -2.04 0.82 -1.98 L 0.74 -0.7 L 0.4 -0.62 Z') + fill(h.tie ?? dark(cap, 0.4), 'M-0.88 -0.98 Q -0.06 -0.82 0.76 -0.98 L 0.74 -0.66 Q -0.06 -0.5 -0.86 -0.66 Z') + fill(dark(cap, 0.2), 'M-1.34 -0.72 Q -1.3 -0.9 -0.9 -0.76 Q -0.06 -0.56 0.8 -0.76 Q 1.22 -0.9 1.26 -0.72 Q 1.1 -0.44 -0.06 -0.42 Q -1.2 -0.44 -1.34 -0.72 Z') + (z ? fill('#0c0a14', 'M-0.5 -1.5 l0.3 0.12 l-0.12 0.2 l0.22 0.14 l-0.36 0.06 Z') : '')
  }
  if (h.style !== 'quepe') return ''
  const cap = h.cap ?? '#2c3a52'
  return fill(cap, 'M-1.16 -0.5 Q -1.5 -1.06 -0.96 -1.3 Q -0.1 -1.6 0.82 -1.24 Q 1.16 -1.06 0.94 -0.72 Z') + fill(light(cap, 0.12), 'M-0.2 -1.46 Q 0.4 -1.46 0.82 -1.24 Q 1.1 -1.08 0.96 -0.84 Q 0.5 -1.14 -0.2 -1.14 Z') + fill(dark(cap, 0.3), 'M-1.12 -0.34 Q -0.1 -0.96 0.94 -0.78 L 0.96 -0.54 Q 0 -0.72 -1.06 -0.08 Z') + fill('#14151d', 'M0.36 -0.66 Q 0.96 -0.66 1.42 -0.36 Q 1.5 -0.24 1.32 -0.26 Q 0.86 -0.44 0.4 -0.46 Z') + line('#3b3e4c', 0.04, 'M0.52 -0.6 Q 0.98 -0.58 1.34 -0.35') + dot(gem, 0.34, -0.96, 0.13) + dot(dark(gem, 0.3), 0.34, -0.96, 0.06)
}
/** `marks`: the shots its hat has taken (gear-wear.ts), drawn over it. */
export function dressedHairArt(h: { style: string; color: string; tie?: string; cap?: string; messy?: boolean }, marks = ''): { back: string; front: string } {
  const c = h.color, hi = light(c, 0.2), lo = dark(c, 0.26), gem = h.tie ?? '#f4e3b0', z = !!h.messy
  const side = fill(c, 'M-1.04 0.12 A 1.05 1.05 0 0 1 0.9 -0.56 Q 0.6 -0.42 0.2 -0.56 Q -0.2 -0.66 -0.36 -0.34 Q -0.42 -0.12 -0.5 0.06 L -0.62 0.12 Q -0.72 0.46 -0.9 0.5 Q -1.04 0.36 -1.04 0.12 Z')
  const loose = z ? fill(c, 'M-0.5 -0.95 l-0.3 -0.34 l0.42 0.16 Z M0.14 -1.04 l0.16 -0.36 l0.14 0.32 Z M-0.9 -0.5 l-0.42 -0.1 l0.32 0.28 Z') + line(c, 0.05, 'M0.5 -0.62 q0.26 0.1 0.24 0.42') : ''
  if (h.style === 'lado') return { back: '', front: side + strands(hi, 'M-0.86 -0.36 Q -0.5 -0.9 0.24 -0.86 M-0.72 -0.24 Q -0.4 -0.72 0.1 -0.72') + strands(lo, 'M0.2 -0.99 Q 0.02 -0.78 0.2 -0.56') + loose }
  if (h.style === 'topete') return { back: '', front: fill(c, 'M-1.04 0.12 A 1.05 1.05 0 0 1 -0.1 -1.05 Q 0.36 -1.5 0.92 -1.16 Q 1.2 -0.9 0.86 -0.62 Q 0.6 -0.8 0.24 -0.6 Q -0.2 -0.6 -0.36 -0.3 Q -0.42 -0.1 -0.5 0.06 L -0.62 0.12 Q -0.72 0.46 -0.9 0.5 Q -1.04 0.36 -1.04 0.12 Z') + strands(hi, 'M-0.1 -0.9 Q 0.4 -1.32 0.86 -1.04 M-0.7 -0.5 Q -0.3 -0.92 0.3 -0.9') + loose }
  if (h.style === 'colmeia') {
    const tall = z ? 'rotate(-9)' : ''
    return {
      back: `<g transform="${tall}">` + fill(c, 'M-1.12 0.3 C -1.36 -0.6 -1.2 -1.96 -0.3 -1.96 C 0.62 -1.96 0.98 -1.2 0.86 -0.5 L 0 0 Z') + strands(lo, 'M-1.04 -0.5 Q -0.4 -1.2 0.76 -1.1 M-0.96 -1.02 Q -0.36 -1.56 0.56 -1.5', 0.05) + strands(hi, 'M-0.86 -1.34 Q -0.4 -1.8 0.2 -1.76', 0.07) + '</g>',
      front: fill(c, 'M-1.06 0.42 A 1.09 1.09 0 0 1 0.9 -0.62 Q 0.72 -0.3 0.24 -0.44 Q -0.24 -0.52 -0.36 -0.1 Q -0.42 0.2 -0.54 0.5 Q -0.78 0.72 -1.06 0.42 Z') + strands(hi, 'M-0.84 -0.2 Q -0.44 -0.76 0.3 -0.74') + line(gem, 0.13, 'M-0.98 -0.5 Q -0.2 -1.2 0.76 -0.78') + fill(gem, 'M-0.84 -0.62 l-0.3 -0.14 l0.06 0.32 Z M-0.84 -0.62 l0.04 -0.34 l0.26 0.18 Z') + loose,
    }
  }
  if (h.style === 'coque') return {
    back: dot(c, -0.94, -0.52, 0.5) + strands(lo, 'M-1.26 -0.66 Q -0.9 -0.96 -0.66 -0.52 M-1.24 -0.38 Q -0.98 -0.62 -0.78 -0.3', 0.05) + strands(hi, 'M-1.2 -0.8 Q -1 -0.96 -0.8 -0.9', 0.06),
    front: fill(c, 'M-1.05 0.36 A 1.08 1.08 0 0 1 0.9 -0.64 Q 0.66 -0.2 0.16 -0.46 Q -0.26 -0.56 -0.38 -0.16 Q -0.44 0.12 -0.52 0.34 Q -0.6 0.66 -0.52 0.86 Q -0.84 0.7 -1.05 0.36 Z') + strands(hi, 'M-0.86 -0.24 Q -0.46 -0.84 0.36 -0.82 M-0.7 0 Q -0.44 -0.6 0.02 -0.66') + line(gem, 0.07, 'M-0.88 -0.86 Q -0.62 -1.14 -0.28 -1.14') + [[-0.84, -0.98], [-0.6, -1.15], [-0.3, -1.24]].map(([x, y]) => dot(gem, x, y, 0.09)).join('') + loose,
  }
  if (h.style === 'virado') return {
    back: fill(c, `M-0.6 -1.02 C -1.5 -0.9 -1.42 0.2 -1.36 0.66 Q -1.4 1.06 -1.72 1.04 Q -1.3 ${z ? 1.5 : 1.36} -0.96 1.06 Q -0.6 0.94 -0.36 1 L -0.1 -0.4 Z`),
    front: fill(c, 'M-1.05 0.5 A 1.1 1.1 0 0 1 0.92 -0.66 Q 0.9 -0.28 0.3 -0.42 Q -0.24 -0.5 -0.36 -0.02 Q -0.4 0.5 -0.56 0.84 Q -0.86 0.9 -1.05 0.5 Z') + strands(hi, 'M-0.84 -0.1 Q -0.5 -0.76 0.3 -0.76') + line(gem, 0.11, 'M-1 -0.34 Q -0.4 -1.12 0.62 -0.92') + loose,
  }
  const turn = h.style === 'cartola' ? (z ? -12 : -3) : z ? -10 : -2
  return { back: '', front: side + `<g transform="rotate(${turn})">${dressedCapArt(h)}${marks}</g>` }
}

// ---------- faces ----------
/** What a face has besides its features: a moustache, glasses, painted lips, an earring, the lines of age. */
export type HumanTrim = { ear?: boolean; moustache?: string; beard?: string; glasses?: 'round' | 'cat' | 'monocle'; frame?: string; lips?: string; earring?: string; old?: boolean }
export function trimArt(t: HumanTrim, skin: string): { under: string; over: string } {
  let under = '', over = ''
  if (t.ear) under += `<ellipse cx="-0.42" cy="0.12" rx="0.15" ry="0.21" fill="${dark(skin, 0.1)}"/>` + line(dark(skin, 0.3), 0.04, 'M-0.46 0.04 q0.12 0 0.08 0.16')
  // the nose, small and round
  over += `<ellipse cx="0.56" cy="0.16" rx="0.12" ry="0.085" fill="${mix(skin, '#d8574a', 0.22)}"/>`
  if (t.old) under += line(dark(skin, 0.26), 0.032, 'M-0.02 0.2 q0.14 0.06 0.26 0 M0.12 -0.5 q0.24 -0.06 0.5 0 M0.14 0.36 q-0.06 0.1 0 0.2')
  if (t.beard) over += fill(t.beard, 'M-0.52 0.2 Q -0.34 0.44 0.02 0.36 Q 0.2 0.28 0.44 0.32 Q 0.76 0.28 0.92 0.36 Q 0.8 1.14 0.3 1.2 Q -0.36 1.12 -0.52 0.2 Z') + line('#8b2f2a', 0.07, 'M0.34 0.5 q0.12 0.06 0.24 0')
  if (t.moustache) over += fill(t.moustache, 'M0.5 0.26 Q 0.26 0.18 0.1 0.36 Q 0 0.5 -0.1 0.46 Q 0.1 0.62 0.34 0.48 Q 0.46 0.42 0.52 0.36 Q 0.6 0.42 0.72 0.46 Q 0.92 0.54 1 0.38 Q 0.92 0.4 0.86 0.32 Q 0.74 0.18 0.5 0.26 Z')
  if (t.lips) over += fill(t.lips, 'M0.28 0.42 Q 0.38 0.34 0.45 0.38 Q 0.54 0.34 0.62 0.41 Q 0.46 0.56 0.28 0.42 Z')
  if (t.lips) over += line('#1d1420', 0.05, 'M0.04 -0.12 l-0.1 -0.07 M0.8 -0.12 l0.08 -0.07')
  if (t.glasses === 'round') over += `<circle cx="0.17" cy="-0.04" r="0.23" fill="#cfe4ff" fill-opacity=".12" stroke="${t.frame ?? '#3a3140'}" stroke-width=".05"/><circle cx="0.7" cy="-0.04" r="0.19" fill="#cfe4ff" fill-opacity=".12" stroke="${t.frame ?? '#3a3140'}" stroke-width=".05"/>` + line(t.frame ?? '#3a3140', 0.05, 'M0.4 -0.06 q0.05 -0.05 0.11 0 M-0.06 -0.06 L -0.42 -0.02')
  if (t.glasses === 'cat') over += `<path d="M-0.14 -0.24 Q 0.2 -0.24 0.4 -0.1 Q 0.38 0.2 0.16 0.2 Q -0.06 0.18 -0.14 -0.24 Z M0.52 -0.1 Q 0.72 -0.24 0.98 -0.26 Q 0.94 0.16 0.72 0.18 Q 0.54 0.16 0.52 -0.1 Z" fill="#e4f0ff" fill-opacity=".12" stroke="${t.frame ?? '#7a1f3d'}" stroke-width=".06" stroke-linejoin="round"/>` + line(t.frame ?? '#7a1f3d', 0.055, 'M0.4 -0.08 h0.12 M-0.13 -0.2 L -0.44 -0.06')
  if (t.glasses === 'monocle') over += `<circle cx="0.18" cy="-0.04" r="0.25" fill="#dff0ff" fill-opacity=".14" stroke="${t.frame ?? '#e7b94a'}" stroke-width=".055"/>` + line(t.frame ?? '#e7b94a', 0.03, 'M-0.02 0.12 Q -0.3 0.6 -0.2 1.02')
  if (t.earring) over += dot(t.earring, -0.4, 0.42, 0.09) + dot(light(t.earring, 0.5), -0.42, 0.4, 0.035)
  return { under, over }
}
