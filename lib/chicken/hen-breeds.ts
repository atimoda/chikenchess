// More chicken breeds for the Vestiário (look-art.ts): Sedosa (Silkie), Polonesa (Polish), Sebright, Ayam Cemani and Chisograph, plus the Chi art skins.
// Same rig, coordinates and flat folk style (no outlines) as the Caipira, so every part mixes with the other chickens'
// parts and each one shows up in the Vestiário's part tabs. Only colors and shapes: the legs keep the chicken's own.
import type { ChickenArtVariant, ChickenSlot } from './look-art'
import { msg } from '../i18n'
import { chiEstreia, chiValsa } from './gala-skins'
import { asianChic, chigzhel, chiTech, chiridescense, chyGradients } from './chi-skins'

// the chicken's shapes (the same as in look-art.ts; repeated here so this file does not import it back)
export const WING = 'M-34 -124 C -10 -130, 22 -128, 34 -118 C 40 -100, 32 -80, 12 -72 C -10 -66, -36 -74, -44 -92 C -48 -108, -46 -120, -34 -124 Z'
export const TORSO = 'M28 -150 C 56 -140, 66 -106, 52 -80 C 40 -58, -6 -52, -38 -62 C -62 -70, -72 -94, -64 -114 C -56 -128, -36 -126, -16 -122 C 0 -120, 12 -134, 28 -150 Z'
export const TORSO_ROOSTER = 'M30 -154 C 62 -142, 66 -104, 50 -80 C 38 -60, -6 -54, -36 -63 C -58 -71, -66 -94, -60 -112 C -54 -127, -36 -129, -16 -125 C 0 -123, 14 -138, 30 -154 Z'
export const BELLY = 'M-38 -62 C -10 -54, 34 -58, 50 -80 C 44 -66, 20 -56, -8 -56 C -22 -56, -32 -58, -38 -62 Z'
export const NECK = 'M8 -126 C 10 -150, 18 -170, 28 -182 L 54 -180 C 50 -164, 50 -140, 52 -112 C 36 -108, 18 -114, 8 -126 Z'
export const HACKLE = 'M4 -122 C 6 -150, 16 -172, 26 -185 L 56 -183 C 52 -166, 52 -140, 58 -106 C 44 -96, 14 -100, 4 -122 Z'
const HEAD = (fill: string) => `<circle cx="44" cy="-188" r="19" fill="${fill}"></circle>`

