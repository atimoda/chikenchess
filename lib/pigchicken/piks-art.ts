// The art of the Piks (lib/pigchicken/piks.ts), as SVG strings: the bill seen in detail (the Pig, "o Capitalista", in
// the place of a president), the small bill of the world with the Pig's snout as the money's symbol (the $ between
// the two nostrils), a bill bending in the air, the pile on the floor (as thick as what it is worth) and the money
// bag, whole and torn, a little see-through so the bills inside show. Pure strings and numbers: the canvas side is
// in components/pigchicken/draw/piks.ts. The same bill with the chicken as the president is kept for later in
// data/pigchicken/piks/nota-galinha.svg.
import { BAG_BILLS_MAX, pileLayers } from './piks'

const f = (n: number) => +n.toFixed(2)
const G = { ink: '#1d5a2c', dark: '#2c7a3b', mid: '#4fa64d', light: '#a9d98f', pale: '#d9efc4', paper: '#e9f6da' }
const BILL = { body: ['#58c04f', '#4db046', '#43a03f'], panel: ['#a5e58c', '#96d97f', '#86cb73'], edge: '#1f6a2c' }

// the Capitalist: the Pig as a president, in a suit, with a monocle; drawn around 0,0, inside an oval 62 x 78
function pigPresident() {
  const hatchL: string[] = [], hatchR: string[] = []
  for (let i = 0; i < 4; i++) { hatchL.push(`M${-37 + i * 1.2} ${-4 + i * 5} q4 3 8 1`); hatchR.push(`M${29 - i * 1.2} ${-4 + i * 5} q4 2 8 -1`) }
  return `
  <g stroke-linejoin="round" stroke-linecap="round">
    <path d="M-68 86 C-64 56 -44 46 -22 42 L0 66 L22 42 C44 46 64 56 68 86 Z" fill="${G.ink}"/>
    <path d="M-22 42 L0 66 L22 42 L15 32 L0 44 L-15 32 Z" fill="${G.paper}" stroke="${G.ink}" stroke-width="1.6"/>
    <path d="M0 45 L6.5 53 L4 82 L-4 82 L-6.5 53 Z" fill="${G.dark}" stroke="${G.ink}" stroke-width="1.4"/>
    <path d="M-22 42 L-37 60 L-16 63 L0 66 M22 42 L37 60 L16 63 L0 66" fill="none" stroke="${G.mid}" stroke-width="1.6"/>
    <path d="M-27 -30 C-50 -44 -52 -66 -40 -66 C-28 -64 -14 -52 -10 -40 Z" fill="${G.light}" stroke="${G.ink}" stroke-width="2"/>
    <path d="M-30 -36 C-42 -46 -44 -58 -39 -59 C-32 -56 -24 -48 -19 -41 Z" fill="${G.dark}"/>
    <path d="M27 -30 C50 -44 52 -66 40 -66 C28 -64 14 -52 10 -40 Z" fill="${G.light}" stroke="${G.ink}" stroke-width="2"/>
    <path d="M30 -36 C42 -46 44 -58 39 -59 C32 -56 24 -48 19 -41 Z" fill="${G.dark}"/>
    <path d="M-35 -20 C-38 -50 38 -50 35 -20 C45 -4 42 24 20 31 C9 36 -9 36 -20 31 C-42 24 -45 -4 -35 -20 Z" fill="${G.paper}" stroke="${G.ink}" stroke-width="2"/>
    <path d="${hatchL.join(' ')} ${hatchR.join(' ')}" fill="none" stroke="${G.mid}" stroke-width="1.3"/>
    <path d="M-9 -45 C-4 -52 6 -52 11 -46 M-2 -44 C2 -49 8 -48 12 -43" fill="none" stroke="${G.dark}" stroke-width="1.5"/>
    <path d="M-12 26 Q0 33 12 26" fill="none" stroke="${G.ink}" stroke-width="1.8"/>
    <path d="M-16 33 Q0 41 16 33" fill="none" stroke="${G.mid}" stroke-width="1.3"/>
    <ellipse cx="0" cy="6" rx="19" ry="14" fill="${G.light}" stroke="${G.ink}" stroke-width="2"/>
    <ellipse cx="-7" cy="6" rx="3.4" ry="5.6" fill="${G.ink}"/><ellipse cx="7" cy="6" rx="3.4" ry="5.6" fill="${G.ink}"/>
    <path d="M-13 -3 Q0 -8 13 -3" fill="none" stroke="${G.mid}" stroke-width="1.2"/>
    <circle cx="-15" cy="-17" r="3.5" fill="${G.ink}"/><circle cx="-14" cy="-18.2" r="1" fill="#fff"/>
    <circle cx="15" cy="-17" r="3.5" fill="${G.ink}"/><circle cx="16" cy="-18.2" r="1" fill="#fff"/>
    <path d="M-24 -27 L-8 -23.5 M24 -28 L8 -24.5" stroke="${G.ink}" stroke-width="2.6"/>
    <circle cx="15" cy="-17" r="9" fill="#fff" fill-opacity="0.35" stroke="${G.ink}" stroke-width="1.8"/>
    <path d="M22 -11 C36 4 38 30 28 50" fill="none" stroke="${G.dark}" stroke-width="1.1" stroke-dasharray="2.2 1.6"/>
  </g>`
}
// the pig's nose as the money's symbol: a snout with the $ between the two nostrils; around 0,0
function snoutSeal(r: number, fill: string, edge: string, w: number) {
  return `<ellipse rx="${f(r * 1.22)}" ry="${r}" fill="${fill}" stroke="${edge}" stroke-width="${w}"/>
    <ellipse cx="${f(-r * 0.66)}" rx="${f(r * 0.17)}" ry="${f(r * 0.33)}" fill="${edge}"/><ellipse cx="${f(r * 0.66)}" rx="${f(r * 0.17)}" ry="${f(r * 0.33)}" fill="${edge}"/>`
}

