// The Chi skins of the campaign's phases: they are not sold, only won (lib/campaign-rewards.ts). Dortmund 1966, the
// opening night of its opera: Chi in tails (Chi Estreia) and in a ball gown (Chi Valsa). On the Caipira's rig and
// shapes, so each part also mixes with the other chickens'.
import { msg } from '../i18n'
import type { HenBreed } from './hen-breeds'

const path = (fill: string, d: string) => `<path fill="${fill}" d="${d}"/>`
const line = (color: string, width: number, d: string) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
const dot = (fill: string, x: number, y: number, r: number) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`

const TORSO = 'M28 -150 C56 -140 66 -106 52 -80 C40 -58 -6 -52 -38 -62 C-62 -70 -72 -94 -64 -114 C-56 -128 -36 -126 -16 -122 C0 -120 12 -134 28 -150Z'
const WING = 'M-34 -124 C-10 -130 22 -128 34 -118 C40 -100 32 -80 12 -72 C-10 -66 -36 -74 -44 -92 C-48 -108 -46 -120 -34 -124Z'
const NECK = 'M8 -126 C10 -150 18 -170 28 -182 L54 -180 C50 -164 50 -140 52 -112 C36 -108 18 -114 8 -126Z'
const HEAD = (fill: string) => dot(fill, 44, -188, 19)
const FAN = 'M-52 -96 C-70 -104 -84 -118 -92 -132 C-98 -142 -90 -150 -82 -142 C-88 -156 -80 -166 -70 -156 C-72 -170 -60 -172 -56 -160 C-54 -150 -56 -136 -50 -120Z'

const gold = '#f7b21b', red = '#f2522f', deepRed = '#d43a20', shirt = '#fbf6ea', fold = '#ddd3c0', brass = '#e7b94a'
const night = '#1d1f2e', silk = '#363a55', shadow = '#12131d'
/** Chi in tails: white tie, silk lapels and one white glove. */
export const chiEstreia: HenBreed = {
  id: 'chi-estreia', label: msg('Chi Estreia'), cat: 'galinhas',
  parts: {
    comb: { label: msg('Crista penteada'), svg: path(red, 'M28 -200 C24 -211 31 -217 37 -209 C37 -221 48 -223 50 -211 C55 -219 66 -215 60 -202Z') + line('#ff8a63', 1.8, 'M31 -207 Q33 -211 36 -207 M42 -212 Q45 -217 47 -211') },
    face: { label: msg('Rosto de estreia'), lid: gold, svg: HEAD(gold) + path('#e79c12', 'M27 -196 Q32 -207 45 -207 Q35 -203 31 -193Z') + dot(red, 38, -182, 4.5) + dot(brass, 38, -181.4, 2) },
    beak: { label: msg('Bico polido'), mouth: [68, -188], svg: path(red, 'M60 -194 L76 -188 L60 -182Z') + line('#ff9a72', 1.4, 'M62 -192 L70 -189') },
    wattle: { label: msg('Barbela aparada'), svg: path(red, 'M57 -180 C53 -172 58 -166 63 -170 C65 -175 62 -180 57 -180Z') },
    neck: {
      label: msg('Colarinho e gravata branca'),
      svg: path(gold, NECK) + path('#e79c12', 'M8 -126 C10 -150 18 -170 28 -182 L34 -181 C24 -160 20 -140 20 -118Z') +
        path(shirt, 'M13 -147 Q31 -137 52 -143 L52 -112 Q28 -107 8 -126Z') + path(fold, 'M13 -147 Q31 -137 52 -143 L52 -138 Q30 -131 11 -140Z') +
        path(night, 'M13 -141 Q3 -127 1 -116 L24 -108 Q17 -126 18 -139Z') +
        // the bow
        path('#b9ad98', 'M39 -131 L23 -140 Q21 -130 25 -121Z M39 -131 L56 -139 Q60 -130 55 -120Z') + path(shirt, 'M39 -133 L24 -141 Q22 -132 25 -124Z M39 -133 L55 -140 Q58 -131 54 -123Z') + line(fold, 1.4, 'M36 -133 L28 -135 M42 -133 L51 -134') + dot(fold, 39.5, -132.5, 3.6)
    },
    torso: {
      label: msg('Fraque'),
      svg: path(night, TORSO) +
        path(shirt, 'M30 -148 C52 -139 62 -110 53 -84 Q47 -76 38 -72 Q33 -104 22 -139Z') + path(fold, 'M38 -72 Q47 -76 53 -84 L54 -88 Q46 -80 36 -79Z') +
        path(silk, 'M22 -141 Q15 -132 9 -128 Q19 -105 38 -72 Q36 -104 28 -128Z') + line(shadow, 1.5, 'M20 -122 L11 -118') +
        dot(brass, 47, -118, 1.9) + dot(brass, 49, -105, 1.9) + dot(brass, 47, -92, 1.9) +
        path(shadow, 'M-38 -62 C-10 -54 24 -57 38 -72 C30 -63 6 -60 -14 -61 C-34 -63 -50 -72 -60 -90 C-56 -74 -48 -66 -38 -62Z') +
        path('#c3293a', 'M12 -112 L19 -116 L21 -108 L14 -105Z')
    },
    wing: {
      label: msg('Manga e luva branca'), back: '#12131d',
      svg: path(night, WING) + path(silk, 'M-34 -122 C-10 -128 20 -126 32 -117 Q8 -119 -14 -112 Q-32 -107 -42 -98 Q-46 -118 -34 -122Z') +
        path(shirt, 'M-29 -72 Q-45 -80 -45 -98 Q-37 -105 -27 -104 Q-29 -88 -20 -71Z') + path(fold, 'M-27 -104 L-19 -106 Q-22 -88 -12 -70 L-20 -71 Q-29 -88 -27 -104Z') +
        line(fold, 1.5, 'M-40 -92 Q-37 -84 -31 -79 M-36 -98 Q-34 -88 -27 -81') + dot(brass, -15.5, -88, 2)
    },
    tail: {
      label: msg('Cauda do fraque'), swing: 0.8,
      svg: path(red, FAN) + path(deepRed, 'M-82 -142 C-74 -128 -64 -116 -52 -108 L-52 -96 C-70 -104 -84 -118 -92 -132 C-98 -142 -90 -150 -82 -142Z') +
        path(night, 'M-46 -122 Q-66 -112 -74 -92 Q-82 -70 -96 -52 Q-78 -52 -66 -62 Q-62 -54 -60 -46 Q-42 -60 -34 -84Z') +
        path(silk, 'M-60 -106 Q-68 -86 -84 -62 Q-68 -72 -56 -96Z') + dot(brass, -53, -104, 2.4) + dot(brass, -47, -96, 2.4)
    },
    legs: { label: msg('Calça de gala'), front: { drum: '#1d1f2e', shank: '#e5402a' }, back: { drum: '#12131d', shank: '#c2301f' } },
  },
}

const wine = '#9c1f3d', wineLight = '#c93a56', wineDark = '#6d1230', pearl = '#fff4e4', pearlShade = '#e2cdbb'
const pearls = (list: [number, number][]) => list.map(([x, y]) => dot(pearlShade, x + 0.4, y + 0.5, 2.7) + dot(pearl, x, y, 2.4)).join('')
/** Chi in a ball gown: wine satin, pearls, a long glove and a train of ruffles. */
export const chiValsa: HenBreed = {
  id: 'chi-valsa', label: msg('Chi Valsa'), cat: 'galinhas',
  parts: {
    comb: {
      label: msg('Crista em leque'),
      svg: path(red, 'M28 -200 C26 -214 34 -220 38 -208 C38 -224 50 -226 50 -210 C54 -222 66 -218 60 -202Z')
    },
    face: { label: msg('Diadema e brinco de pérola'), lid: '#c76b86', svg: HEAD(gold) + path(brass, 'M27 -201 Q43 -211 61 -201 L62 -197 Q43 -206 26 -196Z') + dot(pearl, 34, -202.4, 1.9) + dot(pearl, 44, -205, 2.5) + dot(pearl, 54, -202.6, 1.9) + dot('#f58a6c', 38, -181, 4.4) + dot(brass, 33, -177, 1.6) + dot(pearlShade, 33, -171.6, 3.7) + dot(pearl, 32.6, -172.2, 3.3) },
    beak: { label: msg('Bico carmim'), mouth: [68, -188], svg: path('#d92f45', 'M60 -194 L76 -188 L60 -182Z') + line('#ff8f8c', 1.4, 'M62 -192 L70 -189') },
    wattle: { label: msg('Barbela rubi'), svg: path('#d92f45', 'M57 -180 C52 -170 58 -162 64 -168 C66 -174 63 -180 57 -180Z') + dot('#ff9aa0', 59, -170, 1.6) },
    neck: {
      label: msg('Colar de pérolas'),
      svg: path(gold, NECK) + path('#e79c12', 'M8 -126 C10 -150 18 -170 28 -182 L34 -181 C24 -160 20 -140 20 -118Z') +
        path(wine, 'M10 -132 Q26 -119 52 -124 L52 -112 C36 -108 18 -114 8 -126Z') + path(wineLight, 'M10 -132 Q26 -119 52 -124 L52 -120 Q26 -115 9 -128Z') +
        pearls([[17, -150], [22, -145.5], [28, -142.5], [34.5, -141], [41, -141.5], [47.5, -143.5], [52, -146.5]]) + dot(brass, 34.5, -134.5, 3.2) + dot('#d92f45', 34.5, -134.5, 1.8)
    },
    torso: {
      label: msg('Vestido de baile'),
      svg: path(wine, TORSO) + path(wineLight, 'M28 -150 C50 -141 61 -114 54 -90 Q50 -116 24 -143Z M-60 -112 C-54 -127 -36 -125 -16 -121 Q-38 -118 -56 -100Z') +
        path(wineDark, 'M-64 -100 Q-40 -70 4 -66 Q36 -66 54 -88 C44 -58 -6 -52 -38 -62 C-56 -68 -66 -84 -64 -100Z') +
        line(wineLight, 2.4, 'M42 -128 Q30 -98 4 -76 M50 -112 Q38 -88 18 -72 M30 -138 Q18 -112 -8 -88') +
        path(brass, 'M-52 -70 Q-10 -46 44 -72 L46 -68 Q-6 -40 -50 -65Z') + pearls([[-34, -59], [-14, -55.5], [6, -55.5], [26, -60]])
    },
    wing: {
      label: msg('Luva longa'), back: '#d8c2ae',
      svg: path(pearl, WING) + path(wine, 'M34 -118 C40 -100 34 -84 18 -75 Q8 -98 14 -126 Q26 -124 34 -118Z') + path(wineLight, 'M14 -126 Q24 -125 31 -120 Q22 -110 11 -108Z') + path(brass, 'M14 -126 Q7 -98 17 -74 L12 -72 Q2 -98 9 -127Z') +
        path(pearlShade, 'M-44 -92 C-36 -74 -10 -66 12 -72 L9 -78 Q-20 -72 -44 -98Z') + line(pearlShade, 1.8, 'M-34 -108 Q-20 -100 -6 -101 M-36 -98 Q-22 -88 -8 -88 M-2 -116 Q-8 -106 -4 -96') + dot(brass, -26, -84, 1.7) + dot(brass, -19, -80, 1.7)
    },
    tail: {
      label: msg('Cauda de babados'), swing: 0.55,
      svg: path(wineDark, 'M-40 -120 C-72 -132 -96 -112 -104 -82 C-110 -58 -122 -40 -136 -30 C-108 -24 -82 -32 -66 -52 C-54 -66 -44 -78 -36 -88Z') +
        path(wine, 'M-44 -122 C-70 -128 -88 -112 -94 -88 C-98 -68 -106 -54 -118 -46 C-94 -42 -74 -50 -62 -66 C-52 -78 -44 -90 -38 -98Z') +
        path(wineLight, 'M-46 -122 C-64 -124 -78 -112 -82 -94 C-85 -80 -90 -70 -98 -62 C-80 -61 -66 -68 -58 -80 C-50 -90 -46 -98 -42 -106Z') +
        line(wineDark, 1.8, 'M-52 -112 Q-66 -100 -74 -80 M-50 -104 Q-58 -92 -66 -78 M-88 -80 Q-92 -64 -102 -54') +
        path(brass, 'M-58 -124 Q-46 -134 -38 -122 Q-46 -114 -58 -124Z M-58 -112 Q-50 -100 -40 -110 Q-44 -120 -58 -112Z') + dot(pearl, -44, -116, 3)
    },
    legs: { label: msg('Meias de seda'), front: { drum: '#6d1230', shank: '#f0c9b0' }, back: { drum: '#4c0b21', shank: '#d6a98f' } },
  },
}
