// What comes off whoever is hurt: feathers of a chicken or of any other bird, blood of the other animals and of people.
// As much of it as the share of its life the blow took, in the colours of who took it. Only how a blow looks: the
// damage, the push and the sound are the combat's (lib/pigchicken/combat.ts), and it all flies and falls in
// lib/pigchicken/enemy-effects.ts, on each screen for itself.
export type HurtSkin = { spill: 'feathers' | 'blood'; colors: readonly string[] }
/** What a blow did to somebody here: `share` of the whole life (0 to 1), which way it went (-1, 1; 0: none), and
 * whether it was the last one. */
export type Hurt = { share: number; dir: number; down: boolean }
/** The same for a player, with what comes off them and how big they are drawn (the engine's scale). */
export type Wound = Hurt & { skin: HurtSkin; scale: number }

export const BLOOD: HurtSkin = { spill: 'blood', colors: ['#ba1932', '#811329', '#e43943', '#9f0f22'] }
/** An undead bird's: the grey it is drawn in. */
export const UNDEAD_PLUMES: HurtSkin = { spill: 'feathers', colors: ['#8d9096', '#6d7178', '#b2b6bd'] }

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
/** The colours a part is painted in, the biggest shapes' first (they are drawn first), a gradient's as its stops. */
export function paints(svg = ''): string[] {
  const out: string[] = [], add = (c: string) => { if (HEX.test(c) && !out.includes(c)) out.push(c) }
  for (const [, fill] of svg.matchAll(/fill="([^"]+)"/g)) {
    const id = /^url\(#(.+)\)$/.exec(fill)?.[1]
    if (!id) { add(fill); continue }
    const at = svg.search(new RegExp(`<(?:linear|radial)Gradient[^>]*id="${id.replace(/[^\w-]/g, '\\$&')}"`))
    if (at < 0) continue
    for (const [, stop] of svg.slice(at, svg.indexOf('Gradient>', at)).matchAll(/stop-color="([^"]+)"/g)) add(stop)
  }
  return out
}

type Part = { svg?: string; ownEyes?: boolean; human?: unknown }
/** What comes off somebody drawn with these parts. Only the chickens leave their eyes to the rig: a pig, a fox and a
 * person bring theirs, and bleed. The commonest feathers are the body's and the wing's. */
export function skinOf(art: { face: Part; torso: Part; wing: Part; tail: Part; neck: Part }): HurtSkin {
  if (art.face.ownEyes || art.torso.human) return BLOOD
  const [torso, wing, tail, neck] = [art.torso, art.wing, art.tail, art.neck].map(p => paints(p.svg))
  const colors = [torso[0], wing[0], torso[0], wing[1], tail[0], wing[0], torso[1], neck[0]].filter(Boolean)
  return { spill: 'feathers', colors: colors.length ? colors : ['#f7b21b', '#fde68a'] }
}

/** How many feathers a blow takes off, or drops it draws. `more`: times the usual (a shot in the head); what does not
 * make a whole one comes now and then (`roll`, 0 to 1), so that a drizzle that hardly hurts still plucks one at times. */
export function howMuch({ spill }: HurtSkin, { share, down }: Hurt, more = 1, roll = .5) {
  if (!(share > 0) || !(more > 0)) return 0
  const [each, atLeast, last, most] = spill === 'feathers' ? [46, 4, 18, 80] : [42, 4, 14, 90]
  return Math.min(most, Math.floor((Math.min(1, share) * each + (share >= .04 ? atLeast : 0) + (down ? last : 0)) * more + roll))
}
