// The birds of a Brazilian sítio, that live in the Galinheiro (docs/mechanics/patio/farm.md): the hens Carijó,
// Canela-preta and Pescoço-pelado, and the rooster Índio Gigante. Same rig, coordinates and flat style as the other
// chickens (hen-breeds.ts), but out of the characters' catalog: no player wears them. The Caipira and the D'Angola
// that walk with them are the catalog's own.
import { BELLY, HACKLE, NECK, TORSO, TORSO_ROOSTER, WING, strokes, type HenBreed } from './hen-breeds'
import { LOOK_ART, type ChickenArtSet } from './look-art'

type Parts = HenBreed['parts']
const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"></path>`
const inWing = (svg: string) => `<g clip-path="url(#chk-wingClip)">${svg}</g>`
const head = (fill: string, skin: string, lobe: string) => `<circle cx="44" cy="-188" r="19" fill="${fill}"></circle><ellipse cx="53" cy="-188" rx="10" ry="9" fill="${skin}"></ellipse><ellipse cx="39" cy="-179" rx="3.8" ry="5" fill="${lobe}"></ellipse>`
const RED = '#d8322b', RED_DARK = '#b0241f'
const comb = { label: 'comb', svg: p('M28 -200 C 25 -213, 33 -219, 37 -208 C 37 -223, 48 -225, 49 -210 C 53 -221, 65 -217, 60 -202 Z', RED) }
const cock = { label: 'comb', svg: p('M22 -197 C 18 -212, 26 -222, 32 -210 C 30 -230, 44 -234, 45 -214 C 47 -234, 62 -232, 58 -212 C 66 -228, 79 -220, 69 -203 C 60 -197, 34 -194, 22 -197 Z', RED) }
const beak = (fill: string): Parts['beak'] => ({ label: 'beak', mouth: [68, -188], svg: p('M60 -194 L 76 -188 L 60 -182 Z', fill) })
const wattle = { label: 'wattle', svg: p('M57 -180 C 52 -170, 58 -162, 64 -168 C 66 -174, 63 -180, 57 -180 Z', RED) }
const HEN_TAIL = 'M-50 -98 C -70 -104, -84 -118, -90 -134 C -94 -146, -84 -152, -78 -142 C -80 -156, -68 -162, -62 -150 C -58 -160, -48 -152, -48 -122 Z'
const quills = (color: string) => strokes(['M-30 -90 L -34 -74', 'M-16 -89 L -18 -70', 'M-2 -89 L -2 -68', 'M12 -91 L 14 -70', 'M24 -95 L 28 -76'], color, 2)