// ---------- the bill seen in detail (the Itens panel): 470 x 200 ----------
export const PIK_NOTE_BOX = { w: 470, h: 200 }
/** the whole <svg> of a bill of `value` */
export function pikNoteSvg(value = 1): string {
  const W = PIK_NOTE_BOX.w, H = PIK_NOTE_BOX.h
  let guil = ''
  for (let i = 0; i < 26; i++) guil += `<ellipse cx="${W / 2}" cy="${H / 2}" rx="${f(214 - i * 2.2)}" ry="${f(8 + i * 3.1)}" fill="none" stroke="${G.mid}" stroke-width="0.5" opacity="0.5"/>`
  let rays = ''
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; rays += `M${f(235 + Math.cos(a) * 66)} ${f(100 + Math.sin(a) * 82)} L${f(235 + Math.cos(a) * 74)} ${f(100 + Math.sin(a) * 90)} ` }
  const corner = (x: number, y: number) => `<g transform="translate(${x} ${y})"><circle r="21" fill="${G.dark}" stroke="${G.ink}" stroke-width="2"/><circle r="16.5" fill="none" stroke="${G.light}" stroke-width="1"/><text y="8" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${value > 99 ? 15 : value > 9 ? 20 : 24}" fill="${G.paper}">${value}</text></g>`
  const seal = (x: number, y: number) => `<g transform="translate(${x} ${y})"><ellipse rx="35" ry="29" fill="none" stroke="${G.dark}" stroke-width="2"/>${snoutSeal(23.5, G.light, G.dark, 1.4)}<text y="11" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="31" fill="${G.ink}">$</text></g>`
  const word = (x: number, y: number, text: string, small = false) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia, serif" ${small ? `font-style="italic" font-size="9.5" letter-spacing="1" fill="${G.dark}"` : `font-weight="700" font-size="11" letter-spacing="2" fill="${G.ink}"`}>${text}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
    <defs><clipPath id="pik-oval"><ellipse cx="235" cy="100" rx="60" ry="76"/></clipPath><clipPath id="pik-inner"><rect x="16" y="16" width="${W - 32}" height="${H - 32}" rx="6"/></clipPath></defs>
    <rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="10" fill="${G.mid}" stroke="${G.ink}" stroke-width="3"/>
    <rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="7" fill="none" stroke="${G.light}" stroke-width="1.5" stroke-dasharray="2 3"/>
    <rect x="16" y="16" width="${W - 32}" height="${H - 32}" rx="6" fill="${G.pale}" stroke="${G.ink}" stroke-width="2"/>
    <g clip-path="url(#pik-inner)">${guil}</g>
    <path d="${rays}" stroke="${G.dark}" stroke-width="1.6"/>
    <ellipse cx="235" cy="100" rx="66" ry="82" fill="${G.dark}" stroke="${G.ink}" stroke-width="2"/>
    <ellipse cx="235" cy="100" rx="60" ry="76" fill="${G.light}"/>
    <g clip-path="url(#pik-oval)"><g transform="translate(235 106) scale(0.98)">${pigPresident()}</g></g>
    <ellipse cx="235" cy="100" rx="60" ry="76" fill="none" stroke="${G.ink}" stroke-width="1.5"/>
    <path d="M196 166 L274 166 L282 176 L274 186 L196 186 L188 176 Z" fill="${G.paper}" stroke="${G.ink}" stroke-width="1.6"/><text x="235" y="181" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="14" letter-spacing="3" fill="${G.ink}">PIKS</text>
    ${corner(46, 46)}${corner(W - 46, 46)}${corner(46, H - 46)}${corner(W - 46, H - 46)}
    ${seal(112, 100)}${seal(W - 112, 100)}
    ${word(112, 40, 'PIG')}${word(W - 112, 40, 'BANK')}${word(112, 168, 'in pig', true)}${word(W - 112, 168, 'we trust', true)}
  </svg>`
}

// ---------- the bill of the world (on the floor, in the air, inside the bag): 40 x 20 around its middle ----------
export const PIK_BILL = { w: 40, h: 20 }
/** shade 0..2 darkens it a little (the ones under the others) */
export function pikBillSvg(shade = 0): string {
  const body = BILL.body[shade] ?? BILL.body[0], panel = BILL.panel[shade] ?? BILL.panel[0], edge = BILL.edge
  return `<g><rect x="-20" y="-10" width="40" height="20" rx="2.2" fill="${body}" stroke="${edge}" stroke-width="1.6"/>
    <rect x="-16" y="-6.4" width="32" height="12.8" rx="1.2" fill="${panel}"/>
    ${snoutSeal(5.7, body, edge, 1.1)}
    <path d="M1.7 -2 C0.4 -3 -1.8 -2.5 -1.7 -1.1 C-1.6 0.4 1.8 -0.2 1.8 1.4 C1.8 2.8 -0.5 3.1 -1.9 2 M0 -3.6 L0 3.6" fill="none" stroke="${edge}" stroke-width="0.95"/></g>`
}
/** a bill bending in the air: bend -1..1 folds it around its middle (it needs 7 px more above and below) */
export function pikBillFlyingSvg(bend: number, shade = 0): string {
  const body = BILL.body[shade] ?? BILL.body[0], panel = BILL.panel[shade] ?? BILL.panel[0], edge = BILL.edge, b = bend * 7
  const d = `M-20 ${f(-10 + b)} Q0 ${f(-10 - b)} 20 ${f(-10 + b)} L20 ${f(10 + b)} Q0 ${f(10 - b)} -20 ${f(10 + b)} Z`
  const p = `M-15.5 ${f(-6 + b * 0.75)} Q0 ${f(-6 - b)} 15.5 ${f(-6 + b * 0.75)} L15.5 ${f(6 + b * 0.75)} Q0 ${f(6 - b)} -15.5 ${f(6 + b * 0.75)} Z`
  return `<g><path d="${d}" fill="${body}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/><path d="${p}" fill="${panel}"/><g transform="translate(0 ${f(-b * 0.5)})">${snoutSeal(5.4, body, edge, 1.1)}</g></g>`
}
// the pile on the floor: the bills under the top one are PILE_STEP apart; from PILE_BAND layers on, a paper band
// holds it (at its left end, so the snout still shows)
export const PILE_STEP = 2.1
const PILE_BAND = 4
/** how tall the pile of `layers` bills under the top one is, over one bill's 20 */
export const pileRise = (layers: number) => layers * PILE_STEP
/** the pile with its foot at y = 10 (as one bill lying has) and its top bill `pileRise` higher */
export function pikPileSvg(layers: number): string {
  const n = Math.max(0, Math.round(layers))
  let s = ''
  for (let i = n; i >= 1; i--) s += `<rect x="-20" y="${f(-10 - (n - i) * PILE_STEP)}" width="40" height="20" rx="2.2" fill="${i % 2 ? '#3c9439' : '#48a443'}" stroke="${BILL.edge}" stroke-width="1.2"/>`
  const top = -pileRise(n)
  const band = n >= PILE_BAND ? `<rect x="-16.5" y="${f(top - 10.6)}" width="7.5" height="${f(21.2 + pileRise(n))}" fill="#f1e6c8" stroke="#8a7a52" stroke-width="1.1"/>` : ''
  return `<g>${s}<g transform="translate(0 ${f(top)})">${pikBillSvg(0)}</g>${band}</g>`
}
/** the pile worth `value` */
export const pikPileOf = (value: number) => pikPileSvg(pileLayers(value))

