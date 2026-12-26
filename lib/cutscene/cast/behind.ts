// The city from behind, which is how the story meets it: the hair of each cut round the crown and down to the nape, the
// back of an evening gown, the seam and the tails of a coat. Markup in the units of what it covers: heads of radius 1,
// torsos from the pelvis up (lib/chicken/humanoid.ts).
import type { HumanSpec } from '@/lib/chicken/humanoid'

const strands = (d: string, width: number, dark = .22) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${width}" opacity="${dark}"/>`
const shine = (d: string, width: number, light = .16) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" opacity="${light}"/>`
/** Hair that got loose: they have been dead for a while. */
const loose = (color: string, d: string) => `<path d="${d}" fill="none" stroke="${color}" stroke-width=".075"/>`
const NAPE = '<path d="M-.62 .7Q0 .98 .62 .7L.5 .98H-.5Z" fill="#000" opacity=".16"/><path d="M-.17 .72L-.13 .98M.17 .72L.13 .98" fill="none" stroke="#000" stroke-width=".05" opacity=".22"/>'

/** A bun, wound: `turn` 1 or -1, the way it goes round. */
const bun = (x: number, y: number, r: number, turn: 1 | -1, color: string, tie: string) => `<g transform="translate(${x} ${y}) scale(${r * turn} ${r})"><circle r="1" fill="${color}"/>
<path d="M-.94 .3C-1 -.7 .3 -1.1 .74 -.36C1.02 .3 .3 .84 -.2 .56C-.62 .3 -.5 -.36 .02 -.36C.36 -.34 .4 .1 .1 .16" fill="none" stroke="#000" stroke-width=".13" opacity=".26"/>
<path d="M-.5 -.72Q0 -1 .5 -.7" fill="none" stroke="#fff" stroke-width=".12" opacity=".2"/></g>
<path d="M${x - r * .8 - turn * r * .1} ${y + r * .72}Q${x} ${y + r * 1.22} ${x + r * .8 - turn * r * .1} ${y + r * .72}" fill="none" stroke="${tie}" stroke-width=".12"/>`

