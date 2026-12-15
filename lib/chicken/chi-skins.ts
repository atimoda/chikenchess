// Art skins on Chi's rig. Each part also has to work by itself (avatars, individual
// feathers and the two wing layers), so any paint servers travel with that part.
import { msg } from '../i18n'
import type { HenBreed } from './hen-breeds'

const path = (fill: string, d: string) => `<path fill="${fill}" d="${d}"/>`
const line = (color: string, width: number, d: string) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
const dot = (fill: string, x: number, y: number, r: number) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`

// Chi Tech: ceramic shells over a dark flexible core. Leaf veins double as traces.
const jade = '#07554d', deep = '#073637', mint = '#54e5a0', lime = '#cdff53'
const shell = '#f5f6d9', shade = '#9fcab2', gold = '#ffad45'
const bud = (x: number, y: number, r: number) =>
  dot(deep, x, y, r) + dot(lime, x, y, r * 0.63) + dot('#ffffde', x - r * 0.15, y - r * 0.15, r * 0.29)
const techWing = 'M34 -116 C22 -131 -25 -132 -43 -114 Q-50 -105 -43 -91 C-30 -70 -3 -65 17 -76 Q40 -89 34 -116Z'
export const chiTech: HenBreed = {
  id: 'chi-tech', label: msg('Chi Tech'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista Chi Tech'),
      svg: path(jade, 'M41 -201 Q20 -201 19 -220 Q39 -220 41 -201 M43 -202 Q51 -223 67 -219 Q64 -201 43 -202') +
        path(mint, 'M44 -201 Q30 -215 41 -230 Q56 -217 44 -201') +
        line(lime, 1.9, 'M28 -214 L41 -202 L42 -220 M44 -201 L58 -213') + bud(42, -220, 3.4)
    },
    face: {
      label: msg('Rosto Chi Tech'), lid: deep, eye: lime, pupil: deep,
      svg: dot(shade, 44, -188, 19.5) + dot(shell, 45, -189.5, 18.5) +
        path(deep, 'M33 -188 C34 -199 51 -204 59 -197 Q65 -190 59 -183 Q53 -179 45 -182 L38 -180 Q31 -181 33 -188Z') +
        line(mint, 1.5, 'M31 -193 L36 -193 L41 -188 L44 -188') + bud(35, -182, 5.4) +
        line('#ffffff', 1.8, 'M32 -201 Q38 -206 46 -205')
    },
    beak: {
      label: msg('Bico Chi Tech'), mouth: [68, -188],
      svg: path('#c86629', 'M60 -194 Q71 -194 77 -187 L60 -181Z') +
        path(gold, 'M60 -194 Q71 -194 77 -187 L60 -188Z') + line('#fff3ac', 1.4, 'M63 -192 L70 -190')
    },
    wattle: {
      label: msg('Barbela Chi Tech'),
      svg: path(jade, 'M58 -181 Q51 -169 62 -162 Q70 -176 58 -181') + bud(60, -172, 4.1)
    },
    neck: {
      label: msg('Pescoço Chi Tech'),
      svg: path(deep, 'M27 -183 Q12 -160 7 -124 Q23 -106 53 -110 Q49 -148 54 -180Z') +
        path(shade, 'M28 -183 Q11 -161 7 -124 L15 -117 Q15 -146 36 -174Z') +
        path(shell, 'M29 -182 Q15 -158 14 -138 Q24 -145 34 -174Z M51 -169 Q35 -151 35 -128 Q38 -115 53 -110 Q49 -149 54 -179Z') +
        line(mint, 2, 'M39 -171 Q29 -152 26 -133 M30 -149 L25 -155') +
        bud(26, -133, 4.3) + bud(25, -155, 3) +
        path('#48b67d', 'M32 -139 Q30 -154 43 -160 Q43 -146 32 -139')
    },
    torso: {
      label: msg('Corpo Chi Tech'),
      svg: path(deep, 'M28 -150 C62 -138 69 -93 45 -73 C24 -53 -30 -50 -54 -72 Q-76 -93 -63 -117 Q-56 -131 -17 -123 Q3 -117 28 -150Z') +
        path(shade, 'M-61 -118 Q-53 -130 -19 -122 Q7 -115 28 -150 C62 -138 69 -93 45 -73 Q20 -53 -24 -60 C14 -63 39 -83 33 -109 Q-35 -132 -64 -99Z') +
        path(shell, 'M43 -132 C64 -108 58 -78 22 -69 Q41 -83 39 -105Z M-60 -117 Q-43 -128 -15 -119 Q-38 -120 -62 -105Z') +
        line(mint, 2, 'M-57 -105 Q-58 -78 -28 -70 L-14 -70 L-8 -64 L9 -64') +
        bud(9, -64, 3.2) + bud(47, -96, 5.6)
    },
    wing: {
      label: msg('Asa Chi Tech'), back: jade,
      backSvg: path(deep, techWing) + path(jade, 'M-43 -103 Q-6 -121 28 -111 Q0 -67 -43 -103'),
      svg: path(deep, techWing) +
        path(jade, 'M29 -114 Q18 -72 -25 -81 Q-43 -88 -43 -107 Q-15 -125 29 -114') +
        path(shade, 'M30 -113 Q8 -118 -8 -102 Q-26 -82 -45 -94 Q-51 -116 -26 -123 Q12 -135 30 -113') +
        path(shell, 'M30 -115 Q10 -122 -11 -106 Q-29 -92 -46 -99 Q-48 -117 -25 -124 Q11 -134 30 -115') +
        path(mint, 'M-36 -110 Q-27 -125 -6 -119 Q-14 -106 -36 -110') +
        line(jade, 1.7, 'M-39 -107 Q-23 -116 -15 -116') +
        line(lime, 2, 'M12 -104 Q-1 -87 -30 -91 M-9 -92 L-16 -99 M-3 -94 L-4 -84 L-10 -80') +
        bud(-30, -91, 3.4) + bud(-16, -99, 3.2) + bud(-10, -80, 3.3) +
        dot(shell, 14, -105, 13) + bud(14, -105, 10.6) +
        path(jade, 'M11 -101 Q8 -109 19 -110 Q20 -101 11 -101') + line(lime, 1.2, 'M10 -100 L15 -105')
    },
    tail: {
      label: msg('Cauda Chi Tech'), swing: 1,
      svg: path(jade, 'M-51 -104 Q-101 -104 -106 -141 Q-71 -144 -51 -104 M-51 -108 Q-86 -151 -57 -175 Q-37 -154 -51 -108') +
        path(mint, 'M-53 -111 Q-91 -128 -91 -164 Q-54 -159 -53 -111') +
        path('#26a678', 'M-53 -111 Q-91 -128 -91 -164 Q-76 -135 -53 -111') +
        line(lime, 2.2, 'M-93 -132 L-56 -109 L-82 -153 M-58 -119 L-57 -160 M-70 -136 L-69 -146 M-70 -136 L-80 -137') +
        bud(-93, -132, 4) + bud(-57, -160, 4) + bud(-82, -153, 4.5) +
        path(shell, 'M-49 -97 Q-73 -107 -78 -126 Q-67 -124 -60 -118 Q-61 -129 -53 -140 Q-42 -124 -49 -97')
    },
    legs: {
      label: msg('Pernas Chi Tech'),
      front: { drum: jade, shank: '#45da96' }, back: { drum: deep, shank: '#219574' }
    }
  }
}

// Chiridescense: bands of reflected light bend across overlapping, pearly feathers.
// Separate gradients for each surface keep the highlights when just that piece is worn.
const pearl = ['#7566ef', '#5fe6ff', '#bcfff3', '#fffbc8', '#ffa9ed', '#a784ff', '#6869ea', '#76faff']
const prism = ['#5140bf', '#d66cff', '#ffc6fa', '#fffbe0', '#72fff6', '#66a3ff', '#ad68f7']
function foil(id: string, d: string, colors: string[], x2: number, y2: number) {
  const stops = colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')
  return `<defs><linearGradient id="chi-foil-${id}" x2="${x2}%" y2="${y2}%">${stops}</linearGradient></defs>` +
    path(`url(#chi-foil-${id})`, d)
}
const cheekStar = path('white', 'M36 -187 Q36.5 -182.5 40 -182 Q36.5 -181.5 36 -177 Q35.5 -181.5 32 -182 Q35.5 -182.5 36 -187Z')
const ice = '#ccfffe', white = '#ffffff', dusk = '#5143bb'
const crystalWing = 'M32 -119 C15 -132 -25 -132 -43 -116 Q-55 -103 -42 -87 Q-31 -72 -12 -73 Q18 -64 32 -91 Q39 -104 32 -119Z'
export const chiridescense: HenBreed = {
  id: 'chiridescense', label: msg('Chiridescense'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista Chiridescense'),
      svg: foil('comb', 'M30 -199 Q15 -215 28 -219 Q34 -220 37 -211 Q34 -229 45 -229 Q54 -229 51 -210 Q58 -225 65 -217 Q70 -211 58 -199Z', prism, 88, 22) +
        path(ice, 'M27 -216 Q31 -219 35 -211Z M40 -214 L45 -227 L49 -218 L45 -210Z M54 -209 L64 -216 L61 -210Z')
    },
    face: {
      label: msg('Rosto Chiridescense'), lid: '#8f7aec', eye: white, pupil: '#33216d',
      svg: foil('face', 'M24 -188 A20 20 0 1 1 64 -188 A20 20 0 1 1 24 -188Z', pearl, 85, 51) +
        path('#ffffffaa', 'M26 -186 Q28 -210 51 -205 Q35 -203 26 -186') +
        path('#904ddd', 'M43 -192 Q49 -202 58 -195 Q61 -190 56 -186 Q47 -183 43 -192') +
        dot('#ed72d8', 36, -182, 5.2) + cheekStar + dot(white, 30, -189, 1.5) +
        line(ice, 1.6, 'M42 -170 Q54 -169 60 -181')
    },
    beak: {
      label: msg('Bico Chiridescense'), mouth: [68, -188],
      svg: path('#c658b4', 'M60 -194 L78 -188 L60 -181Z') +
        path('#ffe797', 'M60 -194 L78 -188 L60 -188Z') + path(white, 'M60 -194 L71 -190 L62 -191Z')
    },
    wattle: {
      label: msg('Barbela Chiridescense'),
      svg: foil('wattle', 'M58 -181 Q71 -170 62 -164 Q51 -163 58 -181', prism, 88, 36)
    },
    neck: {
      label: msg('Pescoço Chiridescense'),
      svg: foil('neck', 'M27 -183 Q11 -163 7 -123 Q16 -112 26 -112 L30 -105 L38 -112 Q47 -110 54 -115 Q48 -149 55 -181Z', pearl, 85, 27) +
        path('#ffffff99', 'M16 -152 Q32 -146 52 -161 Q50 -152 34 -146 Q22 -142 16 -152 M11 -134 Q26 -124 50 -143 Q34 -121 11 -134') +
        path('#6543ca99', 'M23 -170 Q32 -160 51 -165 Q35 -152 20 -163Z M13 -141 Q28 -134 46 -147 Q27 -128 13 -141') +
        line(white, 1.6, 'M21 -160 Q31 -153 44 -159 M15 -143 Q19 -140 24 -140')
    },
    torso: {
      label: msg('Corpo Chiridescense'),
      svg: foil('body', 'M27 -150 C60 -144 69 -98 50 -77 C31 -53 -25 -51 -50 -68 C-72 -83 -74 -124 -48 -126 Q-27 -128 -16 -123 Q4 -119 27 -150Z', prism, 70, 72) +
        path('#6b41c28c', 'M-64 -104 Q-52 -60 -3 -63 Q33 -64 54 -94 Q35 -51 -20 -58 Q-63 -62 -64 -104') +
        path('#ffffffaa', 'M-58 -117 Q-49 -127 -24 -122 Q-48 -121 -58 -109Z M25 -70 Q53 -87 54 -114 Q62 -85 25 -70') +
        line(ice, 1.8, 'M-52 -74 Q-23 -52 20 -63')
    },
    wing: {
      label: msg('Asa Chiridescense'), back: dusk,
      backSvg: path(dusk, crystalWing) + path('#8296ff', 'M-41 -112 Q-10 -135 30 -114 Q8 -85 -41 -112'),
      svg: foil('wing', crystalWing, pearl, 78, 48) +
        foil('flight', 'M-46 -93 Q-19 -87 6 -103 Q18 -111 32 -111 Q22 -93 6 -82 Q-24 -61 -46 -93Z', prism, 70, 60) +
        path('#ffffffbb', 'M-44 -114 Q-12 -137 26 -119 Q-6 -127 -29 -112 Q-39 -106 -44 -114 M-43 -94 Q-20 -90 6 -106 Q17 -112 31 -111 Q19 -111 0 -98 Q-21 -84 -43 -94') +
        path('#7641cb99', 'M-38 -84 Q-12 -74 18 -104 Q-8 -69 -38 -84 M-16 -74 Q9 -77 29 -105 Q17 -73 -16 -74') +
        line(ice, 1.8, 'M-41 -89 Q-18 -74 9 -98 M-25 -77 Q-1 -72 20 -98 M-1 -73 Q24 -76 32 -104') + dot(white, -31, -103, 1.8)
    },
    tail: {
      label: msg('Cauda Chiridescense'), swing: 1,
      svg: foil('plume', 'M-49 -105 Q-79 -139 -64 -171 Q-59 -181 -52 -171 Q-41 -153 -49 -105Z', pearl, 87, 15) +
        foil('fan', 'M-52 -103 Q-94 -132 -90 -160 Q-87 -170 -77 -163 Q-57 -148 -52 -103Z', prism, 92, 21) +
        foil('tip', 'M-52 -102 Q-81 -102 -103 -132 Q-111 -148 -96 -144 Q-68 -138 -52 -102Z', pearl, 62, 55) +
        path('#ffffffaa', 'M-102 -141 Q-85 -137 -68 -117 L-98 -133Z M-85 -162 Q-68 -150 -62 -125 L-83 -151Z M-58 -173 L-51 -157 L-54 -132Z') +
        line(ice, 1.8, 'M-98 -130 Q-84 -112 -63 -109 M-87 -155 Q-82 -136 -66 -120 M-63 -162 Q-66 -145 -58 -133')
    },
    legs: {
      label: msg('Pernas Chiridescense'),
      front: { drum: '#a17aff', shank: '#f499ed' }, back: { drum: dusk, shank: '#59cde8' }
    }
  }
}

