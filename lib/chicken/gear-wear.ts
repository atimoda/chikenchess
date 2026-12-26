// How worn out what she has on her head is, and the marks each shot leaves on it. SVG in the hats' units (the brim at
// 0 0, about 48 wide) and in the glasses' (the near lens at 0 0, 10 of radius). Rules: docs/mechanics/patio/headshot.md.

/** 0: whole; 1 to 3: more and more broken; -1: it is no longer on her head. */
export type GearMarks = -1 | 0 | 1 | 2 | 3
export type GearWear = { hat: GearMarks; glasses: GearMarks }
export const NO_WEAR: GearWear = { hat: 0, glasses: 0 }

const crack = (points: string, w: number) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="${points}" stroke="#fff6e2" stroke-width="${w * 0.8}" opacity="0.5" transform="translate(0.5 0.7)"/><polyline points="${points}" stroke="#2a1a16" stroke-width="${w}"/></g>`
const hole = (x: number, y: number, k: number) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M-3.4-1.2L-1.4-3.6L1.2-2.6L3.6-3L2.9 0.2L3.8 2.6L0.6 2.4L-1.8 3.8L-2.4 1.2Z" fill="#1c1210" stroke="#5b3a2c" stroke-width="0.9" stroke-linejoin="round"/>`

const HAT_MARKS = [
  crack('8,-15 12,-18 14,-22', 1.3) + crack('8,-15 3,-18 1,-23', 1.3) + crack('8,-15 11,-10 9,-6', 1.3) + hole(8, -15, 0.9),
  crack('-9,-12 -14,-15 -17,-13', 1.4) + crack('-9,-12 -6,-18 -8,-23', 1.4) + crack('-9,-12 -4,-8 2,-9 4,-5', 1.4) + hole(-9, -12, 1.05),
  crack('1,-20 -2,-14 2,-10 -1,-4 1,0', 1.9) + hole(0, -19, 1.35) + hole(15, -7, 0.8),
]
const LENS_MARKS = [
  '<path d="M3-2L8-6M3-2L6 5M3-2L-2-6M3-2L-3 1" />',
  '<path d="M-3 1L-9 2M-3 1L-4 8M-2-6L-6-7M6 5L2 8M8-6L9-1" />',
  '<path d="M-4 8L2 8M-9 2L-6-7M6 5L9-1M-2-6L-3 1L6 5" />',
]
/** The shots a hat has already taken, drawn over it. */
export const hatMarks = (n: number) => HAT_MARKS.slice(0, Math.max(0, n)).join('')
/** The same on the near lens of the glasses. */
export const lensMarks = (n: number) => n <= 0 ? '' : ['#20242e', '#ffffff'].map((c, i) => `<g fill="none" stroke="${c}" stroke-width="${i ? 0.8 : 1.5}" stroke-linecap="round" opacity="${i ? 0.95 : 0.4}">${LENS_MARKS.slice(0, n).join('')}</g>`).join('')

/** The marks after `hits` shots on something that takes `max` of them. */
export const marksOf = (hits: number, max: number): GearMarks => hits <= 0 || max <= 0 ? 0 : hits >= max ? -1 : Math.max(1, Math.min(3, Math.ceil(hits / max * 3))) as GearMarks
/** A number that came from outside, as marks. */
export const cleanMarks = (v: unknown): GearMarks => typeof v === 'number' && Number.isFinite(v) ? Math.max(-1, Math.min(3, Math.round(v))) as GearMarks : 0
