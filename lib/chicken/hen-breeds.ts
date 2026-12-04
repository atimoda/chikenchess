// More chicken breeds for the Vestiário (look-art.ts): Sedosa (Silkie), Polonesa (Polish), Sebright and Ayam Cemani.
// Same rig, coordinates and flat folk style (no outlines) as the Caipira, so every part mixes with the other chickens'
// parts and each one shows up in the Vestiário's part tabs. Only colors and shapes: the legs keep the chicken's own.
import type { ChickenArtVariant, ChickenSlot } from './look-art'
import { msg } from '../i18n'

// the chicken's shapes (the same as in look-art.ts; repeated here so this file does not import it back)
const WING = 'M-34 -124 C -10 -130, 22 -128, 34 -118 C 40 -100, 32 -80, 12 -72 C -10 -66, -36 -74, -44 -92 C -48 -108, -46 -120, -34 -124 Z'
const TORSO = 'M28 -150 C 56 -140, 66 -106, 52 -80 C 40 -58, -6 -52, -38 -62 C -62 -70, -72 -94, -64 -114 C -56 -128, -36 -126, -16 -122 C 0 -120, 12 -134, 28 -150 Z'
const TORSO_ROOSTER = 'M30 -154 C 62 -142, 66 -104, 50 -80 C 38 -60, -6 -54, -36 -63 C -58 -71, -66 -94, -60 -112 C -54 -127, -36 -129, -16 -125 C 0 -123, 14 -138, 30 -154 Z'
const BELLY = 'M-38 -62 C -10 -54, 34 -58, 50 -80 C 44 -66, 20 -56, -8 -56 C -22 -56, -32 -58, -38 -62 Z'
const NECK = 'M8 -126 C 10 -150, 18 -170, 28 -182 L 54 -180 C 50 -164, 50 -140, 52 -112 C 36 -108, 18 -114, 8 -126 Z'
const HACKLE = 'M4 -122 C 6 -150, 16 -172, 26 -185 L 56 -183 C 52 -166, 52 -140, 58 -106 C 44 -96, 14 -100, 4 -122 Z'
const HEAD = (fill: string) => `<circle cx="44" cy="-188" r="19" fill="${fill}"></circle>`

// round tufts of down: [x, y, r]
const puffs = (list: number[][], fill: string) => `<g fill="${fill}">` + list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"></circle>`).join('') + '</g>'
// curved strokes (a wisp, a shine): each item is a path
const strokes = (d: string[], color: string, w: number) => `<path d="${d.join(' ')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"></path>`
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
const fan = (base: [number, number], angles: number[], length: number, width: number, fill: string, edge: string, w: number) => angles.map(a => {
  const r = a * Math.PI / 180, cx = base[0] + Math.cos(r) * length, cy = base[1] + Math.sin(r) * length
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${width}" ry="${length}" transform="rotate(${a - 90} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${fill}" stroke="${edge}" stroke-width="${w}"></ellipse>`
}).join('')

export type HenBreed = { id: string; label: string; cat: 'galinhas' | 'galos'; parts: Record<ChickenSlot, ChickenArtVariant> }

// Sedosa (Silkie): white down like fur, dark mulberry skin, turquoise earlobe, a pompom on the head, slate legs
const SILK = '#f7f3ea', SILK_SHADE = '#e2dacb', SILK_SKIN = '#3d2f4c'
const sedosa: HenBreed = {
  id: 'sedosa', label: msg('Sedosa'), cat: 'galinhas',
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
  id: 'polonesa', label: msg('Polonesa'), cat: 'galinhas',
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
  id: 'sebright', label: msg('Sebright'), cat: 'galinhas',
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

export const HEN_BREEDS: HenBreed[] = [sedosa, polonesa, sebright, cemani]