// Shared Caipira-compatible shapes & inline paint-server builders so every part is self-contained.
const CHI_COMB = 'M28 -200 C 26 -214, 34 -220, 38 -208 C 38 -224, 50 -226, 50 -210 C 54 -222, 66 -218, 60 -202 Z'
const CHI_HEAD = 'M25 -188 A19 19 0 1 1 63 -188 A19 19 0 1 1 25 -188 Z'
const CHI_BEAK = 'M60 -194 L 76 -188 L 60 -182 Z'
const CHI_WATTLE = 'M57 -180 C 52 -170, 58 -162, 64 -168 C 66 -174, 63 -180, 57 -180 Z'
const CHI_NECK = 'M8 -126 C 10 -150, 18 -170, 28 -182 L 54 -180 C 50 -164, 50 -140, 52 -112 C 36 -108, 18 -114, 8 -126 Z'
const CHI_TORSO = 'M28 -150 C 56 -140, 66 -106, 52 -80 C 40 -58, -6 -52, -38 -62 C -62 -70, -72 -94, -64 -114 C -56 -128, -36 -126, -16 -122 C 0 -120, 12 -134, 28 -150 Z'
const CHI_BELLY = 'M-38 -62 C -10 -54, 34 -58, 50 -80 C 44 -66, 20 -56, -8 -56 C -22 -56, -32 -58, -38 -62 Z'
const CHI_WING = 'M-34 -124 C -10 -130, 22 -128, 34 -118 C 40 -100, 32 -80, 12 -72 C -10 -66, -36 -74, -44 -92 C -48 -108, -46 -120, -34 -124 Z'
const CHI_WING_LOW = 'M-45.9 -104.4 C -22 -96, 10 -94, 35.2 -99.0 C 32.9 -87.5, 25 -77.2, 12 -72 C -10 -66, -36 -74, -44 -92 C -45.1 -96.5, -45.8 -100.6, -45.9 -104.4 Z'
const CHI_TAIL = 'M-52 -96 C -70 -104, -84 -118, -92 -132 C -98 -142, -90 -150, -82 -142 C -88 -156, -80 -166, -70 -156 C -72 -170, -60 -172, -56 -160 C -54 -150, -56 -136, -50 -120 Z'

