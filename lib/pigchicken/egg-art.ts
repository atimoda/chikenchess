// The ovos de ouro of the Pátio (docs/mechanics/patio/piks.md, "Ovos de ouro e cesto"): one golden egg, and the
// cesto de ovos that hangs under the money bag, a golden wire basket with a tall arched handle, waves of wire, a
// wooden foot and an oval plate saying EGGS, with the eggs inside peeking over its rim. Pure SVG strings and numbers:
// components/pigchicken/draw/piks.ts draws them on the canvas.

const f = (n: number) => +n.toFixed(2)
const GOLD = { light: '#fff1a8', mid: '#f6c63a', deep: '#c98d0c', edge: '#8a5b05' }

// ---------- one egg: 16 x 20 around 0,0 ----------
export const EGG = { w: 16, h: 20 }
const EGG_PATH = 'M0 -10 C5.6 -10 8 -2.2 8 3 C8 8 4.4 10 0 10 C-4.4 10 -8 8 -8 3 C-8 -2.2 -5.6 -10 0 -10 Z'
/** a golden egg around 0,0 (id: a name of its own for its gradient, when several are in one <svg>) */
export function goldEggSvg(id = 'gegg'): string {
  return `<defs><radialGradient id="${id}" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="${GOLD.light}"/><stop offset="0.45" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.deep}"/></radialGradient></defs>
  <path d="${EGG_PATH}" fill="url(#${id})" stroke="${GOLD.edge}" stroke-width="0.9"/>
  <ellipse cx="-3" cy="-3.6" rx="1.8" ry="3.4" fill="#fff" opacity="0.6" transform="rotate(-18 -3 -3.6)"/>`
}

// ---------- the cesto: 100 x 118, hanging by the top of its handle ----------
export const BASKET = {
  w: 100, h: 118, hang: [50, 15] as const,
  // where the eggs are seen going in (over the middle of its rim)
  mouth: [50, 56] as const,
  // its simplified shape, for the counter beside a player's avatar: width, height and path from its own top left
  sil: [22, 24, 'M3 11 C3 2 19 2 19 11 L21 11 C21 19 16 23 11 23 C6 23 1 19 1 11 Z'] as const,
}
export const BASKET_EGGS_MAX = 9
/** how many eggs show in a cesto with `n`: one for each of the first five, then slowly more */
export const basketEggs = (n: number) => (n <= 0 ? 0 : n <= 5 ? Math.floor(n) : Math.min(BASKET_EGGS_MAX, 5 + Math.ceil(Math.log10(n) * 1.6)))
// where each egg lies (x, y, turn), the first ones on the bottom, the last ones on top of them
const SPOTS: [number, number, number][] = [[50, 51, 0], [35, 53, -16], [65, 53, 14], [23, 56, -28], [77, 56, 26], [43, 43, -8], [58, 43, 10], [30, 46, -20], [50, 35, 3]]

// a row of wire: two waves crossing each other, across the whole width
function wireRow(y: number, amp: number, len: number) {
  let a = `M-4 ${y}`, b = `M-4 ${y}`
  for (let x = -4; x < 104; x += len) {
    a += ` q${f(len / 4)} ${-amp} ${f(len / 2)} 0 q${f(len / 4)} ${amp} ${f(len / 2)} 0`
    b += ` q${f(len / 4)} ${amp} ${f(len / 2)} 0 q${f(len / 4)} ${-amp} ${f(len / 2)} 0`
  }
  return `<path d="${a}"/><path d="${b}"/>`
}
const BOWL = 'M7 58 C8 90 30 103 50 103 C70 103 92 90 93 58 Z'
/** the whole cesto with `eggs` eggs inside (0 to BASKET_EGGS_MAX); the inside of a <svg> 100 x 118 */
export function eggBasketSvg(eggs: number): string {
  const n = Math.max(0, Math.min(BASKET_EGGS_MAX, Math.round(eggs)))
  const inside = SPOTS.slice(0, n).map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(1.22)">${goldEggSvg(`bg${i}`)}</g>`).join('')
  const wires = [66, 75, 84, 93].map((y, i) => wireRow(y, 4.4, i % 2 ? 15 : 14)).join('')
  return `<defs>
    <linearGradient id="bk-wire" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#b8862a"/><stop offset="0.45" stop-color="#f3cf6a"/><stop offset="1" stop-color="#a7771f"/></linearGradient>
    <linearGradient id="bk-plate" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f6d77a"/><stop offset="1" stop-color="#c3922a"/></linearGradient>
    <clipPath id="bk-bowl"><path d="${BOWL}"/></clipPath>
  </defs>
  <path d="M13 60 C13 2 87 2 87 60" fill="none" stroke="#7c5a17" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M13 60 C13 2 87 2 87 60" fill="none" stroke="url(#bk-wire)" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="50" cy="58" rx="43" ry="8" fill="#3a2a10" opacity="0.55"/>
  <path d="M7 58 C9 50.5 30 50 50 50 C70 50 91 50.5 93 58" fill="none" stroke="url(#bk-wire)" stroke-width="2.2"/>
  ${inside}
  <path d="${BOWL}" fill="#5a3f10" opacity="0.18"/>
  <g clip-path="url(#bk-bowl)" fill="none" stroke="url(#bk-wire)" stroke-width="1.7">${wires}</g>
  <path d="M7 58 C8 90 30 103 50 103 C70 103 92 90 93 58" fill="none" stroke="#8f6516" stroke-width="2"/>
  <path d="M7 58 C9 66 30 66.5 50 66.5 C70 66.5 91 66 93 58" fill="none" stroke="url(#bk-wire)" stroke-width="3"/>
  <ellipse cx="50" cy="107" rx="23" ry="6" fill="#4a2c14"/>
  <path d="M27 105 C27 111 73 111 73 105 L73 108 C73 114 27 114 27 108 Z" fill="#6b4220"/>
  <ellipse cx="50" cy="104.5" rx="21" ry="3.6" fill="#8a5a2e"/>
  <ellipse cx="50" cy="84" rx="15.5" ry="7.2" fill="url(#bk-plate)" stroke="#8f6516" stroke-width="1.2"/>
  <text x="50" y="86.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="7.4" letter-spacing="0.6" fill="#6e4c0c">EGGS</text>`
}