// round tufts of down: [x, y, r]
const puffs = (list: number[][], fill: string) => `<g fill="${fill}">` + list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"></circle>`).join('') + '</g>'
// curved strokes (a wisp, a shine): each item is a path
export const strokes = (d: string[], color: string, w: number) => `<path d="${d.join(' ')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"></path>`
// a laced feather: the black edge of a round feather tip, open at the top
const laces = (list: number[][], r: number, color: string, w: number) => strokes(list.map(([x, y]) => `M${x - r} ${y} a ${r} ${r} 0 0 0 ${2 * r} 0`), color, w)
// feather tips in staggered rows, kept inside an ellipse (cx, cy, rx, ry) and out of another one (where the wing covers)
const inEll = (x: number, y: number, e: number[]) => ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2 < 1
function laceGrid(cx: number, cy: number, rx: number, ry: number, step: number, skip?: number[]) {
  const out: number[][] = []
  for (let row = 0, y = cy - ry; y <= cy + ry; row++, y += step * 0.8)
    for (let x = cx - rx + (row % 2) * step / 2; x <= cx + rx; x += step)
      if (inEll(x, y, [cx, cy, rx, ry]) && !(skip && inEll(x, y, skip))) out.push([Math.round(x), Math.round(y)])
  return out
}
// tail feathers fanning out of one point: each an ellipse pointing at its angle (degrees, 0 = forward, -90 = up)
export const fan = (base: [number, number], angles: number[], length: number, width: number, fill: string, edge: string, w: number) => angles.map(a => {
  const r = a * Math.PI / 180, cx = base[0] + Math.cos(r) * length, cy = base[1] + Math.sin(r) * length
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${width}" ry="${length}" transform="rotate(${a - 90} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${fill}" stroke="${edge}" stroke-width="${w}"></ellipse>`
}).join('')

export type HenBreed = { id: string; label: string; cat: 'galinhas' | 'galos'; parts: Record<ChickenSlot, ChickenArtVariant> }

// Sedosa (Silkie): white down like fur, dark mulberry skin, turquoise earlobe, a pompom on the head, slate legs
const SILK = '#f7f3ea', SILK_SHADE = '#e2dacb', SILK_SKIN = '#3d2f4c'
const sedosa: HenBreed = {
  id: 'sedosa', label: msg('Chic Sedosa'), cat: 'galinhas',
  parts: {
    comb: { label: msg('Crista noz'), svg: '<ellipse cx="62" cy="-201" rx="5.5" ry="3.8" fill="#4a2340"></ellipse><circle cx="60" cy="-202" r="1.4" fill="#6b3459"></circle>' },
    face: {
      label: msg('Pompom e rosto escuro'), lid: SILK_SKIN,
      svg: HEAD(SILK) + puffs([[27, -184, 6], [30, -173, 6], [42, -170, 5]], SILK) + '<ellipse cx="54" cy="-189" rx="9" ry="7.5" fill="' + SILK_SKIN + '"></ellipse><ellipse cx="40" cy="-179" rx="4" ry="5.2" fill="#4fc0c9"></ellipse>' +
        puffs([[24, -199, 7], [31, -208, 9], [42, -213, 10], [53, -209, 8], [56, -200, 5]], SILK) + strokes(['M30 -210 q 4 -5 9 -3', 'M42 -216 q 5 -3 9 0', 'M26 -200 q 2 -4 6 -4'], SILK_SHADE, 1.6)
    },
    beak: { label: msg('Bico azulado'), mouth: [66, -188], svg: '<path d="M60 -193 L 73 -188 L 60 -183 Z" fill="#7d8798"></path><path d="M60 -188 L 71 -188" stroke="#5c6474" stroke-width="1" fill="none"></path>' },
    wattle: { label: msg('Barbela amora'), svg: '<path d="M58 -181 C 55 -175, 59 -170, 63 -174 C 64 -177, 62 -181, 58 -181 Z" fill="#4a2340"></path>' },
    neck: { label: msg('Pescoço de plumas'), svg: `<path d="${NECK}" fill="${SILK}"></path>` + puffs([[10, -130, 8], [14, -146, 7], [20, -160, 7], [52, -120, 7], [50, -140, 6]], SILK) + strokes(['M30 -164 q 6 6 2 14', 'M40 -150 q 6 6 2 14', 'M26 -140 q 6 6 2 14'], SILK_SHADE, 1.6) },
    torso: {
      label: msg('Corpo de plumas'),
      svg: `<path d="${TORSO}" fill="${SILK}"></path>` + puffs([[52, -84, 10], [40, -66, 10], [16, -58, 10], [-10, -58, 10], [-34, -64, 10], [-54, -76, 10], [-64, -96, 10], [-60, -116, 9], [56, -110, 10], [44, -136, 9]], SILK) +
        `<path d="${BELLY}" fill="${SILK_SHADE}"></path>` + strokes(['M38 -122 q 8 6 4 14', 'M46 -100 q 8 6 4 14', 'M-56 -92 q 6 8 0 16'], SILK_SHADE, 1.8)
    },
    wing: {
      label: msg('Asa de plumas'), back: '#ddd5c6',
      svg: `<path d="${WING}" fill="#ece5d7"></path><g clip-path="url(#chk-wingClip)">` + strokes(['M-30 -100 q 4 10 -2 20', 'M-14 -102 q 4 10 -2 22', 'M2 -104 q 4 10 -2 24', 'M18 -106 q 4 10 -2 22', 'M-24 -116 q 10 4 20 0', 'M2 -118 q 10 4 20 0'], '#cfc4b0', 2) + '</g>'
    },
    tail: { label: msg('Cauda pompom'), swing: 0.6, svg: puffs([[-54, -104, 10], [-60, -124, 12], [-72, -112, 11], [-68, -136, 10], [-80, -126, 9]], SILK) + puffs([[-74, -118, 4], [-64, -128, 4]], SILK_SHADE) },
    legs: { label: msg('Pernas ardósia'), front: { drum: '#ece6da', shank: '#5c6474' }, back: { drum: '#d8d0c1', shank: '#474e5c' } }
  }
}

// Polonesa (Polish): glossy black with a big white crest over the head, V-comb and white earlobe
const POL = '#1b1c22', POL_SHEEN = '#355249', CREST = '#f5f2ea', CREST_SHADE = '#d6cfc1'
const polonesa: HenBreed = {
  id: 'polonesa', label: msg('Chic Polonesa'), cat: 'galinhas',
  parts: {
    comb: { label: msg('Crista em V'), svg: '<path d="M60 -198 L 63 -207 L 66 -200 L 70 -206 L 70 -197 Z" fill="#d8323a"></path>' },
    face: {
      label: msg('Topete branco'), lid: POL,
      svg: HEAD(POL) + '<ellipse cx="39" cy="-178" rx="4" ry="4.6" fill="#f2efe6"></ellipse>' +
        '<ellipse cx="40" cy="-208" rx="24" ry="15" fill="' + CREST + '"></ellipse>' +
        fan([40, -206], [-170, -150, -125, -100, -75, -50, -25], 16, 5.5, CREST, 'none', 0) +
        strokes(['M24 -206 q 8 -8 16 -6', 'M34 -214 q 8 -6 16 -2', 'M30 -200 q 10 -4 20 0', 'M44 -204 q 8 -2 14 4'], CREST_SHADE, 1.6)
    },
    beak: { label: msg('Bico chifre'), mouth: [68, -188], svg: '<path d="M60 -194 C 67 -194, 74 -191, 76 -187 C 70 -186, 65 -184, 60 -182 Z" fill="#3c3a40"></path><path d="M69 -192 C 73 -190, 75 -189, 76 -187 C 73 -187, 71 -187, 69 -187 Z" fill="#6a6670"></path>' },
    wattle: { label: msg('Barbela vermelha pequena'), svg: '<path d="M57 -181 C 54 -174, 58 -169, 62 -172 C 64 -176, 62 -180, 57 -181 Z" fill="#d8323a"></path>' },
    neck: { label: msg('Pescoço preto brilhante'), svg: `<path d="${NECK}" fill="${POL}"></path>` + strokes(['M30 -170 q -6 18 -4 36', 'M42 -168 q -4 20 0 44', 'M20 -150 q -4 12 -2 22'], POL_SHEEN, 2) },
    torso: { label: msg('Corpo preto brilhante'), svg: `<path d="${TORSO}" fill="${POL}"></path><path d="${BELLY}" fill="#111217"></path>` + strokes(['M36 -138 q 18 14 14 42', 'M-60 -108 q 8 -10 24 -12'], POL_SHEEN, 2.2) },
    wing: {
      label: msg('Asa preta brilhante'), back: '#111217',
      svg: `<path d="${WING}" fill="#23252d"></path><g clip-path="url(#chk-wingClip)">` + strokes(['M-30 -92 L -34 -76', 'M-16 -91 L -18 -72', 'M-2 -91 L -2 -70', 'M12 -93 L 14 -72', 'M24 -97 L 28 -78', 'M-40 -104 C -14 -98, 14 -100, 36 -110'], POL_SHEEN, 2) + '</g>'
    },
    tail: { label: msg('Cauda preta erguida'), swing: 1, svg: '<path d="M-52 -96 C -70 -104, -84 -118, -92 -132 C -98 -142, -90 -150, -82 -142 C -88 -156, -80 -166, -70 -156 C -72 -170, -60 -172, -56 -160 C -54 -150, -56 -136, -50 -120 Z" fill="' + POL + '"></path>' + strokes(['M-58 -120 q -10 -16 -12 -32', 'M-62 -108 q -16 -10 -24 -26'], POL_SHEEN, 1.8) },
    legs: { label: msg('Pernas azul-ardósia'), front: { drum: POL, shank: '#5b6576' }, back: { drum: '#111217', shank: '#485160' } }
  }
}

// Sebright: a golden bantam, every feather laced in black, with a rose comb and a hen's tail
const GOLD = '#e9b23c', GOLD_DEEP = '#cf9526', LACE = '#2b2118', ROSE = '#d8323a'
const sebright: HenBreed = {
  id: 'sebright', label: msg('Chic Sebright'), cat: 'galinhas',
  parts: {
    comb: { label: msg('Crista rosa'), svg: '<path d="M62 -200 C 63 -208, 57 -211, 53 -208 C 51 -213, 45 -213, 43 -209 C 41 -213, 34 -212, 33 -207 L 18 -213 L 30 -200 C 40 -197, 54 -196, 62 -200 Z" fill="' + ROSE + '"></path>' + puffs([[40, -205, 1.4], [47, -206, 1.4], [54, -205, 1.4], [50, -201, 1.2], [43, -201, 1.2]], '#ad2430') },
    face: { label: msg('Cabeça dourada rendada'), lid: ROSE, svg: HEAD(GOLD) + '<path d="M46 -199 C 55 -201, 62 -195, 61 -186 C 60 -178, 53 -174, 46 -177 C 42 -183, 42 -193, 46 -199 Z" fill="' + ROSE + '"></path><ellipse cx="41" cy="-177" rx="4" ry="5" fill="#b23a55"></ellipse>' },
    beak: { label: msg('Bico escuro'), mouth: [67, -188], svg: '<path d="M60 -194 L 75 -188 L 60 -182 Z" fill="#5a4a40"></path><path d="M60 -188 L 73 -188" stroke="#3d322b" stroke-width="1" fill="none"></path>' },
    wattle: { label: msg('Barbela redonda vermelha'), svg: '<path d="M57 -180 C 52 -170, 58 -162, 64 -168 C 66 -174, 63 -180, 57 -180 Z" fill="' + ROSE + '"></path>' },
    neck: { label: msg('Pescoço rendado'), svg: `<path d="${NECK}" fill="${GOLD}"></path>` + laces([[38, -166], [30, -150], [44, -150], [24, -134], [38, -134], [32, -120], [46, -120]], 5, LACE, 1.8) },
    torso: { label: msg('Corpo rendado'), svg: `<path d="${TORSO}" fill="${GOLD}"></path><path d="${BELLY}" fill="${GOLD_DEEP}"></path>` + laces(laceGrid(-6, -92, 54, 26, 15, [-4, -98, 46, 30]), 5, LACE, 1.8) },
    wing: { label: msg('Asa rendada'), back: '#c78f22', svg: `<path d="${WING}" fill="#f3c457"></path><g clip-path="url(#chk-wingClip)">` + laces(laceGrid(-4, -100, 44, 30, 15), 5.5, LACE, 2) + '</g>' },
    tail: { label: msg('Cauda de leque rendada'), swing: 1, svg: fan([-50, -110], [-98, -118, -138, -158], 20, 8, GOLD, LACE, 2.2) + '<path d="M-50 -118 C -62 -112, -70 -104, -60 -94 L -40 -92 Z" fill="' + GOLD + '"></path>' },
    legs: { label: msg('Pernas azuladas'), front: { drum: GOLD_DEEP, shank: '#6c7b90' }, back: { drum: '#a8761c', shank: '#56647a' } }
  }
}

// Ayam Cemani: black all over, comb, face, beak and legs too, with a green and purple shine (a rooster)
const CEM = '#141418', CEM_2 = '#202027', CEM_GREEN = '#2f5d4a', CEM_PURPLE = '#4d3c6e'
const cemani: HenBreed = {
  id: 'cemani', label: msg('Ayam Cemani'), cat: 'galos',
  parts: {
    comb: { label: msg('Crista preta'), svg: '<path d="M22 -197 C 18 -212, 26 -222, 32 -210 C 30 -230, 44 -234, 45 -214 C 47 -234, 62 -232, 58 -212 C 66 -228, 79 -220, 69 -203 C 60 -197, 34 -194, 22 -197 Z" fill="' + CEM_2 + '"></path>' + strokes(['M33 -214 q 2 -8 6 -12', 'M48 -216 q 2 -8 6 -10'], '#3a3a44', 1.6) },
    face: { label: msg('Rosto preto'), lid: CEM, svg: HEAD(CEM) + '<path d="M44 -199 C 54 -202, 63 -196, 62 -186 C 61 -176, 52 -172, 45 -176 C 41 -182, 40 -192, 44 -199 Z" fill="' + CEM_2 + '"></path><ellipse cx="40" cy="-176" rx="4.2" ry="5.4" fill="' + CEM_2 + '"></ellipse>' },
    beak: { label: msg('Bico preto'), mouth: [69, -188], svg: '<path d="M60 -195 C 68 -195, 76 -191, 77 -186 C 71 -186, 65 -184, 60 -182 Z" fill="' + CEM_2 + '"></path><path d="M62 -192 C 68 -192, 72 -190, 74 -188" stroke="#3a3a44" stroke-width="1.2" fill="none"></path>' },
    wattle: { label: msg('Barbela preta longa'), svg: '<path d="M54 -179 C 49 -166, 51 -152, 58 -150 C 64 -152, 64 -166, 61 -180 Z" fill="' + CEM + '"></path><path d="M57 -179 C 53 -166, 56 -154, 62 -153 C 67 -156, 66 -168, 63 -180 Z" fill="' + CEM_2 + '"></path>' },
    neck: { label: msg('Gola preta furta-cor'), svg: `<path d="${HACKLE}" fill="${CEM}"></path>` + strokes(['M30 -166 L 24 -128', 'M46 -164 L 46 -118'], CEM_GREEN, 2.2) + strokes(['M38 -168 L 34 -122', 'M53 -150 L 54 -116'], CEM_PURPLE, 2) + '<path d="M6 -118 l -7 12 l 12 -6 Z M18 -108 l -4 13 l 10 -9 Z M34 -104 l 0 13 l 7 -11 Z M48 -104 l 4 12 l 3 -13 Z" fill="' + CEM + '"></path>' },
    torso: { label: msg('Corpo preto furta-cor'), svg: `<path d="${TORSO_ROOSTER}" fill="${CEM}"></path><path d="${BELLY}" fill="#0c0c0f"></path>` + strokes(['M40 -142 q 18 18 8 52'], CEM_GREEN, 2.4) + strokes(['M-56 -110 q 10 -12 28 -12'], CEM_PURPLE, 2.2) },
    wing: {
      label: msg('Asa preta furta-cor'), back: '#0c0c0f',
      svg: `<path d="${WING}" fill="${CEM_2}"></path><g clip-path="url(#chk-wingClip)">` + strokes(['M-30 -92 L -34 -76', 'M-2 -91 L -2 -70', 'M24 -97 L 28 -78'], CEM_GREEN, 2) + strokes(['M-16 -91 L -18 -72', 'M12 -93 L 14 -72'], CEM_PURPLE, 2) + '</g>'
    },
    tail: {
      label: msg('Foices pretas'), swing: 0.6,
      svg: '<path d="M-48 -112 C -60 -168, -92 -184, -106 -158 C -100 -172, -76 -164, -60 -104 Z" fill="' + CEM + '"></path>' +
        '<path d="M-50 -104 C -70 -150, -100 -150, -108 -120 C -98 -138, -76 -130, -58 -96 Z" fill="' + CEM_2 + '"></path>' +
        '<path d="M-52 -98 C -70 -120, -96 -112, -104 -88 C -92 -104, -74 -98, -56 -90 Z" fill="' + CEM + '"></path>' +
        strokes(['M-54 -112 C -64 -152, -86 -170, -100 -162'], CEM_GREEN, 1.8) + strokes(['M-56 -104 C -72 -136, -92 -140, -104 -126'], CEM_PURPLE, 1.6) +
        '<path d="M-40 -128 C -60 -124, -66 -108, -58 -96 L -36 -100 Z" fill="' + CEM + '"></path>'
    },
    legs: { label: msg('Pernas pretas'), front: { drum: CEM, shank: '#26262e' }, back: { drum: '#0c0c0f', shank: '#1a1a20' } }
  }
}

// Risograph (3-ink screenprint reinterpretation of the Caipira): Sunflower Yellow, Fluorescent Pink and Federal Blue
// on warm uncoated paper cream, with overprint secondaries (coral-orange, teal-green, indigo-violet), 45° halftone dot
// screens and subtle plate misregistration. Every path is self-contained (no external clipPath/pattern defs), so it
// renders identically in the live rig, Vestiário thumbnails and standalone head avatars.
const RISO_PAPER = '#fbf4e4', RISO_YELLOW = '#ffd919', RISO_PINK = '#ff48b0', RISO_BLUE = '#0078bf'
const RISO_ORANGE = '#ff5c39', RISO_TEAL = '#00a878', RISO_VIOLET = '#38237a', RISO_INK = '#1e1654'
const RISO_COMB = 'M28 -200 C 26 -214, 34 -220, 38 -208 C 38 -224, 50 -226, 50 -210 C 54 -222, 66 -218, 60 -202 Z'
const RISO_BEAK = 'M60 -194 L 76 -188 L 60 -182 Z'
const RISO_WATTLE = 'M57 -180 C 52 -170, 58 -162, 64 -168 C 66 -174, 63 -180, 57 -180 Z'
const RISO_TAIL = 'M-52 -96 C -70 -104, -84 -118, -92 -132 C -98 -142, -90 -150, -82 -142 C -88 -156, -80 -166, -70 -156 C -72 -170, -60 -172, -56 -160 C -54 -150, -56 -136, -50 -120 Z'
// Lower wing flight-feather band and yellow+pink overprint seam matched analytically to the WING cubic beziers
const RISO_WING_LOW = 'M-45.9 -104.4 C -22 -96, 10 -94, 35.2 -99.0 C 32.9 -87.5, 25 -77.2, 12 -72 C -10 -66, -36 -74, -44 -92 C -45.1 -96.5, -45.8 -100.6, -45.9 -104.4 Z'
const RISO_WING_OVER = 'M-45.9 -104.4 C -22 -96, 10 -94, 35.2 -99.0 C 34.4 -95.8, 33.4 -92.8, 32.3 -90.3 C 8 -86, -22 -88, -45.0 -96.7 C -45.5 -99.3, -45.7 -101.8, -45.9 -104.4 Z'
const plate = (dx: number, dy: number, inner: string) => `<g transform="translate(${dx} ${dy})">${inner}</g>`
const chev = (pts: number[][], fill: string) => `<g fill="${fill}">` + pts.map(([x, y]) => `<path d="M${x} ${y} l3.2 5.2 l3.2 -5.2 l-3.2 2 Z"></path>`).join('') + '</g>'
// rotated Risograph halftone dot screen clipped to an ellipse, tapering dot radius along (gx, gy)
function risoHalftone(ell: [number, number, number, number], step: number, deg: number, rMin: number, rMax: number, grad: [number, number], fill: string, skip?: [number, number, number, number]) {
  const [cx, cy, rx, ry] = ell, a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a)
  const span = Math.ceil(Math.hypot(rx, ry) / step) + 1
  const dots: string[] = []
  for (let i = -span; i <= span; i++) {
    for (let j = -span; j <= span; j++) {
      const lx = i * step, ly = j * step
      const x = cx + lx * ca - ly * sa, y = cy + lx * sa + ly * ca
      if (!inEll(x, y, ell) || (skip && inEll(x, y, skip))) continue
      const proj = ((x - cx) / rx * grad[0] + (y - cy) / ry * grad[1] + 1) * 0.5
      const t = Math.max(0, Math.min(1, proj))
      const r = rMin + (rMax - rMin) * t
      if (r < 0.75) continue
      dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"></circle>`)
    }
  }
  return `<g fill="${fill}">${dots.join('')}</g>`
}