type Stop = [number, string, number?]
const stopsMarkup = (stops: Stop[]) =>
  stops.map(([o, c, a]) => `<stop offset="${o}%" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')
const linDef = (id: string, stops: Stop[], x1 = 0, y1 = 0, x2 = 100, y2 = 100) =>
  `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stopsMarkup(stops)}</linearGradient>`
const radDef = (id: string, stops: Stop[], cx = 50, cy = 50, r = 50, fx = cx, fy = cy) =>
  `<radialGradient id="${id}" cx="${cx}%" cy="${cy}%" r="${r}%" fx="${fx}%" fy="${fy}%">${stopsMarkup(stops)}</radialGradient>`

// Deterministic analog film-grain & stipple speckles kept strictly inside an ellipse (for Chy Gradients).
function dirtyGrain(seed: number, ell: [number, number, number, number], count: number, colors: string[], rMin = 0.45, rMax = 1.25, skip?: [number, number, number, number]) {
  let s = seed >>> 0
  const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  const inE = (x: number, y: number, e: [number, number, number, number]) => ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2 < 1
  const out: string[] = []
  let tries = 0
  while (out.length < count && tries++ < count * 6) {
    const a = next() * Math.PI * 2, d = Math.sqrt(next())
    const x = ell[0] + Math.cos(a) * ell[2] * d, y = ell[1] + Math.sin(a) * ell[3] * d
    if (skip && inE(x, y, skip)) continue
    const r = rMin + next() * (rMax - rMin)
    const c = colors[Math.floor(next() * colors.length)]
    const op = (0.3 + next() * 0.55).toFixed(2)
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${c}" opacity="${op}"/>`)
  }
  return out.join('')
}

// ============================================================================
// Chy Gradients: "dirty gradients" — moody acid chartreuse, burnt tangerine,
// dusty crimson-rose, bruised plum and oxidized petrol melting together under
// fine analog film-grain stipple.
// ============================================================================
const DG_LIME = '#d9e64c', DG_SAND = '#f2e4c4', DG_TANG = '#e85d2a', DG_ROSE = '#c43b6c'
const DG_PLUM = '#2d1636', DG_PETROL = '#1d545e', DG_DARK = '#160d1f'
const DG_GRAIN = [DG_DARK, DG_PLUM, DG_SAND, DG_LIME, '#ff7847']