/** The head of one of them from behind, over the bare round head. */
export function headBehind({ skin, hair: { style, color: c, tie = c, cap: cap2 = '#20212b' } }: HumanSpec): string {
  const bare = `<circle r="1.005" fill="${skin}"/>${NAPE}`
  const cap = (nape: string) => `<path d="M-1.045 .2A1.06 1.06 0 1 1 1.045 .2${nape}" fill="${c}"/>`
  switch (style) {
    case 'careca': return `${bare}<path d="M-1.03 -.12C-1.1 .4 -.92 .76 -.66 .82Q-.34 .64 0 .74Q.34 .64 .66 .82C.92 .76 1.1 .4 1.03 -.12Q.9 .22 .5 .26Q0 .42 -.5 .26Q-.9 .22 -1.03 -.12Z" fill="${c}"/>
${strands('M-.86 .2L-.74 .7M-.5 .32L-.42 .64M0 .42V.7M.5 .32L.42 .64M.86 .2L.74 .7', .045, .3)}<ellipse cx=".3" cy="-.56" rx=".3" ry=".17" transform="rotate(24 .3 -.56)" fill="#fff" opacity=".26"/>${loose(c, 'M-.2 -.98q-.02 -.13 -.15 -.15M.06 -1q.04 -.13 .18 -.14')}`
    case 'longo': return `${bare}<path d="M-1.045 .2A1.06 1.06 0 1 1 1.045 .2C1.28 .7 1.24 1.3 1.08 1.7L.8 1.44L.56 1.86L.24 1.54L-.04 1.94L-.32 1.52L-.62 1.84L-.84 1.42L-1.1 1.64C-1.26 1.2 -1.28 .7 -1.045 .2Z" fill="${c}"/>
${strands('M.04 -.5C-.7 -.4 -1 .4 -.94 1.3M.04 -.5C-.4 -.2 -.62 .5 -.5 1.5M.04 -.5C-.1 0 -.16 .7 -.02 1.6M.04 -.5C.34 -.1 .5 .6 .42 1.5M.04 -.5C.7 -.4 .98 .4 .94 1.3M.04 -.5C.1 -.72 -.3 -.94 -.6 -.8M.04 -.5C.2 -.74 .5 -.86 .72 -.7', .05)}${shine('M-.74 -.34Q-.2 -.72 .5 -.52', .09)}${loose(c, 'M1.1 .6q.26 .1 .3 .4M-1.12 .7q-.24 .1 -.26 .42M.1 -1.02q.06 -.12 .22 -.13')}`
    case 'rabo': return `${bare}${cap('Q.98 .52 .6 .7Q.3 .5 0 .6Q-.3 .5 -.6 .7Q-.98 .52 -1.045 .2Z')}${strands('M-.98 .1Q-.6 -.3 -.1 -.42M-.62 .6Q-.4 0 -.06 -.36M0 .56V-.34M.62 .6Q.4 0 .06 -.36M.98 .1Q.6 -.3 .1 -.42M-.6 -.84Q-.24 -.7 -.06 -.5M.6 -.84Q.24 -.7 .06 -.5', .05)}
<path d="M-.2 -.44C-.62 .1 -.5 .9 -.1 1.56C0 1.3 .06 1.24 .2 1.62C.62 .9 .62 .1 .2 -.44Z" fill="${c}"/>${strands('M-.1 -.36C-.36 .2 -.26 .8 -.08 1.2M.02 -.36C.02 .2 .06 .8 .1 1.2M.12 -.36C.4 .2 .36 .8 .22 1.3', .055, .28)}${shine('M-.66 -.5Q-.4 -.74 -.1 -.76', .09)}
<path d="M-.24 -.42Q0 -.26 .24 -.42" fill="none" stroke="${tie}" stroke-width=".17"/>${loose(c, 'M-.5 -.92q-.1 -.14 -.24 -.12M.5 -.92q.1 -.14 .24 -.1')}`
    // (two buns over a head could be the ears of a bear: a parting, and the hair pulled to each side)
    case 'coques': return `${bare}${cap('Q.98 .54 .66 .74Q.36 .5 .05 .5L0 .58L-.05 .5Q-.36 .5 -.66 .74Q-.98 .54 -1.045 .2Z')}<path d="M0 -1.05Q.07 -.3 0 .56" fill="none" stroke="${skin}" stroke-width=".085"/>
${strands('M-.1 .4Q-.62 .06 -.66 -.6M-.08 -.1Q-.36 -.34 -.5 -.66M-.5 .56Q-.92 .1 -.8 -.52M-.08 -.6Q-.22 -.74 -.36 -.8M.1 .4Q.62 .06 .66 -.6M.08 -.1Q.36 -.34 .5 -.66M.5 .56Q.92 .1 .8 -.52M.08 -.6Q.22 -.74 .36 -.8', .05)}
${bun(-.6, -.98, .36, 1, c, tie)}${bun(.6, -.98, .36, -1, c, tie)}${loose(c, 'M-.7 .66q-.1 .2 -.02 .38M.7 .66q.14 .2 .04 .4M-.9 -.84q-.16 .02 -.24 .14M.92 -.82q.16 .06 .2 .2')}`
    // (the beehive and the chignon are the same from behind as from the side: a mass of hair, wound)
    case 'colmeia': return `${bare}<path d="M-1.06 .3C-1.3 -.7 -1.06 -1.96 0 -1.96C1.06 -1.96 1.3 -.7 1.06 .3Q.98 .6 .66 .74Q.3 .5 0 .62Q-.3 .5 -.66 .74Q-.98 .6 -1.06 .3Z" fill="${c}"/>${strands('M-1.02 .06Q0 .5 1.02 .06M-1.08 -.5Q0 0 1.08 -.5M-1 -1.02Q0 -.56 1 -1.02M-.76 -1.5Q0 -1.12 .76 -1.5', .055)}${shine('M-.7 -1.2Q-.4 -1.66 .1 -1.72', .09)}<path d="M-1.08 -.28Q0 .3 1.08 -.28" fill="none" stroke="${tie}" stroke-width=".13"/>${loose(c, 'M-.6 .7q-.1 .2 0 .36M.5 -1.84q.1 -.16 .24 -.14')}`
    case 'coque': return `${bare}${cap('Q.98 .54 .66 .74Q.3 .5 0 .6Q-.3 .5 -.66 .74Q-.98 .54 -1.045 .2Z')}${strands('M-.96 .1Q-.6 -.3 -.3 -.5M-.5 .6Q-.4 0 -.2 -.3M.96 .1Q.6 -.3 .3 -.5M.5 .6Q.4 0 .2 -.3', .05)}${bun(0, -.5, .52, 1, c, tie)}${loose(c, 'M-.7 .66q-.1 .2 -.02 .38M.7 .66q.14 .2 .04 .4')}`
    case 'virado': return `${bare}<path d="M-1.045 .2A1.06 1.06 0 1 1 1.045 .2C1.16 .6 1.2 .96 1.56 .98Q1.2 1.34 .8 1.1Q.4 1.2 0 1.12Q-.4 1.2 -.8 1.1Q-1.2 1.34 -1.56 .98C-1.2 .96 -1.16 .6 -1.045 .2Z" fill="${c}"/>${strands('M0 -.9Q-.7 -.3 -.86 .9M0 -.9Q-.36 0 -.4 1.04M0 -.9V1.02M0 -.9Q.36 0 .4 1.04M0 -.9Q.7 -.3 .86 .9', .05)}<path d="M-1.02 -.3Q0 -.9 1.02 -.3" fill="none" stroke="${tie}" stroke-width=".11"/>${loose(c, 'M-.5 -.92q-.1 -.14 -.24 -.12')}`
    case 'cartola': return `${bare}${cap('Q1 .56 .7 .7Q.36 .54 0 .72Q-.36 .54 -.7 .7Q-1 .56 -1.045 .2Z')}<path d="M-.86 -.62L-.94 -1.98Q0 -2.16 .94 -1.98L.86 -.62Z" fill="${cap2}"/><path d="M-.88 -.98Q0 -.82 .88 -.98L.86 -.62Q0 -.46 -.86 -.62Z" fill="${tie}"/><path d="M-1.34 -.66Q0 -.94 1.34 -.66Q1.1 -.36 0 -.34Q-1.1 -.36 -1.34 -.66Z" fill="${cap2}"/>`
    default: return `${bare}${cap('Q1 .56 .7 .7Q.36 .54 0 .72Q-.36 .54 -.7 .7Q-1 .56 -1.045 .2Z')}${strands('M.1 -.46Q-.5 -.54 -.9 .06M.1 -.46Q-.36 -.2 -.56 .5M.1 -.46Q0 .1 -.08 .58M.1 -.46Q.46 -.1 .46 .5M.1 -.46Q.7 -.44 .9 .1M.1 -.46Q-.14 -.8 -.52 -.82M.1 -.46Q.3 -.8 .62 -.74', .055)}${shine('M-.7 -.3Q-.4 -.7 0 -.74', .1)}${loose(c, 'M-.06 -1q-.04 -.15 -.2 -.18M.1 -1.02q.02 -.18 .2 -.22M.3 -.97q.1 -.1 .22 -.08')}`
  }
}

