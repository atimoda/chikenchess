// SVG in rig units. Hats rest on the brim, glasses on the near eye, shoes on the sole.
import { msg } from '../i18n'
import { hatMarks, lensMarks, NO_WEAR, type GearWear } from './gear-wear'
import { PIG_HAT, PIG_MONOCLE, variantClass } from './beast-art'
import type { ChickenArtSet, ChickenLook } from './look-art'

type Crown = [x: number, y: number, scale: number, angle: number]
type Eyes = [x: number, y: number, rx: number, ry: number, distance: number, rise: number, farScale: number, arm: number, lift: number]
const g = (t: string, s: string) => `<g transform="${t}">${s}</g>`
const at = (x: number, y: number, s: string, k = 1, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, s)
const p = (d: string, c: string, op = 1) => `<path d="${d}" fill="${c}" opacity="${op}"/>`
const line = (d: string, c: string, w: number, op = 1) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`
const oval = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
const gold = '#e3b23c',
  light = '#fff0ad',
  ink = '#1b1d28',
  cream = '#fff6e2'
const original = g('scale(0.71) translate(27.839 211.806)', PIG_HAT)
const star = (x: number, y: number, r: number) => at(x, y, p('M0-10 2.5-3 10-3 4 1 6 8 0 4 -6 8 -4 1 -10-3 -2.5-3Z', gold), r / 10)
const hats: [string, string][] = [
  [msg('Cartola'), original],
  [
    msg('Boné'),
    p('M-23 1 Q-24-22-3-24 Q18-26 22-3 L14 2Z', '#af2332') +
      p('M-14-2 Q-14-23-1-24 Q18-25 22-3Z', '#e4403e') +
      p('M-20-4Q2-7 21-5Q32-5 37 0Q27 5 14 3Q-1 0-20 1Z', '#8d1c31') +
      p('M-20-4Q10-8 24-5L37-1Q28 2 14 0Q0-3-20-1Z', '#f25646') +
      line('M-3-23 Q5-22 6-7', '#aa2332', 1.1) +
      oval(-3, -24, 3, 1.6, '#891f2e') +
      star(12, -14, 4.5),
  ],
  [
    msg('Caubói'),
    p('M-22-3L-18-23Q-17-30-10-27Q-2-22 6-27Q16-31 18-21L22-2Z', '#a85426') +
      p('M-13-8L-11-19Q-10-24-4-21Q1-19 10-24Q14-25 16-17L18-8Z', '#cd7937') +
      p('M-21-11Q0-6 21-11L22-4Q0 2-22-5Z', '#492638') +
      p('M-36-12Q-28-3-13-4L18-4Q30-5 34-11Q38 5 16 6L-17 6Q-35 6-36-12Z', '#753521') +
      p('M-36-12Q-27-4-15-5H17Q27-4 34-11Q32 1 17 2Q-35 8-36-12', '#e19749') +
      star(5, -8, 6.2),
  ],
  [
    msg('Capacete de obra'),
    p('M-24-1Q-24-25 0-26Q22-26 24-1Z', '#ee9b13') +
      p('M-14-3Q-13-23 0-25Q18-24 20-3Z', '#ffca25') +
      p('M-3-27Q8-31 12-6L6-5Q4-23-3-27', '#ffe679') +
      line('M-17-7 Q-16-16-11-18', '#ffd956', 2.4) +
      p('M-26-5Q0-8 25-5L33-1Q32 3 20 3L-24 2Z', '#c47618') +
      p('M-26-6Q0-9 25-6L33-2Q15 0-26-2Z', '#ffcf28') +
      p('M-16-9H-9V-2H-16Z', '#ffde54'),
  ],
  [
    msg('Bruxo'),
    p('M-21 0Q-13-18-10-34Q-8-47 6-40L25-28Q27-24 18-26L6-29Q8-17 22 0Z', '#493775') +
      p('M-10-6Q-4-22-6-35Q-5-43 5-38L18-30Q-1-39 4-25L15-6Z', '#674ca2') +
      oval(0, 0, 33, 5.6, '#322454') +
      p('M-18-10Q1-7 17-11L21-4Q5 1-21-3Z', '#aa69b8') +
      star(-1, -19, 4) +
      star(-8, -12, 2) +
      star(8, -6, 4.8) +
      oval(23, -26, 2.7, 2.7, gold),
  ],
  [
    msg('Gorro'),
    p('M-23 0Q-25-21-8-26Q19-32 23-1Z', '#27619c') +
      p('M-12-6Q-14-27-5-26Q13-27 21-6Z', '#3d8cc8') +
      line('M-6-24Q-4-19-4-12M1-24Q6-19 7-12', '#68b4dd', 1.7) +
      oval(-7, -28, 7, 6.5, '#80c8e8') +
      p('M-24-8Q-5-13 23-9Q26-6 24 1Q1-2-24 3Q-27-2-24-8', '#174c82') +
      p('M-24-8Q-4-12 23-9L24-3Q-4-6-24 0Z', '#4ca5d8') +
      p('M10-8h6v7h-6Z', '#ffc057'),
  ],
  [
    msg('Chef'),
    p('M-19 1L-20-14C-35-14-34-36-18-34C-14-47 4-46 9-39C26-45 36-25 22-17L20 1Z', '#d6d4cf') +
      p('M-15-8L-18-18Q-29-19-27-29Q-25-36-16-33Q-9-48 9-37Q22-44 28-30Q30-21 18-17L16-8Z', '#fffdf3') +
      line('M-9-11L-11-20M8-12L11-22', '#dfded9', 2.1) +
      p('M-20-9Q0-13 21-10L20 1Q0-1-19 2Z', '#fffaec'),
  ],
  [
    msg('Pescador'),
    p('M-22-6L-18-24Q-2-30 17-25L22-6Z', '#396550') +
      p('M-10-23Q-2-26 17-24L20-10H-12Z', '#51886b') +
      p('M-22-11Q0-7 21-12L23-5L-23-4Z', '#e2b85d') +
      p('M-22-7Q0-4 22-7L32 4Q4 0-31 5Z', '#285143') +
      p('M-22-7Q0-4 22-7L28 0Q1-3-27 2Z', '#619773') +
      oval(9, -17, 1.8, 1.5, '#224736') +
      oval(14, -17.5, 1.6, 1.5, '#224736'),
  ],
  [
    msg('Lanterninha'),
    p('M-20-3L-21-19Q0-27 21-19L20-3Z', '#8c1c33') +
      p('M-13-4L-14-21Q4-25 21-19L20-3Z', '#b52a43') +
      p('M-21-19Q0-27 21-19Q0-12-21-19Z', '#cf4660') +
      line('M-20.5-15Q0-8 20.5-15M-20-6Q0 1 20-6', '#ffd467', 2.3) +
      p('M-14-4Q4 1 21-6Q32-4 34 1Q20 5 4 3Q-8 2-14-4Z', '#3a1422') +
      p('M4-1Q20-1 29-2Q20 2 6 1Z', '#7d3a4c') +
      star(6, -11, 4.6) +
      line('M-19-3Q-19 7-9 12', '#e3b23c', 1.6),
  ],
  // the caretaker's peaked cap: navy wool wider than its band, a yellow braid and a dark visor
  [
    msg('Boina do Zelador'),
    p('M-20-12Q-29-18-26-22Q-18-31 4-30Q27-29 30-20Q30-15 21-11Q0-3-20-12Z', '#26324a') +
      p('M-14-14Q-20-20-14-25Q-4-30 8-29Q27-28 30-20Q29-16 21-12Z', '#3d4f6d') +
      p('M-24-22Q-14-30 4-29Q22-28 28-21Q14-24 0-24Q-14-24-24-22Z', '#566b8d') +
      p('M-20-13Q0-7 21-12L21-3Q0 3-20-3Z', '#2c3a54') +
      line('M-20-10Q0-4 21-9M-20-5Q0 1 21-4.5', '#e8bd45', 1.9) +
      p('M-10-2Q6 2 21-5Q32-4 35 2Q22 7 6 4Q-5 3-10-2Z', '#171a24') +
      p('M6 0Q20 0 30-1Q21 3 8 2Z', '#4b5468') +
      oval(8, -14, 4.6, 5, '#b88a2c') +
      oval(8, -14.4, 3.2, 3.6, '#f1cf6b') +
      line('M8-16.4V-12.4', '#8a6420', 1.3),
  ],
  // the four of the chess tables (lib/chess-prizes.ts). The king of the white pieces: ivory, with its cross
  [
    msg('Coroa de rei'),
    at(
      0,
      0,
      p('M-15-6Q-21-22-25-27Q-12-34 0-34Q12-34 25-27Q21-22 15-6Z', '#cdbb98') +
        p('M-12-7Q-17-21-20-26Q-10-32 0-32Q10-32 14-29Q9-20 7-7Z', '#f3e8cf') +
        p('M-25-27Q0-36 25-27Q0-21-25-27Z', '#fffaf0') +
        line('M-13-9Q-16-19-19-25', '#fffdf6', 2) +
        p('M-3-32V-37H-8V-42H-3V-47H3V-42H8V-37H3V-32Z', '#e3b23c') +
        p('M-3-33V-37H-8V-39H0V-47H-3V-42H-8V-37H-3Z', '#ffe08a') +
        p('M-19-8Q0-3 19-8L21-1Q0 6-21-1Z', '#b79f74') +
        p('M-19-8Q0-3 19-8L19.6-5Q0 0-19.6-5Z', '#efe1c2'),
      0.9,
    ),
  ],
  // the king of the black pieces, knocked over on her head
  [
    msg('Rei tombado'),
    oval(-2, 2, 25, 3, '#12131b') +
      at(
        0,
        -6,
        p('M-29-8Q-32-8-32 0Q-32 8-29 8L-23 8Q-21 5-21 0Q-21-5-23-8Z', '#2b2d3c') +
          p('M-23-6Q-8-3 6-6L16-10Q20 0 16 10L6 6Q-8 3-23 6Z', '#2b2d3c') +
          p('M-29-8L-23-8Q-22-6-22-4Q-8-1 6-4L17-8Q18-4 18-2Q0-4-31-3Q-31-8-29-8Z', '#585c76') +
          line('M7-6.5Q9 0 7 6.5M-20-5.5Q-18 0-20 5.5', '#8d92b0', 1.3) +
          p('M18-2.4H22V-7H26V-2.4H31V2.4H26V7H22V2.4H18Z', '#c9973a') +
          p('M18-2.4H22V-7H26V-2.4H31V-.4H18Z', '#f4cf74'),
        1,
        -7,
      ),
  ],
  // the cracked shell's own points are the crown's
  [
    msg('Coroa de ovo'),
    p('M-22-1L-25-21L-16-13L-11-30L-3-15L4-33L10-15L18-28L20-12L26-19L22-1Z', '#d9cdb6') +
      p('M-22-1L-25-21L-16-13L-11-30L-3-15L4-33L7-15Q9-8 7 1Z', '#fffaf0') +
      line('M-15-8L-11-13L-8-7M12-6L15-12L18-7', '#bba98a', 1.1) +
      p('M-22-5Q0 1 22-5L22 0Q0 6-22 0Z', '#c98f22') +
      p('M-22-5Q0 1 22-5L22-3Q0 3-22-3Z', '#ffd967') +
      [[-11, -31], [4, -34], [18, -29]].map(([x, y]) => at(x, y, oval(0, 0, 3.4, 4.4, '#e0a526') + oval(-0.8, -1, 1.7, 2.3, '#ffe99b'))).join(''),
  ],
  [
    msg('Ovo frito'),
    p('M-30 1Q-37-6-26-10Q-22-19-9-16Q2-24 13-17Q26-19 28-9Q38-5 31 2Q26 8 22 2Q17-1 14 4Q10 13 6 4Q0 0-8 3Q-22 8-30 1Z', '#d8d2c4') +
      p('M-29-1Q-34-6-25-10Q-21-18-9-15.500Q2-23 13-16.500Q25-18 27-9Q35-5 30-.5Q25 4 21-1Q16-3 12 1Q9 7 6 1Q0-3-8 0Q-21 4-29-1Z', '#fffdf6') +
      p('M-13-11A15 13 0 0 1 17-11Q17-6 2-6Q-13-6-13-11Z', '#e58a12') +
      p('M-12-12A13.5 11.5 0 0 1 14-13Q8-8-12-12Z', '#ffc02e') +
      line('M-6-17Q-2-21 4-21', '#fff1b0', 2.4) +
      line('M-26-7Q-24-10-21-11M22-9Q26-8 27-6', '#e9dfca', 1.4),
  ],
]

const frames = [msg('Aro de ouro'), msg('Matrix'), msg('Óculos de Itu'), msg('Redondos'), msg('Aviador'), msg('Monóculo'), msg('Proteção'), msg('Binóculo de ópera'), msg('Óculos xadrez')]
const shapes = [
  'M-10-1C-10-8-6-9 0-9C7-9 10-7 10-1C10 5 6 10 0 10C-6 10-10 5-10-1Z',
  'M-10-1C-10-6 8-6 10-2C12 4-6 7-10 0Z',
  'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  'M-10-3Q-10-8-5-8L5-8Q12-8 9 1C7 10 0 11-5 7Q-10 3-10-3Z',
  'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  'M-10-5Q-10-8-6-8H6Q11-8 10-3L9 4Q8 9 1 7L-6 7Q-10 7-10-5Z',
]
// the opera glasses, held up to the eyes: brass barrels with a mother-of-pearl grip and a handle
function operaGlasses([x, y, r, , d, dy, far]: Eyes) {
  const barrel =
    p('M-9-8L4-7L4 7L-9 8Z', '#f4ead8') + p('M-9 2L4 2L4 7L-9 8Z', '#d8c6b4') + line('M-5-7.6V7.6M0-7.2V7.2', '#e6b8c4', 1.2) +
    p('M4-6L15-9V9L4 6Z', '#d9a63a') + p('M4-6L15-9V-3L4-2Z', light) + p('M15-10H18V10H15Z', '#a8741f') + p('M-12-9H-9V9H-12Z', '#a8741f') + oval(18, 0, 1.6, 8, '#9fd0e4')
  const grip = line('M-2 7Q-4 24-15 36', '#8a5a1c', 3.6) + line('M-2 7Q-4 24-15 36', '#f0c65a', 2)
  const k = r / 10
  return at(x, y, (d ? at(d, dy, barrel, k * far) + line(`M0 0L${d} ${dy}`, '#a8741f', 3 * k) : '') + at(0, 0, grip + barrel, k * 1.05))
}
// thick frames, checkered black and white (the squares are the dashes of a second stroke)
function checkeredGlasses([x, y, r, ry, d, dy, far, arm, up]: Eyes) {
  const k = r / 10, a = 1.12 * k, b = ry / 10 * 1.12
  const check = (path: string, w: number) => line(path, ink, w + 1.4) + `<path d="${path}" fill="none" stroke="${cream}" stroke-width="${w}" stroke-dasharray="3.4 3.4"/>`
  const lens = (cx: number, cy: number, m: number) => g(`translate(${cx} ${cy}) scale(${a * m} ${b})`, p(CHECKERED, '#12131b', 0.5) + line('M-6-3Q-5-5-1-5', '#fff', 1.3, 0.8) + check(CHECKERED, 3))
  const x1 = d ? Math.min(0, (d - 10 * a * (1 + far) - k * 3) * 0.52) : 0, edge = x1 - 10 * a
  return at(x, y, check(`M${-arm} ${-up}L${edge} ${-3 * b}`, 2.4 * k) +
    (d ? line(`M${x1 + 9 * a} ${-3 * b}L${d - x1 - 9 * a * far} ${dy - 3 * b}`, ink, 3.4 * k) + lens(d - x1, dy, far) : '') + lens(x1, 0, 1))
}
const CHECKERED = 'M-10-7H10L8 4Q7 8 2 8H-2Q-7 8-8 4Z'
function glasses(i: number, fit: Eyes) {
  if (i < 0) return ''
  if (i === 7) return operaGlasses(fit)
  if (i === 8) return checkeredGlasses(fit)
  const [x, y, r, ry, d, dy, far, arm, up] = fit,
    side = !d,
    itu = i === 2,
    neo = i === 1,
    mono = i === 5,
    avi = i === 4,
    sport = i === 6
  const size = [1.04, 1.08, 1.89, 0.97, 1.07, 1.05, 1.12][i]
  const col = ['#b97d36', '#11131a', '#ed303c', '#302539', '#d89a37', '#e4af38', '#30455d'][i],
    w = [0.77, 1.1, 2.12, 1.72, 1, 1.45, 2][i]
  const a = r * size,
    b = ry * size * (neo ? 1.13 : 1),
    k = r / 10,
    x1 = side || mono ? 0 : Math.min(0, (d - a * (1 + far) - k * 3) * 0.52),
    x2 = d - x1
  const y1 = 0,
    y2 = dy
  function lens(cx: number, cy: number, ratio: number, back = false) {
    const path = shapes[i]
    const glass =
      (i === 0 ? line(path, '#8b562b', 1.13) + line(path, '#ffde92', 0.81) : '') +
      p(path, neo ? '#11131a' : avi ? '#273143' : sport ? '#8ae2fe' : '#dcfaff', neo || avi ? 1 : sport ? 0.35 : i === 0 ? 0.13 : 0.18)
    const glint = neo
      ? p('M-8-1Q-6-4 1-3L-3 0Z', '#404857')
      : avi
        ? p('M-9-2L-7-6H3L-5 4Z', '#566682') + p('M-2 5L6-6H8Z', '#78869a')
        : line('M-7-3 Q-6-6-2-7', '#fff', i === 0 ? 0.9 : 1.2, 0.85)
    const trim = i === 0 || avi || mono ? line('M-9-5Q-7-9 0-9', light, 0.6) + line('M3 9L6 8', cream, 0.55) : ''
    return g(
      `translate(${cx} ${cy}) scale(${(a * ratio) / 10} ${b / 10})`,
      back && avi ? g('scale(-1 1)', glass + line(path, col, w) + glint) : glass + (i === 0 ? '' : line(path, col, w)) + glint + trim,
    )
  }
  const s = mono
    ? ''
    : line(`M${-arm} ${-up} Q${-arm * 0.7} ${-up - 2 * k} ${x1 - a * 0.93} ${-b * 0.2}`, col, k * (sport ? 6 : itu ? 2.7 : neo ? 1.4 : w)) +
      (i === 0 ? line(`M${-arm * 0.84} ${-up - 0.5 * k}L${x1 - a} ${-b * 0.2 - 0.4 * k}`, light, k * 0.4) : '')
  const bridge =
    side || mono
      ? ''
      : line(
          `M${x1 + a * 0.94} ${-b * 0.11} Q${(x1 + a + x2 - a * far) / 2} ${dy / 2 - b * 0.53} ${x2 - a * far * 0.94} ${dy - b * 0.12}`,
          col,
          k * (itu ? 2.8 : sport ? 4 : w),
        )
  const chain = mono ? line('M-7 7Q-16 25-3 35', '#9d671e', 1.25) + line('M-7 7Q-16 25-3 35', '#ffda72', 0.8) + oval(-7, 7, 1.7, 1.7, gold) : ''
  const hinge = mono ? '' : oval(x1 - a, -b * 0.2, k * (itu ? 1.9 : 1.25), k * (itu ? 2 : 1.1), i === 0 ? gold : col)
  return at(
    x,
    y,
    s +
      bridge +
      (avi && !side ? line(`M${x1} ${-b * 0.82}L${x2} ${dy - b * 0.82}`, col, k) : '') +
      (mono || side ? '' : lens(x2, y2, far, true)) +
      lens(x1, y1, 1) +
      hinge +
      at(0, 0, chain, a / 10),
  )
}
// a slip-on's squares, following the shoe
const checks = [[-8, -7.5], [-1, -7.8], [6, -8.2], [13, -5.5], [-4.5, -4.5], [2.5, -4.6], [9.5, -4.6]].map(([x, y]) => p(`M${x - 1.75}${y - 1.6}h3.500v3.200h-3.500Z`, ink)).join('')
const shoes = [msg('Social'), msg('Bota curta'), msg('Bota de obra'), msg('Tênis'), msg('Galocha'), msg('Polainas'), msg('Tênis xadrez')]
function shoe(i: number, far: boolean, scale: number, tall: boolean) {
  const [base, shade, shine, sole] = [
    [ink, '#101221', '#5a5f77', '#78452e'],
    ['#a3562d', '#6a3221', '#de8e4c', '#41242a'],
    ['#ffc02a', '#cd7315', '#ffed82', '#302831'],
    ['#df3e37', '#a92532', '#ff8a6f', '#ede1c6'],
    ['#34465c', '#1a263c', '#6b87a0', '#121c2a'],
    [ink, '#101221', '#5a5f77', '#0c0d16'],
    [cream, '#d9cdb8', '#ffffff', '#df3e37'],
  ][i]
  const h = [10, 18, 30, 12, 31, 17, 12][i],
    boot = i === 2 || i === 4
  let top = p(`M-10-5L-11 -${h}Q-1 -${h - 2} 9 -${h}L9-6Z`, base) + p(`M-10-6L-11 -${h}L-6 -${h - 1}L-5-5Z`, shade)
  if (boot) top += p(`M-11 -${h}q10 1.8 21 0v4q-11 1.8-21 0Z`, i === 2 ? '#76472d' : shade) + line('M5-23L5-13', shine, 1.8)
  if (i === 1) top += p('M-7-16H2L1-10Q-3-6-6-10Z', shade) + p('M-10-17L-12-21H-9L-7-17Z', shade)
  if (i === 2) top += line('M0-21L8-20M0-17L8-16M0-13L8-12', '#70401e', 1.5)
  if (i === 5) top = p('M-11-3L-10.5-17Q-1-15 8.5-17L11-6Q6-3 4-3Z', '#fbf4e6') + p('M-11-3L-10.5-17L-6-16L-5-3Z', '#d9cdb8') + [-14, -10, -6].map((y) => oval(5, y, 1.1, 1.1, '#1b1d28')).join('')
  const foot =
    p('M-10-10Q-5-8 4-11L8-11Q10-7 17-7Q24-6 23-2L-10-2Z', base) + p('M-10-10L-6-9Q-6-5-2-3H-10Z', shade) + line('M14-5Q18-6 20-4', shine, 1.4)
  const details =
    i === 3
      ? p('M-9-8L-4-8L2-5L10-8L5-3H-6Z', cream) + p('M15-7Q24-7 23-2H17Z', cream) + line('M2-10L6-8M6-11L10-9', cream, 1.4)
      : i === 0
        ? line('M0-9L4-7M4-10L8-8', shine, 1)
        : i === 5
          ? p('M-9-10Q-3-8 5-11L12-8Q8-3 2-2L-8-2Z', '#fbf4e6') + line('M-2-2Q0 2 4-2', '#1b1d28', 1.2)
          : i === 6
            ? checks + p('M15-7Q24-7 23-2H17Z', cream)
            : ''
  let bottom = p('M-10-3H23Q25 0 20 0H-10Z', sole)
  if (boot) bottom += p('M-10-2v2h6v-2m4 0v2h5v-2m4 0v2h5v-2m4 0v2h4v-2', sole)
  // The cuff rotates with the shin, the toe with the foot. Only tall shafts grow.
  const tone = (svg: string) =>
    far
      ? svg.replace(
          /#[0-9a-f]{6}/gi,
          (c) =>
            '#' +
            c
              .slice(1)
              .match(/../g)!
              .map((x) =>
                Math.floor(parseInt(x, 16) * 0.71)
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        )
      : svg
  return {
    shaft: g(`scale(${scale} ${scale * (boot && tall ? 1.25 : 1)})`, tone(top)),
    foot: g(`scale(${scale})`, tone(foot + details + bottom)),
  }
}
function hat(i: number, [x, y, k, a]: Crown) {
  return i < 0 ? '' : at(x, y, hats[i][1], k, i === 0 ? a + 8 : a)
}
const marked = (i: number, n: number, [x, y, k, a]: Crown) => i < 0 || n <= 0 ? '' : at(x, y, hatMarks(n), k, a)
const worn = (i: number, n: number, [x, y, rx]: Eyes) => i < 0 || n <= 0 ? '' : at(x, y, lensMarks(n), rx / 10)
type Profile = 'galinha' | 'porco' | 'raposa' | 'chick' | 'piglet' | 'kit'
const profiles: Record<Profile, [Crown, Eyes, number]> = {
  galinha: [[44, -202, 0.74, -5], [51, -192, 7.2, 7.2, 0, 0, 0, 23, 2], 0.71],
  porco: [[-27.84, -211.81, 1 / 0.71, -8], [-26.12, -177.94, 12.4, 13.1, 25.26, -7.46, 0.72, 41, 9], 1.01],
  raposa: [[-4, -187, 0.99, -5], [-3.6, -161, 11.4, 9.9, 25.5, -1.5, 0.71, 34, 9], 0.79],
  chick: [[42, -167, 0.99, -5], [52, -154, 10, 10, 0, 0, 0, 34, 2], 0.66],
  piglet: [[12, -177, 1.45, -6], [23.22, -148.5, 16, 16, 0, 0, 0, 56, 7], 0.72],
  kit: [[10, -180, 1.24, -4], [30.87, -151.65, 14.1, 14, 0, 0, 0, 57, 6], 0.7],
}

export const ACCESSORY_SLOTS = ['hat', 'glasses', 'shoes'] as const
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number]
export type Accessories = Record<AccessorySlot, string>
export const ACCESSORY_LABEL = { hat: msg('Chapéus'), glasses: msg('Óculos'), shoes: msg('Calçados') }
const ids: Record<AccessorySlot, string[]> = {
  hat: ['topHat', 'cap', 'cowboy', 'helmet', 'wizard', 'beanie', 'chef', 'bucket', 'usher', 'caretaker', 'king', 'fallenKing', 'eggCrown', 'friedEgg'],
  glasses: ['gold', 'matrix', 'itu', 'round', 'aviator', 'monocle', 'goggles', 'opera', 'checkered'],
  shoes: ['dress', 'ankle', 'work', 'sneakers', 'rain', 'spats', 'checkered'],
}
export const ACCESSORIES = {
  hat: hats.map(([label, svg], i) => ({ id: ids.hat[i], label, svg, view: '-42 -47 84 60' })),
  glasses: frames.map((label, i) => ({ id: ids.glasses[i], label, svg: glasses(i, [-13, 0, 10, 10, 26, 0, 1, 18, 2]), view: '-46 -26 92 52' })),
  shoes: shoes.map((label, i) => {
    const { shaft, foot } = shoe(i, false, 1, false)
    return { id: ids.shoes[i], label, svg: shaft + foot, view: '-18 -36 49 41' }
  }),
}
/** The accessories that are not everyone's: won in the campaign's phases (lib/campaign-rewards.ts) and at the chess tables (lib/chess-prizes.ts), never sold. */
export const WON_ACCESSORIES: ReadonlySet<string> = new Set(['hat:usher', 'hat:caretaker', 'glasses:opera', 'shoes:spats', 'hat:king', 'hat:fallenKing', 'hat:eggCrown', 'hat:friedEgg', 'glasses:checkered', 'shoes:checkered'])
export function accessoriesOf(src: Partial<Record<AccessorySlot, unknown>>): Accessories {
  const get = (key: AccessorySlot) => {
    const v = src[key]
    return typeof v === 'string' && ids[key].includes(v) ? v : 'none'
  }
  return { hat: get('hat'), glasses: get('glasses'), shoes: get('shoes') }
}

// The two pieces that come with the banker are ordinary breed parts. An accessory
// covers one at a time. Taking it off also removes the matching native piece.
export function wornAccessory(look: ChickenLook, key: AccessorySlot, kid = false) {
  const id = accessoriesOf(look)[key]
  if (id !== 'none' || kid) return id
  if (key === 'hat' && look.comb === 'porco-capitalista') return 'topHat'
  if (key === 'glasses' && look.wattle === 'porco-capitalista') return 'monocle'
  return 'none'
}
export function toggleAccessory(look: ChickenLook, key: AccessorySlot, id: string, kid = false): ChickenLook {
  const remove = wornAccessory(look, key, kid) === id
  const next = { ...look, [key]: remove ? 'none' : id }
  if (remove && !kid) {
    if (key === 'hat' && look.comb === 'porco-capitalista') next.comb = 'porco-rosa'
    if (key === 'glasses' && look.wattle === 'porco-capitalista') next.wattle = 'porco-rosa'
  }
  return next
}
export type Footwear = { shaft: string; foot: string }
export type Outfit = { head: string; hat: boolean; shoes?: { F: Footwear; B: Footwear } }
function pair(index: number, k: number, tall: boolean) {
  return index < 0 ? undefined : { F: shoe(index, false, k, tall), B: shoe(index, true, k, tall) }
}

/** The look without the pieces that were knocked off her head, and the banker's own ones as accessories once they are marked. */
export function lookWithWear(look: ChickenLook, wear: GearWear): ChickenLook {
  let out = look
  for (const key of ['hat', 'glasses'] as const) {
    const id = wear[key] ? wornAccessory(out, key) : 'none'
    if (id !== 'none') out = wear[key] < 0 ? toggleAccessory(out, key, id) : { ...out, [key]: id }
  }
  return out
}
/** The size of a hat or of glasses on her head: rig units per unit of its art (a person's: heads per unit). */
export function gearSize(look: ChickenLook, key: 'hat' | 'glasses') {
  const kind = variantClass(look.torso)
  if (kind === 'humano') return key === 'hat' ? HUMAN_HAT[2] / 34 : 8.4 / 340
  const [crown, eyes] = profiles[kind === 'porco' || kind === 'raposa' ? kind : 'galinha']
  return key === 'hat' ? crown[2] : eyes[2] / 10
}
const HUMAN_HAT: Crown = [0, -25, 1.21, -5]

// Apply once per change of look. wear: the shots the hat and the glasses have taken, drawn on them. The resulting art is shared by thumbnails and the live rig.
export function dressArt(A: ChickenArtSet, look: ChickenLook, kid = false, wear: GearWear = NO_WEAR): ChickenArtSet {
  const h = ids.hat.indexOf(look.hat),
    f = ids.glasses.indexOf(look.glasses),
    s = ids.shoes.indexOf(look.shoes)
  if (h < 0 && f < 0 && s < 0) return A
  if (A.torso.human) {
    const fit: Eyes = [f === 2 ? 4.8 : 6.12, -1.7, 8.4, 8.6, 17, 0, 0.79, 31, 6]
    const head = at(0, 0, glasses(f, fit) + worn(f, wear.glasses, fit) + hat(h, HUMAN_HAT) + marked(h, wear.hat, HUMAN_HAT), 1 / 34)
    return { ...A, outfit: { head, hat: h >= 0, shoes: pair(s, 1, true) } }
  }
  const kind = A.playerChick ? 'galinha' : variantClass(look.torso)
  const type: Profile = kind === 'porco' ? (kid ? 'piglet' : 'porco') : kind === 'raposa' ? (kid ? 'kit' : 'raposa') : kid ? 'chick' : 'galinha'
  let [crown, eyes, k] = profiles[type]
  let face = A.face
  if (type === 'galinha' && look.face === 'angola') {
    crown = [46, -201, 0.63, -6]
    eyes = [51, -192, 7, 7, 0, 0, 0, 17, 2]
  }
  if (h >= 0 && type === 'galinha' && ['sedosa', 'polonesa'].includes(look.face)) {
    crown = [40, -210, 0.91, -6]
    face = { ...face, svg: `<svg x="-25" y="-212" width="130" height="115" viewBox="-25 -212 130 115" overflow="hidden">${face.svg}</svg>` }
  }
  if (f === 1 && face.behindGlasses) face = { ...face, svg: face.behindGlasses }
  if (f === 2) {
    const dx = type === 'porco' ? -3.7 : type === 'raposa' ? -2 : 0
    const dy = h < 0 ? 0 : type === 'chick' || type === 'piglet' ? 4 : type === 'galinha' ? 1.7 : 0
    eyes = [...eyes]
    eyes[0] += dx
    eyes[1] += dy
  }
  const hatArt = h < 0 ? (A.comb.over ?? '') : (h === 0 && type === 'porco' ? PIG_HAT : hat(h, crown)) + marked(h, wear.hat, crown)
  const lenses = (f === 5 && type === 'porco' ? PIG_MONOCLE : glasses(f, eyes)) + worn(f, wear.glasses, eyes)
  const over = f === 2 ? lenses + hatArt : hatArt + lenses
  return {
    ...A,
    face,
    comb: { ...A.comb, svg: h < 0 ? A.comb.svg : '', over },
    wattle: f >= 0 && type === 'porco' ? { ...A.wattle, svg: '' } : A.wattle,
    hideEye: f === 1 && !face.ownEyes,
    outfit: { head: over, hat: h >= 0, shoes: pair(s, k, kind !== 'porco') },
  }
}