export const chyGradients: HenBreed = {
  id: 'chy-gradients', label: msg('Chy Gradients'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista Chy Gradients'),
      svg: `<defs>${linDef('chi-dg-comb', [[0, DG_LIME], [35, DG_TANG], [72, DG_ROSE], [100, DG_PLUM]], 15, 0, 85, 100)}<clipPath id="chi-dg-cc"><path d="${CHI_COMB}"/></clipPath></defs>` +
        path('url(#chi-dg-comb)', CHI_COMB) +
        `<g clip-path="url(#chi-dg-cc)">${dirtyGrain(11, [44, -210, 18, 13], 24, [DG_DARK, DG_SAND, DG_LIME], 0.45, 1.0)}</g>`
    },
    face: {
      label: msg('Rosto Chy Gradients'), lid: '#c85038', eye: DG_SAND, pupil: DG_DARK,
      svg: `<defs>` +
        linDef('chi-dg-head', [[0, DG_LIME], [36, '#e68c32'], [70, DG_ROSE], [100, DG_PLUM]], 75, 10, 12, 92) +
        radDef('chi-dg-hpet', [[0, DG_PETROL, 0.85], [55, DG_PLUM, 0.45], [100, DG_PLUM, 0]], 18, 72, 62) +
        radDef('chi-dg-cheek', [[0, '#ff4d88', 0.95], [48, DG_TANG, 0.65], [100, DG_TANG, 0]], 50, 50, 50) +
        `<clipPath id="chi-dg-cf"><path d="${CHI_HEAD}"/></clipPath>` +
        `</defs>` +
        path('url(#chi-dg-head)', CHI_HEAD) +
        path('url(#chi-dg-hpet)', CHI_HEAD) +
        `<g clip-path="url(#chi-dg-cf)"><circle cx="38" cy="-181" r="7.5" fill="url(#chi-dg-cheek)"/>${dot(DG_SAND, 37.5, -182, 1.5)}${dirtyGrain(23, [44, -188, 18.5, 18.5], 38, DG_GRAIN, 0.45, 1.05, [51, -192, 6.2, 6.2])}</g>`
    },
    beak: {
      label: msg('Bico Chy Gradients'), mouth: [68, -188],
      svg: `<defs>${linDef('chi-dg-beak', [[0, DG_LIME], [52, DG_TANG], [100, '#782235']], 15, 0, 90, 100)}<clipPath id="chi-dg-cb"><path d="${CHI_BEAK}"/></clipPath></defs>` +
        path('url(#chi-dg-beak)', CHI_BEAK) +
        line(DG_SAND, 1.1, 'M62 -192 L71 -189') +
        `<g clip-path="url(#chi-dg-cb)">${dirtyGrain(31, [66, -188, 8, 5], 10, [DG_DARK, DG_SAND], 0.4, 0.8)}</g>`
    },
    wattle: {
      label: msg('Barbela Chy Gradients'),
      svg: `<defs>${linDef('chi-dg-wat', [[0, DG_TANG], [55, DG_ROSE], [100, DG_PLUM]], 30, 0, 75, 100)}<clipPath id="chi-dg-cw"><path d="${CHI_WATTLE}"/></clipPath></defs>` +
        path('url(#chi-dg-wat)', CHI_WATTLE) +
        `<g clip-path="url(#chi-dg-cw)">${dirtyGrain(41, [59, -172, 6, 8], 10, [DG_DARK, DG_SAND, DG_LIME], 0.4, 0.85)}</g>`
    },
    neck: {
      label: msg('Pescoço Chy Gradients'),
      svg: `<defs>` +
        linDef('chi-dg-neck', [[0, '#e39e36'], [45, DG_TANG], [78, DG_ROSE], [100, DG_PLUM]], 88, 12, 10, 88) +
        radDef('chi-dg-npet', [[0, DG_PETROL, 0.88], [58, DG_PETROL, 0.28], [100, DG_PETROL, 0]], 10, 68, 64) +
        `<clipPath id="chi-dg-cn"><path d="${CHI_NECK}"/></clipPath>` +
        `</defs>` +
        path('url(#chi-dg-neck)', CHI_NECK) +
        path('url(#chi-dg-npet)', CHI_NECK) +
        `<g clip-path="url(#chi-dg-cn)">${path('#d9e64c44', 'M32 -162 C40 -156 46 -144 48 -124 C42 -136 36 -148 32 -162Z')}${dirtyGrain(53, [32, -146, 22, 34], 54, DG_GRAIN, 0.45, 1.15)}</g>`
    },
    torso: {
      label: msg('Corpo Chy Gradients'),
      svg: `<defs>` +
        linDef('chi-dg-body', [[0, DG_TANG], [24, DG_TANG], [58, DG_ROSE], [100, DG_PLUM]], 92, 12, 8, 88) +
        radDef('chi-dg-bpet', [[0, '#23787d', 0.92], [52, DG_PETROL, 0.55], [100, DG_PETROL, 0]], 34, 88, 62) +
        radDef('chi-dg-bglow', [[0, '#e6eb5e', 0.78], [46, DG_TANG, 0.25], [100, DG_TANG, 0]], 88, 48, 42) +
        linDef('chi-dg-belly', [[0, DG_PLUM], [55, DG_PETROL], [100, '#3a8c82']], 0, 50, 100, 50) +
        `<clipPath id="chi-dg-ct"><path d="${CHI_TORSO}"/></clipPath>` +
        `</defs>` +
        path('url(#chi-dg-body)', CHI_TORSO) +
        path('url(#chi-dg-bpet)', CHI_TORSO) +
        path('url(#chi-dg-bglow)', CHI_TORSO) +
        path('url(#chi-dg-belly)', CHI_BELLY) +
        `<g clip-path="url(#chi-dg-ct)">${dirtyGrain(67, [-4, -96, 62, 42], 105, DG_GRAIN, 0.5, 1.25)}</g>`
    },
    wing: {
      label: msg('Asa Chy Gradients'), back: '#2d1c3a',
      backSvg: `<defs>${linDef('chi-dg-wb', [[0, DG_PETROL], [55, DG_PLUM], [100, DG_DARK]], 20, 0, 80, 100)}</defs>` +
        path('url(#chi-dg-wb)', CHI_WING),
      svg: `<defs>` +
        linDef('chi-dg-wup', [[0, DG_SAND], [42, DG_LIME], [78, '#e39034'], [100, DG_TANG]], 8, 10, 92, 95) +
        linDef('chi-dg-wlo', [[0, DG_TANG], [32, DG_ROSE], [68, DG_PLUM], [100, DG_PETROL]], 50, 0, 50, 100) +
        radDef('chi-dg-wbleed', [[0, '#ff6842', 0.75], [60, DG_ROSE, 0.2], [100, DG_ROSE, 0]], 64, 52, 54) +
        `<clipPath id="chi-dg-cwg"><path d="${CHI_WING}"/></clipPath>` +
        `</defs>` +
        path('url(#chi-dg-wup)', CHI_WING) +
        path('url(#chi-dg-wlo)', CHI_WING_LOW) +
        path('url(#chi-dg-wbleed)', CHI_WING) +
        line('#160d1f99', 2.4, 'M-30 -91 L-33 -80 M-16 -90 L-18 -74 M-2 -89 L-2 -72 M12 -91 L13.5 -76 M23 -93 L24.5 -82') +
        line('#f2e4c499', 1.4, 'M-23 -90 L-25 -77 M-9 -89 L-10 -73 M5 -90 L6 -73 M17.5 -92 L19 -78') +
        line('#f2e4c488', 1.8, 'M-42 -103 C-20 -95 10 -93 33 -98') +
        `<g clip-path="url(#chi-dg-cwg)">${dirtyGrain(79, [-6, -98, 42, 26], 68, DG_GRAIN, 0.45, 1.15)}</g>`
    },
    tail: {
      label: msg('Cauda Chy Gradients'), swing: 1,
      svg: `<defs>` +
        linDef('chi-dg-tail', [[0, DG_LIME], [30, DG_TANG], [62, DG_ROSE], [100, DG_PLUM]], 8, 12, 88, 92) +
        radDef('chi-dg-tpet', [[0, DG_PETROL, 0.8], [60, DG_PLUM, 0.35], [100, DG_PLUM, 0]], 25, 82, 58) +
        `<clipPath id="chi-dg-ctl"><path d="${CHI_TAIL}"/></clipPath>` +
        `</defs>` +
        path('url(#chi-dg-tail)', CHI_TAIL) +
        path('url(#chi-dg-tpet)', CHI_TAIL) +
        line('#160d1f88', 1.8, 'M-56 -110 L-82 -136 M-56 -116 L-74 -150 M-54 -120 L-62 -156') +
        `<g clip-path="url(#chi-dg-ctl)">${dirtyGrain(97, [-72, -134, 26, 36], 54, DG_GRAIN, 0.45, 1.15)}</g>` +
        path('#d9e64c99', 'M-50 -118 C-62 -112 -70 -104 -60 -94 L-40 -92 Z')
    },
    legs: {
      label: msg('Pernas Chy Gradients'),
      front: { drum: '#c74832', shank: DG_LIME },
      back: { drum: DG_PLUM, shank: '#2c737a' }
    }
  }
}