/** What goes over a torso seen from behind, inside its outline (`held`) and past it. */
export function torsoBehind({ skin, top: t, legs }: HumanSpec): { held: string; past: string } {
  const dark = '#000'
  if (legs.type === 'bare') return {
    // a gown: bare to the middle of the back, and a bow; a stole hides all that
    held: t.cut?.fur ? '' : `<path d="M-15 -74Q-12 -34 1 -31Q14 -34 17 -74Z" fill="${skin}"/><path d="M1 -66V-42" fill="none" stroke="${dark}" stroke-width="2" opacity=".2"/><path d="M-15 -74Q-12 -34 1 -31Q14 -34 17 -74" fill="none" stroke="${dark}" stroke-width="2.4" opacity=".2"/>`,
    past: t.cut?.fur ? '' : `<g transform="translate(1 -26)"><path d="M0 0C-7 -9 -16 -7 -15 0C-16 7 -7 8 0 0C7 -9 16 -7 15 0C16 7 7 8 0 0Z" fill="${t.color}"/><path d="M0 0C-7 -9 -16 -7 -15 0C-16 7 -7 8 0 0C7 -9 16 -7 15 0C16 7 7 8 0 0Z" fill="${dark}" opacity=".24"/><path d="M-1 2L-8 25M1 2L9 23" fill="none" stroke="${dark}" stroke-width="4" opacity=".3"/><circle r="3.4" fill="${t.color}"/></g>`,
  }
  // a tailcoat: the collar of the shirt, the seam, two buttons and the tails
  return {
    held: `<path d="M-14 -69Q0 -62 15 -69V-75H-14Z" fill="#e9e6da"/><path d="M-20 -66Q0 -55 21 -66" fill="none" stroke="${dark}" stroke-width="3" opacity=".25"/><path d="M0 -58V-10M-22 -20Q0 -14 23 -20" fill="none" stroke="${dark}" stroke-width="2.2" opacity=".26"/>`,
    past: `<path d="M-19 -8L-17 41L-9 36L-2 43L0 -8Z M0 -8L3 43L10 36L18 40L19 -8Z" fill="${t.color}"/><path d="M0 -8L0 40" fill="none" stroke="${dark}" stroke-width="2.6" opacity=".34"/><circle cx="-7" cy="-12" r="2.3" fill="#000" opacity=".45"/><circle cx="8" cy="-12" r="2.3" fill="#000" opacity=".45"/>`,
  }
}