const riso: HenBreed = {
  id: 'riso', label: msg('Chisograph'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista chisograph'),
      svg: plate(-2.2, 1.4, `<path d="${RISO_COMB}" fill="${RISO_BLUE}"></path>`) +
        `<path d="${RISO_COMB}" fill="${RISO_PINK}"></path>` +
        `<path d="M31 -204 C 31 -211, 35 -215, 38 -207 C 39 -219, 48 -221, 49 -209 C 53 -217, 62 -215, 58 -204 C 49 -207, 39 -207, 31 -204 Z" fill="${RISO_ORANGE}"></path>` +
        `<path d="M30 -201 C 39 -204, 51 -204, 58 -201 C 50 -199, 39 -199, 30 -201 Z" fill="${RISO_VIOLET}"></path>` +
        puffs([[33, -212, 1.1], [44, -218, 1.3], [56, -214, 1.2]], RISO_PAPER)
    },
    face: {
      label: msg('Rosto chisograph'), lid: RISO_YELLOW, eye: RISO_PAPER, pupil: RISO_INK,
      // Blue plate shifted back-left on the crown/nape only (never slicing across the yellow throat seam)
      svg: `<path d="M24 -179 C 20 -193, 29 -208, 43 -208 C 52 -208, 59 -202, 62 -194 C 55 -202, 43 -204, 33 -198 C 27 -194, 24 -187, 24 -179 Z" fill="${RISO_BLUE}"></path>` +
        HEAD(RISO_YELLOW) +
        `<path d="M34 -202 C 43 -207, 54 -205, 59 -197 C 53 -202, 43 -203, 34 -202 Z" fill="${RISO_PAPER}"></path>` +
        risoHalftone([44, -188, 17, 17], 3.8, 45, 0.2, 1.15, [-0.95, 0.3], RISO_TEAL, [50, -190, 12.5, 11.5]) +
        `<circle cx="38" cy="-182" r="4.8" fill="${RISO_PINK}"></circle>` +
        `<circle cx="39.3" cy="-181.2" r="3.0" fill="${RISO_ORANGE}"></circle>` +
        `<circle cx="37.4" cy="-182.6" r="1.6" fill="${RISO_PAPER}"></circle>` +
        puffs([[32.5, -177.5, 1.0], [31.5, -183, 0.9]], RISO_PINK)
    },
    beak: {
      label: msg('Bico chisograph'), mouth: [68, -188],
      svg: plate(1.5, 1.5, `<path d="${RISO_BEAK}" fill="${RISO_PINK}"></path>`) +
        `<path d="${RISO_BEAK}" fill="${RISO_ORANGE}"></path>` +
        `<path d="M60 -194 L 74 -188.5 L 60 -189 Z" fill="${RISO_YELLOW}"></path>` +
        `<path d="M61 -192.5 L 70 -189.3" stroke="${RISO_PAPER}" stroke-width="1.3" stroke-linecap="round" fill="none"></path>` +
        `<path d="M60 -187.8 L 73 -188" stroke="${RISO_VIOLET}" stroke-width="1.2" stroke-linecap="round" fill="none"></path>`
    },
    wattle: {
      label: msg('Barbela chisograph'),
      svg: plate(-1.8, 1.4, `<path d="${RISO_WATTLE}" fill="${RISO_BLUE}"></path>`) +
        `<path d="${RISO_WATTLE}" fill="${RISO_PINK}"></path>` +
        `<path d="M58 -178 C 55 -172, 59 -166, 63 -170 C 64 -174, 62 -178, 58 -178 Z" fill="${RISO_ORANGE}"></path>` +
        `<circle cx="60.5" cy="-174.5" r="1.3" fill="${RISO_PAPER}"></circle>`
    },
    neck: {
      label: msg('Pescoço chisograph'),
      // Blue plate offset along the nape only, stopping cleanly above the torso join
      svg: `<path d="M5.5 -126 C 7.5 -150, 15.5 -170, 25.5 -182 L 32 -181 C 22 -168, 15 -148, 14 -124 Z" fill="${RISO_BLUE}"></path>` +
        `<path d="${NECK}" fill="${RISO_YELLOW}"></path>` +
        `<path d="M8 -126 C 10 -150, 18 -170, 28 -182 L 34 -181 C 25 -168, 18.5 -148, 17 -122 C 13 -123, 10 -124, 8 -126 Z" fill="${RISO_TEAL}"></path>` +
        risoHalftone([28, -146, 16, 24], 4.2, 45, 0.2, 1.15, [-0.95, 0.25], RISO_BLUE, [42, -150, 15, 22]) +
        chev([[34, -160], [42, -146], [30, -144], [44, -128]], RISO_PINK) +
        chev([[35.4, -158.9], [43.4, -144.9], [31.4, -142.9], [45.4, -126.9]], RISO_ORANGE) +
        chev([[40, -168], [38, -136], [28, -128]], RISO_PAPER)
    },
    torso: {
      label: msg('Corpo chisograph'),
      svg: plate(-3.0, 2.2, `<path d="${TORSO}" fill="${RISO_PINK}"></path>`) +
        `<path d="${TORSO}" fill="${RISO_YELLOW}"></path>` +
        `<path d="${BELLY}" fill="${RISO_TEAL}"></path>` +
        `<path d="M-34 -61 C -8 -55, 32 -59, 46 -76 C 36 -63, 12 -57, -14 -57 C -23 -57, -29 -59, -34 -61 Z" fill="${RISO_BLUE}"></path>` +
        risoHalftone([-6, -86, 54, 28], 4.6, 45, 0.2, 1.5, [-0.35, 0.95], RISO_BLUE, [14, -118, 34, 24]) +
        `<path d="M-56 -116 C -42 -124, -24 -122, -12 -119 C -26 -120, -42 -121, -56 -116 Z" fill="${RISO_PAPER}"></path>` +
        chev([[40, -122], [36, -108], [46, -98], [30, -96]], RISO_PINK) +
        chev([[41.4, -120.9], [37.4, -106.9], [47.4, -96.9], [31.4, -94.9]], RISO_ORANGE) +
        chev([[44, -110], [40, -90]], RISO_PAPER) +
        puffs([[49, -128, 1.2], [52, -114, 1.1], [48, -86, 1.1], [-55, -102, 1.2]], RISO_PAPER)
    },
    wing: {
      label: msg('Asa chisograph'), back: RISO_TEAL,
      backSvg: plate(-2.2, 2.0, `<path d="${WING}" fill="${RISO_BLUE}"></path>`) +
        `<path d="${WING}" fill="${RISO_TEAL}"></path>` +
        `<path d="${RISO_WING_LOW}" fill="${RISO_VIOLET}"></path>`,
      svg: plate(-2.6, 2.4, `<path d="${WING}" fill="${RISO_BLUE}"></path>`) +
        `<path d="${WING}" fill="${RISO_PAPER}"></path>` +
        `<path d="M-34 -124 C -10 -130, 22 -128, 34 -118 C 36.2 -111, 36.6 -104, 35.2 -99 C 10 -94, -22 -96, -45.9 -104.4 C -46.8 -113, -44 -120.8, -34 -124 Z" fill="${RISO_YELLOW}" opacity="0.52"></path>` +
        `<path d="${RISO_WING_LOW}" fill="${RISO_PINK}"></path>` +
        `<path d="${RISO_WING_OVER}" fill="${RISO_ORANGE}"></path>` +
        risoHalftone([-6, -82, 34, 12], 4.2, 45, 0.2, 1.25, [0.05, 1], RISO_VIOLET) +
        strokes(['M-30 -91 L -33 -81', 'M-16 -90 L -18 -75', 'M-2 -89 L -2 -73', 'M12 -91 L 13.5 -76', 'M23 -93 L 24.5 -83'], RISO_BLUE, 3.0) +
        strokes(['M-23 -90 L -25.5 -78', 'M-9 -89 L -10 -74', 'M5 -90 L 6 -74', 'M17.5 -92 L 19 -79'], RISO_PAPER, 1.8) +
        `<path d="M-43 -103 C -20 -95, 10 -93, 33 -98" stroke="${RISO_PAPER}" stroke-width="2.2" stroke-linecap="round" fill="none"></path>` +
        puffs([[-24.5, -106.8, 2.4], [-10.5, -104.8, 2.4], [3.5, -104.8, 2.4], [17.5, -107.8, 2.4]], RISO_BLUE) +
        puffs([[-26, -108, 2.8], [-12, -106, 2.8], [2, -106, 2.8], [16, -109, 2.8]], RISO_PINK) +
        puffs([[-26.7, -108.7, 1.0], [-12.7, -106.7, 1.0], [1.3, -106.7, 1.0], [15.3, -109.7, 1.0]], RISO_PAPER)
    },
    tail: {
      label: msg('Cauda chisograph'), swing: 1,
      svg: plate(-3.0, 2.2, `<path d="${RISO_TAIL}" fill="${RISO_BLUE}"></path>`) +
        `<path d="${RISO_TAIL}" fill="${RISO_PINK}"></path>` +
        `<path d="M-54 -102 C -68 -108, -80 -120, -87 -132 C -78 -128, -68 -120, -54 -108 Z M-54 -110 C -66 -124, -76 -138, -81 -150 C -72 -144, -64 -132, -52 -114 Z M-52 -116 C -60 -134, -66 -148, -66 -160 C -60 -152, -56 -138, -50 -120 Z" fill="${RISO_ORANGE}"></path>` +
        strokes(['M-56 -110 L -82 -136', 'M-56 -116 L -74 -150', 'M-54 -120 L -62 -156'], RISO_VIOLET, 1.8) +
        puffs([[-86, -138, 1.4], [-77, -154, 1.4], [-64, -162, 1.3], [-76, -134, 1.1], [-68, -144, 1.1], [-60, -148, 1.0]], RISO_PAPER) +
        puffs([[-82, -126, 1.4], [-72, -122, 1.3], [-78, -142, 1.3], [-66, -136, 1.2]], RISO_BLUE) +
        `<path d="M-50 -118 C -62 -112, -70 -104, -60 -94 L -40 -92 Z" fill="${RISO_YELLOW}"></path>` +
        `<path d="M-50 -118 C -60 -112, -66 -105, -60 -96 C -59 -104, -55 -111, -48 -116 Z" fill="${RISO_TEAL}"></path>`
    },
    legs: {
      label: msg('Pernas chisograph'),
      front: { drum: RISO_YELLOW, shank: RISO_PINK },
      back: { drum: RISO_TEAL, shank: RISO_BLUE }
    }
  }
}

export const HEN_BREEDS: HenBreed[] = [sedosa, polonesa, sebright, cemani, riso, chiTech, chiridescense, chyGradients, asianChic, chigzhel, chiEstreia, chiValsa]