// ============================================================================
// Asian Chic: luxury editorial lacquerware & silk brocade — obsidian black,
// imperial vermilion, porcelain ivory, brushed champagne gold and a jade accent.
// ============================================================================
const AC_INK = '#15141b', AC_SILK = '#262433', AC_RED = '#c9232c', AC_VERM = '#e63936'
const AC_IVORY = '#f8f2e4', AC_GOLD = '#e6c163', AC_GOLD_HI = '#fbf0be', AC_GOLD_DK = '#a67b26'
const AC_JADE = '#1c8c73', AC_JADE_HI = '#5ad4b4'

export const asianChic: HenBreed = {
  id: 'asian-chic', label: msg('Asian Chic'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista Asian Chic'),
      svg: `<defs>${linDef('chi-ac-comb', [[0, AC_VERM], [55, AC_RED], [100, '#7d111b']], 30, 0, 70, 100)}</defs>` +
        path('url(#chi-ac-comb)', CHI_COMB) +
        line(AC_GOLD, 1.5, 'M29 -202 C28 -213 34 -218 38 -208 C39 -222 49 -224 50 -210 C54 -220 64 -217 59 -203') +
        // Delicate golden hairpin ornament
        line(AC_GOLD_HI, 1.3, 'M24 -207 L44 -201') + dot(AC_GOLD, 24, -207, 2.3) + dot(AC_JADE_HI, 24, -207, 1.1)
    },
    face: {
      label: msg('Rosto Asian Chic'), lid: AC_IVORY, eye: '#ffffff', pupil: '#100f15',
      svg: `<defs>${linDef('chi-ac-face', [[0, '#fffdf7'], [70, AC_IVORY], [100, '#e3d8c2']], 60, 10, 20, 95)}</defs>` +
        path('url(#chi-ac-face)', CHI_HEAD) +
        // Sleek obsidian silk coiffure framing the back of the head
        path(AC_INK, 'M45 -207 C32 -207 24 -197 25 -185 C26 -175 33 -169 42 -169 C35 -174 33 -183 36 -192 C39 -200 46 -204 55 -204 C52 -206 48 -207 45 -207 Z') +
        line(AC_GOLD, 1.1, 'M35 -193 C38 -200 44 -204 51 -204') +
        // Editorial vermilion eyeliner wing & soft rouge blush
        path(AC_RED, 'M45 -192 C48 -197 54 -197 58 -194 C54 -195 50 -195 47 -191 L40 -194.5 Z') +
        `<ellipse cx="44" cy="-183" rx="4.2" ry="2.6" fill="${AC_VERM}" opacity="0.42"/>` +
        // Imperial jade drop earring with gold stud
        dot(AC_GOLD, 37, -182, 1.6) +
        `<ellipse cx="37" cy="-176.5" rx="2.6" ry="4.0" fill="${AC_JADE}"/>` +
        `<ellipse cx="36.2" cy="-177.5" rx="0.9" ry="1.8" fill="${AC_JADE_HI}"/>`
    },
    beak: {
      label: msg('Bico Asian Chic'), mouth: [68, -188],
      svg: `<defs>${linDef('chi-ac-beak', [[0, AC_GOLD_HI], [48, AC_GOLD], [100, AC_GOLD_DK]], 20, 0, 80, 100)}</defs>` +
        path('url(#chi-ac-beak)', CHI_BEAK) +
        line(AC_IVORY, 1.1, 'M61 -192.5 L71 -189') +
        line(AC_GOLD_DK, 0.9, 'M60 -188 L74 -188')
    },
    wattle: {
      label: msg('Barbela Asian Chic'),
      svg: `<defs>${linDef('chi-ac-wat', [[0, AC_VERM], [65, AC_RED], [100, '#781018']], 30, 0, 70, 100)}</defs>` +
        path('url(#chi-ac-wat)', CHI_WATTLE) +
        line(AC_GOLD, 1.1, 'M60 -177 L61 -169') + dot(AC_GOLD_HI, 61, -168, 1.1)
    },
    neck: {
      label: msg('Pescoço Asian Chic'),
      svg: `<defs>${linDef('chi-ac-neck', [[0, AC_VERM], [55, AC_RED], [100, '#a61922']], 90, 20, 5, 85)}</defs>` +
        path('url(#chi-ac-neck)', CHI_NECK) +
        // Tailored obsidian mandarin (qipao) collar with gold piping & pankou frog clasp
        path(AC_INK, 'M24 -176 L53 -175 C52 -166 51 -160 51 -157 C39 -157 27 -160 19 -166 C21 -170 22 -173 24 -176 Z') +
        line(AC_GOLD, 1.4, 'M20 -166 C29 -160 40 -157 51 -157 M25 -175 L53 -174') +
        line(AC_GOLD_HI, 1.4, 'M37 -165 L49 -164') + dot(AC_GOLD, 37, -165, 1.6) + dot(AC_GOLD, 49, -164, 1.6) +
        // Delicate gold seigaiha / cloud arcs on the lacquer silk
        line(AC_GOLD, 1.1, 'M24 -146 Q32 -152 40 -146 M18 -134 Q26 -140 34 -134 M34 -134 Q42 -140 49 -134 M24 -122 Q34 -128 44 -122')
    },
    torso: {
      label: msg('Corpo Asian Chic'),
      svg: `<defs>` +
        linDef('chi-ac-body', [[0, AC_SILK], [45, AC_INK], [100, '#0a090e']], 75, 10, 15, 95) +
        linDef('chi-ac-panel', [[0, AC_RED], [45, AC_VERM], [100, '#8f141e']], 80, 10, 15, 95) +
        `</defs>` +
        path('url(#chi-ac-body)', CHI_TORSO) +
        // Lacquer-red brocade chest panel with gold piping
        path('url(#chi-ac-panel)', 'M28 -150 C56 -140 66 -106 52 -80 C44 -66 28 -59 12 -57 C28 -74 34 -102 26 -130 C26 -138 27 -144 28 -150 Z') +
        line(AC_GOLD, 1.5, 'M26 -146 C27 -134 32 -106 25 -82 C21 -70 16 -62 10 -57') +
        // Imperial jade silk hem along the belly
        path(AC_JADE, CHI_BELLY) +
        line(AC_GOLD, 1.2, 'M-36 -62 C-10 -55 32 -59 49 -79') +
        // Embroidered gold auspicious clouds (xiangyun)
        line(AC_GOLD_HI, 1.4, 'M36 -124 C42 -128 48 -124 46 -119 C44 -116 40 -118 42 -121 M38 -104 C44 -108 51 -104 49 -98 C46 -94 40 -96 42 -99 M-56 -96 C-50 -101 -43 -98 -45 -93 M-48 -78 C-40 -82 -33 -78 -35 -74') +
        dot(AC_GOLD, 48, -112, 1.2) + dot(AC_GOLD, 42, -88, 1.2)
    },
    wing: {
      label: msg('Asa Asian Chic'), back: AC_INK,
      backSvg: path(AC_INK, CHI_WING) + path(AC_RED, CHI_WING_LOW) + line(AC_GOLD, 1.2, 'M-42 -102 C-18 -94 12 -93 34 -98'),
      svg: `<defs>` +
        linDef('chi-ac-wup', [[0, '#fffdf7'], [65, AC_IVORY], [100, '#e8d7b2']], 10, 5, 90, 95) +
        linDef('chi-ac-wfan', [[0, AC_SILK], [48, AC_INK], [100, '#0d0c12']], 20, 0, 80, 100) +
        `</defs>` +
        path('url(#chi-ac-wup)', CHI_WING) +
        path('url(#chi-ac-wfan)', CHI_WING_LOW) +
        // Lacquer-red pleated fan accent strip + crisp gold folding-fan ribs
        path(AC_RED, 'M-45.9 -104.4 C-22 -96 10 -94 35.2 -99.0 C34.4 -95.8 33.4 -92.8 32.3 -90.3 C8 -86 -22 -88 -45.0 -96.7 Z') +
        line(AC_GOLD, 1.6, 'M-43 -103 C-20 -95 10 -93 34 -98') +
        line(AC_GOLD, 1.3, 'M-30 -91 L-34 -79 M-19 -90 L-22 -74 M-8 -89 L-9 -71 M3 -89 L4 -71 M14 -91 L16 -75 M24 -94 L26 -82') +
        // Embroidered plum blossom (meihua) & jade leaves on ivory shoulder
        line(AC_INK, 1.3, 'M-32 -114 C-18 -110 -2 -113 18 -110') +
        path(AC_JADE, 'M-24 -112 C-20 -118 -13 -118 -15 -112 Z M6 -112 C11 -118 18 -117 15 -111 Z') +
        dot(AC_RED, -8, -114, 2.3) + dot(AC_VERM, -4.5, -112, 2.1) + dot(AC_RED, -6, -108.5, 2.1) + dot(AC_VERM, -10, -109, 2.1) + dot(AC_RED, -11, -112.5, 2.1) +
        dot(AC_GOLD_HI, -7.8, -111.2, 1.4) +
        dot(AC_RED, 14, -107, 1.8) + dot(AC_VERM, 17, -106, 1.7) + dot(AC_RED, 15.5, -103.5, 1.7) + dot(AC_GOLD_HI, 15.4, -105.6, 1.0) +
        dot(AC_GOLD, -28, -114, 1.2)
    },
    tail: {
      label: msg('Cauda Asian Chic'), swing: 1,
      svg: `<defs>${linDef('chi-ac-tail', [[0, AC_VERM], [55, AC_RED], [100, '#781018']], 15, 10, 85, 90)}</defs>` +
        // Layered crane/phoenix plumes: obsidian ink + ivory + lacquer red + brushed gold arcs
        path(AC_INK, CHI_TAIL) +
        path('url(#chi-ac-tail)', 'M-52 -100 C-68 -106 -82 -118 -88 -132 C-76 -128 -64 -120 -52 -108 Z M-52 -112 C-64 -128 -74 -144 -76 -156 C-66 -148 -58 -134 -50 -116 Z') +
        path(AC_IVORY, 'M-52 -106 C-68 -118 -80 -134 -85 -146 C-74 -140 -62 -126 -50 -112 Z M-50 -116 C-58 -136 -64 -152 -62 -164 C-56 -154 -52 -138 -48 -118 Z') +
        line(AC_GOLD, 1.5, 'M-86 -136 Q-72 -124 -54 -108 M-78 -154 Q-66 -138 -53 -114 M-62 -163 Q-56 -144 -50 -118') +
        dot(AC_GOLD_HI, -88, -138, 1.7) + dot(AC_GOLD_HI, -79, -155, 1.7) + dot(AC_GOLD_HI, -63, -163, 1.7) +
        path(AC_INK, 'M-50 -118 C-62 -112 -70 -104 -60 -94 L-40 -92 Z') +
        line(AC_JADE_HI, 1.4, 'M-51 -116 C-60 -110 -65 -104 -59 -96')
    },
    legs: {
      label: msg('Pernas Asian Chic'),
      front: { drum: AC_INK, shank: AC_GOLD },
      back: { drum: '#0a090e', shank: AC_GOLD_DK }
    }
  }
}

