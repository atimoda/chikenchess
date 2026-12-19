// The ovos de ouro of the Pátio (docs/mechanics/patio/piks.md, "Ovos de ouro e cesto"): one golden egg, and the
// cesto de ovos that hangs under the money bag, a shallow golden wire basket with a tall arched handle, waves of
// open wire and a wooden foot; the first eggs lie on its bottom, seen between the wires, the next ones peek over its rim. Pure SVG strings and numbers:
// components/pigchicken/draw/piks.ts draws them on the canvas.

const f = (n: number) => +n.toFixed(2)
const GOLD = { light: '#fff1a8', mid: '#f6c63a', deep: '#c98d0c', edge: '#8a5b05' }

// ---------- one egg: 16 x 20 around 0,0 ----------
export const EGG = { w: 16, h: 20 }
// a hen's egg: 3/4 as wide as tall, widest a little below the middle, a narrower top and a round bottom
const EGG_PATH = 'M0 -10 C4.3 -10 7.6 -5.2 7.6 1.4 C7.6 6.6 4.2 10 0 10 C-4.2 10 -7.6 6.6 -7.6 1.4 C-7.6 -5.2 -4.3 -10 0 -10 Z'
/** a golden egg around 0,0 (id: a name of its own for its gradient, when several are in one <svg>) */
export function goldEggSvg(id = 'gegg'): string {
  return `<defs><radialGradient id="${id}" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="${GOLD.light}"/><stop offset="0.45" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.deep}"/></radialGradient></defs>
  <path d="${EGG_PATH}" fill="url(#${id})" stroke="${GOLD.edge}" stroke-width="0.9"/>
  <ellipse cx="-3" cy="-3.6" rx="1.8" ry="3.4" fill="#fff" opacity="0.6" transform="rotate(-18 -3 -3.6)"/>`
}

// ---------- the cesto: 100 x 100, hanging by the top of its handle ----------
export const BASKET = {
  w: 100, h: 100, hang: [50, 15] as const,
  // where the eggs are seen going in (over the middle of its rim)
  mouth: [50, 56] as const,
  // its simplified shape, for the counter beside a player's avatar: width, height and path from its own top left
  sil: [22, 20, 'M3 11 C3 2 19 2 19 11 L21 11 C21 16 17 18.4 11 18.4 C5 18.4 1 16 1 11 Z'] as const,
}
export const BASKET_EGGS_MAX = 9
/** how many eggs show in a cesto with `n`: one for each of the first five, then slowly more */
export const basketEggs = (n: number) => (n <= 0 ? 0 : n <= 5 ? Math.floor(n) : Math.min(BASKET_EGGS_MAX, 5 + Math.ceil(Math.log10(n) * 1.6)))
// where each egg lies (x, y, turn): the first three lying on the bottom, under the wires, then a row on them
// peeking over the rim, then two on top
const SPOTS: [number, number, number][] = [[50, 74, 84], [30, 71, -72], [70, 71, 74], [40, 60, -14], [60, 60, 12], [22, 61, -34], [78, 61, 32], [44, 47, -6], [57, 46, 9]]

// a row of wire: two waves crossing each other, across the whole width
function wireRow(y: number, amp: number, len: number) {
  let a = `M-4 ${y}`, b = `M-4 ${y}`
  for (let x = -4; x < 104; x += len) {
    a += ` q${f(len / 4)} ${-amp} ${f(len / 2)} 0 q${f(len / 4)} ${amp} ${f(len / 2)} 0`
    b += ` q${f(len / 4)} ${amp} ${f(len / 2)} 0 q${f(len / 4)} ${-amp} ${f(len / 2)} 0`
  }
  return `<path d="${a}"/><path d="${b}"/>`
}
// the body under the rim (27 deep), and where eggs can be seen: over the rim and inside that body
const BOWL = 'M7 58 C8 77.2 30 85 50 85 C70 85 92 77.2 93 58 Z'
const EGG_ROOM = 'M-10 -10 H110 V58 H93 C92 77.2 70 85 50 85 C30 85 8 77.2 7 58 H-10 Z'
/** the whole cesto with `eggs` eggs inside (0 to BASKET_EGGS_MAX); the inside of a <svg> 100 x 100 */
export function eggBasketSvg(eggs: number, prefix = ''): string {
  const wire = `${prefix}bk-wire`, bowl = `${prefix}bk-bowl`, room = `${prefix}bk-room`
  const n = Math.max(0, Math.min(BASKET_EGGS_MAX, Math.round(eggs)))
  const inside = SPOTS.slice(0, n).map(([x, y, r], i) => `<g data-basket-egg transform="translate(${x} ${y}) rotate(${r}) scale(1.22)">${goldEggSvg(`${prefix}bg${i}`)}</g>`).join('')
  const wires = [66, 75, 84, 93].map((y, i) => wireRow(y, 4.4, i % 2 ? 15 : 14)).join('')
  return `<defs>
    <linearGradient id="${wire}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#b8862a"/><stop offset="0.45" stop-color="#f3cf6a"/><stop offset="1" stop-color="#a7771f"/></linearGradient>
    <clipPath id="${bowl}"><path d="${BOWL}"/></clipPath>
    <clipPath id="${room}"><path d="${EGG_ROOM}"/></clipPath>
  </defs>
  <path d="M7 58 C7 0 93 0 93 58" fill="none" stroke="#7c5a17" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M7 58 C7 0 93 0 93 58" fill="none" stroke="url(#${wire})" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="50" cy="58" rx="43" ry="8" fill="#3a2a10" opacity="0.55"/>
  <path d="M7 58 C9 50.5 30 50 50 50 C70 50 91 50.5 93 58" fill="none" stroke="url(#${wire})" stroke-width="2.2"/>
  <g clip-path="url(#${room})">${inside}</g>
  <g clip-path="url(#${bowl})" fill="none" stroke="url(#${wire})" stroke-width="1.7">${wires}</g>
  <path d="M7 58 C8 77.2 30 85 50 85 C70 85 92 77.2 93 58" fill="none" stroke="#8f6516" stroke-width="2"/>
  <path d="M7 58 C9 66 30 66.5 50 66.5 C70 66.5 91 66 93 58" fill="none" stroke="url(#${wire})" stroke-width="3"/>
  <ellipse cx="50" cy="89" rx="23" ry="6" fill="#4a2c14"/>
  <path d="M27 87 C27 93 73 93 73 87 L73 90 C73 96 27 96 27 90 Z" fill="#6b4220"/>
  <ellipse cx="50" cy="86.5" rx="21" ry="3.6" fill="#8a5a2e"/>`
}