// ---------- the money bag: 120 x 150, hanging by the point BAG.hang ----------
export const BAG = {
  w: 120, h: 150, hang: [60, 8] as const,
  // where the bills are seen going in (the middle of its belly)
  belly: [60, 100] as const,
  body: 'M45 46 C29 53 9 84 9 117 C9 139 28 145 60 145 C92 145 111 139 111 117 C111 84 91 53 75 46 Z',
  ruffle: 'M46 42 C35 32 32 19 40 11 C44 17 48 15 51 9 C55 15 58 16 61 9 C65 15 69 16 72 10 C76 16 80 17 82 12 C89 20 86 32 74 42 Z',
  torn: 'M45 46 C29 53 11 80 9 108 L22 100 L30 116 L41 102 L52 120 L62 104 L72 121 L82 103 L92 115 L100 99 L111 108 C109 80 91 53 75 46 Z',
  // its simplified shape, for the counter beside a player's avatar: width, height and path from its own top left
  sil: [20, 24, 'M7 1 L13 1 L12 6 C17 9 19 14 19 18 C19 22 16 23 10 23 C4 23 1 22 1 18 C1 14 3 9 8 6 Z'] as const,
}
const CLOTH = { base: '#e9dcc0', inner: '#c9b68a', dark: '#cdb98f', line: '#7d6b49', rope: '#c9773a', ropeDark: '#8f4e22' }
// the bills inside, always the same ones in the same places: the first ones lie on the bottom, the next ones pile up
// on them, so a fuller bag only adds bills on top
function rng(seed: number) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
const INSIDE = (() => {
  const r = rng(21), list: string[] = []
  for (let i = 0; i < BAG_BILLS_MAX; i++) {
    const level = Math.pow(i / (BAG_BILLS_MAX - 1), 0.85), y = 139 - level * 84 + (r() - 0.5) * 9
    // (narrower towards the neck)
    const half = 12 + 34 * Math.min(1, (y - 50) / 50), x = 60 + (r() * 2 - 1) * half
    list.push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f((r() - 0.5) * 150)}) scale(${f(0.72 + r() * 0.2)})">${pikBillSvg(Math.floor(r() * 3))}</g>`)
  }
  return list
})()
function rope() {
  const c = CLOTH.rope, d = CLOTH.ropeDark
  let s = ''
  for (const y of [41, 44.4, 47.8]) s += `<path d="M44 ${y} Q60 ${y + 4.5} 76 ${y}" fill="none" stroke="${d}" stroke-width="4.6" stroke-linecap="round"/><path d="M44 ${f(y - 0.4)} Q60 ${f(y + 4.1)} 76 ${f(y - 0.4)}" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`
  return s + `<path d="M46 46 C34 52 28 66 30 82" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M46 46 C34 52 28 66 30 82" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round"/>
    <ellipse cx="30" cy="84" rx="3.6" ry="3" fill="${c}" stroke="${d}" stroke-width="1.2"/><path d="M28 86 L26 94 M30 87 L30 95 M32 86 L34 93" stroke="${d}" stroke-width="1.5" stroke-linecap="round"/>`
}
const grad = `<linearGradient id="pik-bag-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f6ecd6"/><stop offset="0.55" stop-color="${CLOTH.base}"/><stop offset="1" stop-color="${CLOTH.dark}"/></linearGradient>`
const top = `<path d="${BAG.ruffle}" fill="${CLOTH.base}" stroke="${CLOTH.line}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M51 12 C53 22 54 32 55 40 M61 12 C61 22 61 32 61 40 M72 13 C70 23 68 32 67 40" fill="none" stroke="${CLOTH.line}" stroke-width="1.2" opacity="0.6"/>${rope()}`
/** the whole bag with `bills` bills inside (0 to BAG_BILLS_MAX), seen through its cloth; the inside of a <svg> 120 x 150 */
export function pikBagSvg(bills: number): string {
  const n = Math.max(0, Math.min(BAG_BILLS_MAX, Math.round(bills)))
  return `<defs><clipPath id="pik-bag-c"><path d="${BAG.body}"/></clipPath>${grad}</defs>
    <path d="${BAG.body}" fill="${CLOTH.inner}" opacity="0.88"/>
    <g clip-path="url(#pik-bag-c)">${INSIDE.slice(0, n).join('')}</g>
    <path d="${BAG.body}" fill="url(#pik-bag-g)" opacity="0.56"/>
    <g clip-path="url(#pik-bag-c)" fill="none" stroke="${CLOTH.line}" stroke-width="1.3" opacity="0.5" stroke-linecap="round">
      <path d="M52 50 C46 62 44 74 46 86 M60 50 C60 60 61 68 60 76 M68 50 C74 60 77 70 76 82 M20 132 C34 139 50 141 60 141"/></g>
    <g opacity="0.78" fill="none" stroke="#1c1a17" stroke-linecap="round">
      <path d="M73 86 C66 76 46 77 46 91 C46 107 75 100 75 116 C75 131 52 132 44 120" stroke-width="7.5"/>
      <path d="M56 70 L56 138 M64 70 L64 138" stroke-width="3.4"/></g>
    <path d="${BAG.body}" fill="none" stroke="${CLOTH.line}" stroke-width="2.2" stroke-linejoin="round"/>
    ${top}`
}
/** the bag after she died: its bottom ripped open, the cloth hanging in two flaps, nothing inside */
export function pikBagTornSvg(): string {
  return `<defs>${grad}</defs>
    <path d="${BAG.torn}" fill="${CLOTH.inner}" opacity="0.88"/>
    <path d="${BAG.torn}" fill="url(#pik-bag-g)" opacity="0.6" stroke="${CLOTH.line}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 108 C4 120 6 134 14 142 L20 126 L26 138 L22 100 Z M110 108 C116 122 113 136 104 144 L100 128 L94 136 L100 99 Z" fill="${CLOTH.base}" opacity="0.85" stroke="${CLOTH.line}" stroke-width="1.8" stroke-linejoin="round"/>
    <g opacity="0.78" fill="none" stroke="#1c1a17" stroke-linecap="round"><path d="M73 86 C66 76 46 77 46 91 C46 100 56 102 64 104" stroke-width="7.5"/><path d="M56 70 L56 108 M64 70 L64 104" stroke-width="3.4"/></g>
    ${top}`
}