// ============================================================================
// Chigzhel: authentic Russian Gzhel glazed white porcelain & hand-painted
// cobalt-blue folk brushwork (agashka rose, teardrop leaves, tendrils, bead-dots).
// ============================================================================
const GZ_PORC = '#fafcff', GZ_TINT = '#dbe7f9', GZ_WASH = '#7ca4eb'
const GZ_BLUE = '#164bc0', GZ_DEEP = '#0a2b7e', GZ_SKY = '#b2ccf7'

// Hand-painted Gzhel teardrop petal at (x, y) pointing along deg
const gzLeaf = (x: number, y: number, len: number, w: number, deg: number, fill = GZ_BLUE) =>
  `<path d="M0 0 C${w} ${-len * 0.35} ${w} ${-len * 0.78} 0 ${-len} C${-w} ${-len * 0.78} ${-w} ${-len * 0.35} 0 0 Z" transform="translate(${x} ${y}) rotate(${deg})" fill="${fill}"/>`

export const chigzhel: HenBreed = {
  id: 'chigzhel', label: msg('Chigzhel'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista Chigzhel'),
      svg: `<defs>${linDef('chi-gz-comb', [[0, GZ_WASH], [40, GZ_BLUE], [100, GZ_DEEP]], 40, 0, 60, 100)}</defs>` +
        path('url(#chi-gz-comb)', CHI_COMB) +
        // Glossy white ceramic specular glints on each scallop
        line('#ffffff', 1.7, 'M32 -213 Q34 -216 36 -212 M43 -218 Q46 -221 48 -216 M55 -214 Q59 -217 60 -212') +
        dot(GZ_PORC, 34, -203, 1.1) + dot(GZ_PORC, 44, -203, 1.2) + dot(GZ_PORC, 54, -203, 1.1)
    },
    face: {
      label: msg('Rosto Chigzhel'), lid: GZ_TINT, eye: '#ffffff', pupil: GZ_DEEP,
      svg: `<defs>${radDef('chi-gz-head', [[0, '#ffffff'], [68, GZ_PORC], [92, GZ_TINT], [100, GZ_SKY]], 58, 34, 62)}</defs>` +
        path('url(#chi-gz-head)', CHI_HEAD) +
        // Porcelain glaze forehead shine
        path('#ffffff', 'M35 -202 C43 -206 53 -204 58 -197 C52 -202 43 -202 35 -202 Z') +
        // Cobalt floral crown rim & miniature Gzhel cheek rosette (petals + bead dots)
        line(GZ_BLUE, 1.4, 'M27 -189 C27 -199 35 -206 45 -206') +
        gzLeaf(37, -182, 5.8, 2.2, -35, GZ_WASH) +
        gzLeaf(37, -182, 6.2, 2.3, -95, GZ_BLUE) +
        gzLeaf(37, -182, 5.8, 2.2, -155, GZ_BLUE) +
        gzLeaf(37, -182, 5.2, 2.0, 145, GZ_WASH) +
        dot(GZ_DEEP, 37.8, -181.8, 2.2) + dot(GZ_PORC, 37.3, -182.3, 0.85) +
        dot(GZ_BLUE, 30.5, -186, 1.0) + dot(GZ_BLUE, 31.5, -176.5, 1.0) + dot(GZ_WASH, 42.5, -176, 1.0)
    },
    beak: {
      label: msg('Bico Chigzhel'), mouth: [68, -188],
      svg: `<defs>${linDef('chi-gz-beak', [[0, GZ_WASH], [45, GZ_BLUE], [100, GZ_DEEP]], 20, 0, 80, 100)}</defs>` +
        path('url(#chi-gz-beak)', CHI_BEAK) +
        line('#ffffff', 1.3, 'M61 -192.4 L71 -189.2') +
        line(GZ_DEEP, 1.0, 'M60 -187.8 L73 -188')
    },
    wattle: {
      label: msg('Barbela Chigzhel'),
      svg: `<defs>${linDef('chi-gz-wat', [[0, GZ_WASH], [48, GZ_BLUE], [100, GZ_DEEP]], 25, 0, 75, 100)}</defs>` +
        path('url(#chi-gz-wat)', CHI_WATTLE) +
        line('#ffffff', 1.4, 'M61 -177 C63 -174 63 -170 61 -168')
    },
    neck: {
      label: msg('Pescoço Chigzhel'),
      svg: `<defs>${linDef('chi-gz-neck', [[0, '#ffffff'], [65, GZ_PORC], [100, GZ_TINT]], 80, 20, 5, 85)}</defs>` +
        path('url(#chi-gz-neck)', CHI_NECK) +
        // Classic Gzhel cobalt garland collar & teardrop flourishes
        line(GZ_BLUE, 1.6, 'M22 -166 Q30 -161 37 -166 Q45 -161 52 -165') +
        gzLeaf(26, -162, 8, 2.4, 195, GZ_BLUE) +
        gzLeaf(37, -162, 9, 2.7, 180, GZ_DEEP) +
        gzLeaf(47, -161, 8, 2.4, 165, GZ_BLUE) +
        // Delicate trailing vine & leaves down the neck
        line(GZ_BLUE, 1.2, 'M28 -148 C34 -142 36 -130 32 -118 M42 -144 C46 -136 46 -124 44 -116') +
        gzLeaf(29, -142, 7.5, 2.4, -40, GZ_WASH) +
        gzLeaf(35, -134, 8, 2.5, 42, GZ_BLUE) +
        gzLeaf(43, -138, 7.5, 2.4, -30, GZ_WASH) +
        gzLeaf(45, -126, 7.5, 2.3, 35, GZ_BLUE) +
        dot(GZ_DEEP, 32, -153, 1.2) + dot(GZ_DEEP, 41, -151, 1.2) + dot(GZ_BLUE, 21, -136, 1.1) + dot(GZ_BLUE, 24, -125, 1.1)
    },
    torso: {
      label: msg('Corpo Chigzhel'),
      svg: `<defs>` +
        radDef('chi-gz-body', [[0, '#ffffff'], [62, GZ_PORC], [88, GZ_TINT], [100, GZ_SKY]], 55, 32, 66) +
        linDef('chi-gz-belly', [[0, GZ_BLUE], [50, GZ_DEEP], [100, GZ_BLUE]], 0, 0, 100, 0) +
        `</defs>` +
        path('url(#chi-gz-body)', CHI_TORSO) +
        // Cobalt scalloped Gzhel border along the belly
        path('url(#chi-gz-belly)', CHI_BELLY) +
        line(GZ_BLUE, 1.6, 'M-44 -68 Q-34 -61 -24 -66 Q-12 -59 0 -64 Q12 -58 24 -64 Q36 -61 46 -72') +
        // Painted cobalt chest & rump leaves, curling tendrils (usiki) and bead-dots (kapelki)
        line(GZ_BLUE, 1.3, 'M36 -134 C46 -124 48 -106 42 -90 M-58 -104 C-54 -90 -46 -78 -36 -72') +
        gzLeaf(42, -126, 9, 2.8, 35, GZ_WASH) +
        gzLeaf(45, -114, 10, 3.0, 62, GZ_BLUE) +
        gzLeaf(44, -100, 9.5, 2.8, 95, GZ_DEEP) +
        gzLeaf(38, -90, 8.5, 2.6, 128, GZ_WASH) +
        gzLeaf(-56, -100, 9.5, 2.8, -50, GZ_BLUE) +
        gzLeaf(-52, -88, 9.5, 2.8, -85, GZ_DEEP) +
        gzLeaf(-44, -78, 8.5, 2.6, -115, GZ_WASH) +
        dot(GZ_BLUE, 34, -118, 1.3) + dot(GZ_BLUE, 35, -104, 1.3) + dot(GZ_DEEP, 49, -106, 1.2) +
        dot(GZ_BLUE, -60, -94, 1.2) + dot(GZ_BLUE, -55, -80, 1.2) + dot(GZ_PORC, -18, -58, 1.1) + dot(GZ_PORC, 4, -57, 1.1) + dot(GZ_PORC, 24, -60, 1.1)
    },
    wing: {
      label: msg('Asa Chigzhel'), back: '#2b5cc7',
      backSvg: `<defs>${linDef('chi-gz-wb', [[0, GZ_SKY], [50, GZ_BLUE], [100, GZ_DEEP]], 20, 0, 80, 100)}</defs>` +
        path('url(#chi-gz-wb)', CHI_WING) + line(GZ_PORC, 1.3, 'M-40 -102 C-18 -95 10 -94 32 -99'),
      svg: `<defs>` +
        radDef('chi-gz-wing', [[0, '#ffffff'], [70, GZ_PORC], [100, GZ_TINT]], 48, 30, 68) +
        linDef('chi-gz-wlo', [[0, GZ_SKY], [38, GZ_BLUE], [100, GZ_DEEP]], 50, 0, 50, 100) +
        radDef('chi-gz-rose', [[0, GZ_DEEP], [42, GZ_BLUE], [82, GZ_WASH], [100, GZ_SKY]], 45, 45, 55) +
        `</defs>` +
        path('url(#chi-gz-wing)', CHI_WING) +
        // Shaded cobalt lower flight-feather border (mazok s tenyu)
        path('url(#chi-gz-wlo)', CHI_WING_LOW) +
        line('#ffffff', 2.0, 'M-43 -103 C-20 -95 10 -93 33 -98') +
        line(GZ_PORC, 1.8, 'M-30 -91 L-33 -80 M-18 -90 L-20 -74 M-6 -89 L-6 -72 M6 -90 L7 -73 M18 -92 L20 -78') +
        dot(GZ_PORC, -24, -84, 1.2) + dot(GZ_PORC, -12, -82, 1.2) + dot(GZ_PORC, 0, -82, 1.2) + dot(GZ_PORC, 12, -84, 1.2) +
        // Hand-painted 5-petal Gzhel Rose (agashka) centerpiece on the porcelain upper wing
        `<g transform="translate(-5 -111)">` +
          `<circle cx="0" cy="-6.2" r="5.0" fill="url(#chi-gz-rose)"/>` +
          `<circle cx="5.9" cy="-1.9" r="5.0" fill="url(#chi-gz-rose)"/>` +
          `<circle cx="3.6" cy="5.0" r="4.8" fill="url(#chi-gz-rose)"/>` +
          `<circle cx="-3.6" cy="5.0" r="4.8" fill="url(#chi-gz-rose)"/>` +
          `<circle cx="-5.9" cy="-1.9" r="5.0" fill="url(#chi-gz-rose)"/>` +
          `<circle cx="0" cy="0" r="5.0" fill="${GZ_BLUE}"/>` +
          line('#ffffff', 1.35, 'M-4.6 -2.2 A5 5 0 0 1 3.8 -3.2 M4.4 1.6 A5 5 0 0 1 -3.8 3.2 M-2.2 -0.6 A2.4 2.4 0 1 1 2.2 0.6') +
          dot(GZ_DEEP, 0, 0, 2.0) + dot('#ffffff', -0.6, -0.6, 0.8) +
        `</g>` +
        // Flanking cobalt teardrop leaves & curling tendrils (usiki)
        gzLeaf(-16, -111, 10.5, 3.0, -72, GZ_BLUE) +
        gzLeaf(-14, -106, 9, 2.7, -112, GZ_WASH) +
        gzLeaf(6, -111, 10.5, 3.0, 72, GZ_BLUE) +
        gzLeaf(4, -106, 9, 2.7, 112, GZ_WASH) +
        line(GZ_BLUE, 1.1, 'M-27 -116 C-33 -118 -36 -112 -32 -108 M18 -116 C24 -118 27 -112 23 -108') +
        dot(GZ_DEEP, -31, -111, 1.2) + dot(GZ_DEEP, 22, -111, 1.2) + dot(GZ_BLUE, -22, -118, 1.1) + dot(GZ_BLUE, 13, -118, 1.1)
    },
    tail: {
      label: msg('Cauda Chigzhel'), swing: 1,
      svg: `<defs>` +
        linDef('chi-gz-tail', [[0, '#ffffff'], [65, GZ_PORC], [100, GZ_TINT]], 80, 80, 10, 15) +
        linDef('chi-gz-tblue', [[0, GZ_DEEP], [50, GZ_BLUE], [100, GZ_WASH]], 10, 10, 90, 90) +
        `</defs>` +
        path('url(#chi-gz-tail)', CHI_TAIL) +
        // Shaded cobalt feather fans painted onto white porcelain
        path('url(#chi-gz-tblue)', 'M-53 -99 C-69 -106 -83 -119 -90 -132 C-95 -140 -89 -147 -82 -140 C-74 -131 -64 -119 -52 -108 Z M-53 -109 C-68 -124 -81 -140 -85 -150 C-85 -159 -78 -164 -71 -155 C-65 -144 -58 -129 -51 -114 Z M-51 -116 C-60 -135 -68 -151 -69 -160 C-68 -169 -59 -170 -56 -159 C-54 -148 -54 -134 -49 -120 Z') +
        line('#ffffff', 1.4, 'M-85 -135 Q-72 -123 -56 -107 M-77 -152 Q-66 -136 -54 -114 M-63 -160 Q-58 -142 -51 -118') +
        dot(GZ_PORC, -88, -138, 1.3) + dot(GZ_PORC, -79, -154, 1.3) + dot(GZ_PORC, -64, -162, 1.3) +
        path('url(#chi-gz-tail)', 'M-50 -118 C-62 -112 -70 -104 -60 -94 L-40 -92 Z') +
        gzLeaf(-52, -104, 8, 2.5, -60, GZ_BLUE) + dot(GZ_DEEP, -49, -101, 1.2)
    },
    legs: {
      label: msg('Pernas Chigzhel'),
      front: { drum: GZ_WASH, shank: GZ_BLUE },
      back: { drum: '#2b55b3', shank: GZ_DEEP }
    }
  }
}