// Carijó: grey bars on white all over, yellow legs
const CAR = '#eef0ee', BAR = '#59616b'
const carijo: Parts = {
  comb, wattle, beak: beak('#e9b53c'),
  face: { label: 'face', lid: CAR, svg: head(CAR, RED, RED_DARK) + strokes(['M28 -196 q 8 -6 17 -4', 'M27 -188 q 5 -3 10 -3'], BAR, 2.6) },
  neck: { label: 'neck', svg: p(NECK, CAR) + strokes(['M22 -168 q 14 -6 30 -2', 'M18 -157 q 16 -6 33 -2', 'M14 -146 q 18 -6 36 -2', 'M12 -135 q 18 -5 38 -1', 'M12 -124 q 18 -5 39 0'], BAR, 3.4) },
  torso: { label: 'torso', svg: p(TORSO, CAR) + strokes(['M34 -138 q 14 8 18 18', 'M30 -124 q 18 8 24 20', 'M28 -108 q 16 8 24 18', 'M24 -92 q 12 8 20 14', 'M-58 -112 q -4 16 4 28', 'M-46 -80 q 20 14 44 12', 'M-20 -66 q 26 8 48 -2'], BAR, 3.8) + `<path d="${BELLY}" fill="#c9cfd2" opacity="0.6"></path>` },
  wing: { label: 'wing', back: '#a9b0b6', svg: p(WING, '#e2e6e5') + inWing(strokes(['M-44 -114 q 40 -10 80 0', 'M-46 -103 q 42 -8 84 0', 'M-46 -92 q 42 -6 82 0', 'M-40 -81 q 36 -4 66 0', 'M-30 -71 q 22 -2 40 0'], BAR, 4)) },
  tail: { label: 'tail', swing: 0.9, svg: p(HEN_TAIL, '#d9dedd') + strokes(['M-60 -104 q -6 -20 -2 -34', 'M-68 -110 q -8 -14 -10 -26', 'M-54 -112 q -4 -14 0 -30'], BAR, 3.6) },
  legs: { label: 'legs', front: { drum: '#c9cfd2', shank: '#e9b53c' }, back: { drum: '#a9b0b6', shank: '#c4922a' } },
}
// Canela-preta, from Piauí: black, with a white-speckled hackle and black shins
const INK = '#23222a', INK2 = '#34323d'
const canela: Parts = {
  comb: { ...comb, svg: p('M32 -201 C 30 -210, 36 -214, 40 -206 C 41 -216, 49 -216, 50 -207 C 54 -214, 61 -211, 58 -202 Z', RED_DARK) }, wattle, beak: beak('#4a4650'),
  face: { label: 'face', lid: INK, svg: head(INK, '#c22f2a', RED_DARK) },
  neck: { label: 'neck', svg: p(NECK, INK) + strokes(['M30 -170 q -2 12 -6 22', 'M38 -170 q 0 14 -4 26', 'M46 -168 q 0 14 -1 26', 'M24 -146 q -4 10 -6 18', 'M34 -142 q -2 12 -4 20', 'M45 -138 q 1 10 1 20'], '#e6e1d2', 2.2) },
  torso: { label: 'torso', svg: p(TORSO, INK) + strokes(['M44 -130 q 12 18 6 38', 'M-56 -108 q 0 16 10 26'], '#3f5a57', 3) + p(BELLY, '#19181f') },
  wing: { label: 'wing', back: '#19181f', svg: p(WING, INK2) + inWing(quills('#4d6e69')) },
  tail: { label: 'tail', swing: 0.9, svg: p(HEN_TAIL, INK) + strokes(['M-60 -104 q -8 -18 -4 -34', 'M-70 -110 q -8 -12 -10 -24'], '#3f5a57', 2.6) },
  legs: { label: 'legs', front: { drum: INK2, shank: '#3a3740' }, back: { drum: '#19181f', shank: '#2a2830' } },
}
// Pescoço-pelado: a rust-coloured hen with a bare red neck
const RUST = '#b5602c', RUST2 = '#8f4520'
const pelado: Parts = {
  comb, wattle, beak: beak('#e2b24a'),
  face: { label: 'face', lid: '#cf4a37', svg: '<circle cx="45" cy="-188" r="17" fill="#d9543f"></circle><path d="M30 -199 C 36 -211, 52 -211, 58 -201 C 50 -205, 38 -205, 30 -199 Z" fill="#8f4520"></path><ellipse cx="39" cy="-179" rx="3.8" ry="5" fill="#b0241f"></ellipse>' },
  neck: { label: 'neck', svg: p('M16 -124 C 20 -148, 26 -166, 33 -178 L 52 -176 C 47 -160, 46 -142, 48 -118 C 36 -110, 22 -114, 16 -124 Z', '#d9543f') + strokes(['M27 -158 q 10 4 20 1', 'M24 -147 q 11 4 22 1', 'M21 -136 q 12 4 25 1'], '#b73d30', 1.8) + p('M6 -124 C 16 -134, 44 -134, 54 -118 C 46 -106, 18 -104, 6 -124 Z', RUST) },
  torso: { label: 'torso', svg: p(TORSO, RUST) + strokes(['M36 -122 q 8 6 4 14', 'M44 -102 q 8 6 4 14', 'M30 -98 q 8 6 4 14', 'M-54 -100 q 4 12 0 18'], '#d98a4a', 2.6) + p(BELLY, RUST2) },
  wing: { label: 'wing', back: RUST2, svg: p(WING, '#c97238') + inWing(p('M-50 -98 C -24 -92, 10 -92, 40 -102 L 44 -60 L -50 -60 Z', RUST2) + quills('#e0a066')) },
  tail: { label: 'tail', swing: 1, svg: p(HEN_TAIL, '#4a2a1c') + strokes(['M-60 -104 q -8 -18 -4 -34', 'M-70 -110 q -8 -12 -10 -24'], '#7d4a2c', 2.6) },
  legs: { label: 'legs', front: { drum: RUST2, shank: '#e2b24a' }, back: { drum: '#743618', shank: '#bd8f35' } },
}
// Índio Gigante: the rooster, copper hackle and saddle over a dark green chest, sickle feathers
const GREEN = '#1d3b36', COPPER = '#d5802b'
const indio: Parts = {
  comb: cock, beak: beak('#e3b955'),
  wattle: { label: 'wattle', svg: p('M54 -179 C 49 -166, 51 -152, 58 -150 C 64 -152, 64 -166, 61 -180 Z', RED_DARK) + p('M57 -179 C 53 -166, 56 -154, 62 -153 C 67 -156, 66 -168, 63 -180 Z', RED) },
  face: { label: 'face', lid: RED, svg: head('#c4631f', RED, '#f1e6d2') },
  neck: { label: 'neck', svg: p(HACKLE, COPPER) + strokes(['M30 -168 L 22 -126', 'M38 -170 L 34 -120', 'M46 -168 L 46 -114', 'M53 -154 L 54 -112', 'M20 -150 L 12 -122'], '#f0b552', 2.6) + strokes(['M34 -160 L 28 -122', 'M50 -160 L 50 -112'], '#8f3f16', 1.8) },
  torso: { label: 'torso', svg: p(TORSO_ROOSTER, GREEN) + p('M-60 -112 C -54 -128, -34 -131, -14 -125 C -2 -121, 8 -129, 16 -135 C 8 -116, -10 -108, -30 -100 C -44 -96, -54 -100, -60 -100 Z', '#b4501d') + strokes(['M-52 -112 q -4 12 -2 22', 'M-42 -116 q -4 14 -2 24', 'M-30 -118 q -2 12 -2 20'], '#f0a23c', 2.4) + p(BELLY, '#132724') },
  wing: { label: 'wing', back: '#132724', svg: p(WING, '#a8431a') + inWing(p('M-50 -96 C -24 -90, 10 -90, 40 -100 L 44 -60 L -50 -60 Z', '#234a43') + quills('#e08a3a')) },
  tail: { label: 'tail', swing: 0.7, svg: p('M-46 -120 C -66 -168, -112 -176, -132 -140 C -146 -112, -136 -84, -120 -66 C -126 -96, -118 -124, -98 -130 C -82 -132, -66 -118, -54 -98 Z', GREEN) + p('M-48 -114 C -62 -146, -96 -152, -112 -124 C -120 -106, -114 -88, -104 -78 C -106 -100, -98 -114, -84 -114 C -70 -112, -62 -104, -54 -94 Z', '#2f625a') + strokes(['M-56 -120 C -76 -152, -108 -158, -124 -128'], '#58958a', 2.2) },
  legs: { label: 'legs', front: { drum: '#1d3b36', shank: '#e9b53c' }, back: { drum: '#132724', shank: '#c4922a' } },
}

const catalog = (id: string) => LOOK_ART.resolve(LOOK_ART.breedLook(id))
export const FARM_HENS = ['carijo', 'pescoco-pelado', 'canela-preta', 'angola', 'caipira'] as const
const NEW: Record<string, Parts> = { carijo, 'canela-preta': canela, 'pescoco-pelado': pelado, 'indio-gigante': indio }
/** the drawing of a bird of the sítio */
export const farmBird = (id: string): ChickenArtSet => (NEW[id] as ChickenArtSet | undefined) ?? catalog(id)
export const farmHen = (n: number) => FARM_HENS[n % FARM_HENS.length]
export const FARM_ROOSTER = 'indio-gigante'
