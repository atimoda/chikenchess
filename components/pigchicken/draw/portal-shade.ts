// The portals' styles, one point at a time. Written once: `node scripts/portal-shader.mjs` turns the part between the
// two marks into the WebGL shader (gl/portal-shader.ts), and this same code paints them with no WebGL (portal-paint.ts),
// so both look alike. Hence the plain style of that part: only numbers, `const`, `let`, `if`, `?:` and functions, no
// objects, arrays or loops, and nothing from outside but the names below. A test fails if the shader was left behind.
import { PORTAL_STYLES, type PortalStyle } from "@/lib/pigchicken/portal-look"

const { sin, cos, exp, abs, floor, sqrt, pow, min, max, atan2 } = Math
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const clamp = (v: number, lo: number, hi: number) => min(hi, max(lo, v))
const smoothstep = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }

// a fixed grid of 256 x 256 numbers from 0 to 1 (the shader works out the same ones)
const GRID = new Float32Array(65536)
for (let i = 0; i < GRID.length; i++) {
  let h = (Math.imul(i & 255, 374761393) + Math.imul(i >> 8, 668265263)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  GRID[i] = ((h ^ (h >>> 16)) & 65535) / 65535
}
const cell = (x: number, y: number) => GRID[(y & 255) << 8 | (x & 255)]

/** The point's light and how much it hides what is behind, left here by `shade`. */
export let R = 0, G = 0, B = 0, A = 0

/* shader:begin */
function noise(x: number, y: number): number {
  const ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  return mix(mix(cell(ix, iy), cell(ix + 1, iy), sx), mix(cell(ix, iy + 1), cell(ix + 1, iy + 1), sx), sy)
}
// the same going round: u repeats every n
function around(u: number, v: number, n: number): number {
  const w = u - floor(u / n) * n, ix = floor(w), iy = floor(v), fx = w - ix, fy = v - iy, jx = ix + 1 >= n ? 0 : ix + 1
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  return mix(mix(cell(ix, iy), cell(jx, iy), sx), mix(cell(ix, iy + 1), cell(jx, iy + 1), sx), sy)
}
function clouds(x: number, y: number): number {
  return noise(x, y) * 0.54 + noise(x * 2.1 + 7.3, y * 2.1 - 3.1) * 0.3 + noise(x * 4.3 - 1.7, y * 4.3 + 9.2) * 0.16
}
// a bright thread wherever the noise crosses its middle
function thread(n: number, thin: number): number {
  return pow(max(0, 1 - abs(2 * n - 1)), thin)
}
function star(x: number, y: number, t: number, few: number): number {
  const ix = floor(x), iy = floor(y), h = cell(ix, iy)
  if (h < few) { return 0 }
  const dx = x - ix - 0.25 - 0.5 * cell(ix + 37, iy), dy = y - iy - 0.25 - 0.5 * cell(ix, iy + 59)
  return exp(-(dx * dx + dy * dy) * 70) * (0.65 + 0.35 * sin(t * (1 + 3 * h) + h * 60)) * (0.4 + 0.6 * (h - few) / (1 - few))
}
function spot(x: number, y: number, size: number): number {
  return exp(-(x * x + y * y) / (size * size))
}
function light(r: number, g: number, b: number, k: number): void {
  R += r * k
  G += g * k
  B += b * k
}
// a line along the edge, `off` out of it
function rim(e: number, off: number, wide: number): number {
  return exp(-abs(e - off) / wide)
}
// the shell of a glass egg: brighter towards its edge, a shine up its left side, a glow around it
function glass(r: number, g: number, b: number, x: number, y: number, e: number, inside: number, k: number): void {
  light(r, g, b, inside * (0.75 * exp(e * 9) + 0.2 * exp(e * 3)))
  light(r, g, b, (1 - inside) * 0.75 * exp(-max(0, e) * 13))
  const sx = x + 0.42, sy = y + 0.55 * k, turn = sx * 0.5 + sy * 0.12
  light(1, 1, 1, inside * 0.55 * exp(-(turn * turn * 90 + sy * sy * 9)))
}

// long loose threads, turned so the noise's grid does not show
function web(x: number, y: number, w: number, turn: number, size: number, thin: number): number {
  const c = cos(turn), s = sin(turn)
  return thread(noise((x * c - y * s) * size + w + turn * 7, (x * s + y * c) * size - w), thin)
}
function crystal(x: number, y: number, e: number, inside: number, k: number, t: number): void {
  const wx = clouds(x * 1.1 + 4, y * 1.1 + t * 0.07) - 0.5, wy = clouds(x * 1.1 - t * 0.06, y * 1.1 + 11) - 0.5
  // the colours of a soap bubble: turquoise on its left, violet and pink across, orange low
  const u = 0.62 + y * 0.22 + x * 0.2 + wx * 1.1, d = 6.2832
  const r = 0.5 + 0.5 * cos(d * (u - 1)), g = 0.5 + 0.5 * cos(d * (u - 0.42)), b = 0.5 + 0.5 * cos(d * (u - 0.66)), low = spot(x * 0.7, y - 0.75, 0.6)
  light(r * 0.62 + 0.12 + low * 0.7, g * 0.44 + 0.06 + low * 0.22, b * 0.6 + 0.3 - low * 0.2, inside * (0.3 + 0.55 * clouds(x * 2 + wy * 2, y * 2 - t * 0.1)))
  const px = x + wy * 1.5, py = y + wx * 1.5
  const net = web(px, py, t * 0.05, 0.5, 1.5, 26) + web(px, py, t * 0.06 + 3, 1.7, 1.9, 24) + web(py, px, 9 - t * 0.05, 2.6, 2.3, 22) + 0.7 * web(px + wx, py, t * 0.08 + 14, 0.9, 3.1, 18)
  light(r * 0.35 + 0.65, g * 0.35 + 0.65, b * 0.25 + 0.75, inside * net * 0.75)
  light(1, 0.82, 0.8, inside * (1.1 * spot(x, y - 0.58, 0.26) + 0.35 * spot(x, y - 0.52, 0.6)))
  light(1, 1, 1, inside * star(x * 6 + 3, y * 6, t, 0.72))
  glass(r * 0.5 + 0.45, g * 0.4 + 0.45, b * 0.4 + 0.6, x, y, e, inside, k)
  A = inside * 0.86
}

function galaxy(x: number, y: number, e: number, inside: number, k: number, t: number): void {
  const wx = clouds(x * 1.5 + t * 0.05, y * 1.5 + 3) - 0.5, wy = clouds(x * 1.5 + 8, y * 1.5 - t * 0.06) - 0.5
  const low = smoothstep(-0.35, 0.95, y + wx * 0.7), high = smoothstep(0.1, 1.5, -y + wy * 0.6)
  light(mix(mix(0.42, 1, low), 0.4, high), mix(mix(0.12, 0.42, low), 0.42, high), mix(mix(0.72, 0.16, low), 0.95, high), inside * 0.62)
  const c = clouds(x * 2.3 + wx * 2.6 + 2, y * 2.3 + wy * 2.6 + t * 0.05), lit = smoothstep(0.5, 0.85, c)
  light(1, 0.55, 0.95, inside * lit * 1.1 * (0.35 + spot(x - 0.12, y + 0.35, 0.75)))
  light(0.95, 0.85, 1, inside * spot(x - 0.12 + wx * 0.7, y + 0.35 + wy * 0.7, 0.3) * 0.9)
  light(1, 0.62, 0.25, inside * spot(x * 0.6, y - 0.95, 0.42) * 0.8)
  light(-0.35, -0.3, -0.3, inside * (1 - smoothstep(0.2, 0.46, c)) * 0.8)
  light(1, 0.95, 1, inside * (1.3 * star(x * 5 + 1, y * 5, t, 0.72) + 0.9 * star(x * 10, y * 10 + 7, t, 0.8)))
  glass(0.85, 0.6, 1, x, y, e, inside, k)
  A = inside * 0.9
}

function starry(x: number, y: number, e: number, inside: number, k: number, t: number): void {
  const wx = clouds(x * 1.4 + t * 0.06, y * 1.4) - 0.5, up = clamp(0.5 - y * 0.42, 0, 1)
  light(mix(0.02, 0.2, up), mix(0.34, 0.62, up), mix(0.62, 0.86, up), inside * (0.6 + 0.5 * wx))
  // soft lights that drift
  light(0.35, 0.95, 1, inside * 0.8 * (spot(x + 0.3 + 0.06 * sin(t * 0.5), y + 0.72, 0.17) + spot(x - 0.32, y + 0.2 + 0.07 * sin(t * 0.4 + 2), 0.2) + spot(x + 0.42, y - 0.1 + 0.05 * sin(t * 0.6 + 4), 0.15) + spot(x - 0.1 + 0.06 * sin(t * 0.45 + 1), y - 0.56, 0.21) + spot(x + 0.02, y + 0.98, 0.12)))
  light(0.4, 0.85, 1, inside * smoothstep(0.52, 0.8, clouds(x * 2 + wx * 2, y * 2 - t * 0.05)) * 0.6)
  light(0.9, 1, 1, inside * (1.4 * star(x * 5.5, y * 5.5 + t * 0.05, t, 0.66) + star(x * 10 + 5, y * 10 + t * 0.08, t, 0.7) + 0.7 * star(x * 17, y * 17 + 9, t, 0.72)))
  glass(0.45, 0.92, 1, x, y, e, inside, k)
  A = inside * 0.88
}

function vortex(x: number, y: number, rho: number, e: number, inside: number, t: number): void {
  // the threads wind in towards a mouth a little up its left, faster the closer they are
  const mx = x + 0.1, my = y + 0.12, d = sqrt(mx * mx + my * my) + 0.02
  const turn = 1.5 / (d + 0.35) + t * 0.55, c = cos(turn), s = sin(turn)
  const px = (mx * c - my * s) * 1.1, py = (mx * s + my * c) * 1.1
  const far = 1 - smoothstep(0.02, 0.4, e)
  const w = clouds(px * 2 + 5, py * 2) - 0.5
  const web = thread(noise(px * 1.7 + w * 1.6, py * 1.7 + 3), 9) + thread(noise(px * 2.6 + w * 2 + 17, py * 2.6), 11) + 0.7 * thread(noise(px * 4 + w * 2, py * 4 + 31), 9)
  light(0.42, 0.05, 0.7, far * (0.42 + 0.5 * (w + 0.5)) * mix(0.55, 1, inside))
  light(0.86, 0.45, 1, far * web * mix(0.4, 0.95, inside))
  const mouth = 0.36 + 0.05 * sin(atan2(my, mx) * 2 + t * 0.7)
  light(1, 0.72, 1, exp(-abs(d - mouth) * 15) * (0.75 + 0.45 * sin(atan2(my, mx) + 2.4 + t * 0.4)))
  light(-0.3, -0.12, -0.35, spot(mx, my, 0.3))
  light(0.95, 0.6, 1, rim(e, 0, 0.045) * (0.45 + 0.75 * noise(px * 3, py * 3)))
  A = inside * 0.88
}

function sparks(a: number, e: number, inside: number, t: number): void {
  const away = max(0, e), turn = (a + away * 1.5 - t * 0.35) / 6.2832
  // long embers thrown off along the ring's turn, a few of them farther
  const s1 = pow(around(turn * 90, away * 4 - t * 2.2, 90), 5), s2 = pow(around(turn * 170 + 0.5, away * 7 - t * 3.4, 170), 6)
  light(1, 0.62, 0.14, (1 - inside) * (s1 * 3 + s2 * 3.4) * exp(-away * 7.5))
  light(1, 0.86, 0.5, (1 - inside) * s1 * s2 * 9 * exp(-away * 4))
  const beat = 0.8 + 0.35 * around(turn * 9, t * 0.8, 9)
  light(1, 0.6, 0.08, beat * 1.15 * rim(e, 0, 0.075))
  light(1, 0.88, 0.45, beat * 1.5 * exp(-e * e * 700))
  light(1, 0.55, 0.1, inside * 0.35 * exp(e * 7))
  A = inside * 0.55
}

function fire(x: number, y: number, a: number, e: number, inside: number, t: number): void {
  // tongues that lean along the ring as they leave it: long ones in a few places, short ones all round
  const away = max(0, e), lean = (a + away * 2.4 - t * 0.45) / 6.2832
  const where = around(lean * 5 + 0.5, t * 0.35, 5), big = smoothstep(0.2, 0.7, where), sway = (around(lean * 7, t * 0.5 + 9, 7) - 0.5) * 0.07
  const n = around(lean * 22, away * 5 - t * 1.6, 22) * 0.6 + around(lean * 46, away * 9 - t * 2.6, 46) * 0.4
  const d = e - sway, reach = 0.04 + 0.09 * n + 0.62 * big * n * n, lick = d > 0 ? exp(-pow(d / reach, 1.35)) : exp(d * 16)
  light(1, 0.2, 0.01, lick * (0.55 + 1.1 * n))
  light(1, 0.52, 0.05, (d > 0 ? exp(-pow(d / reach * 1.7, 1.5)) : exp(d * 26)) * (0.5 + 1.5 * big + 0.5 * n))
  light(1, 0.88, 0.5, exp(-d * d * mix(2200, 260, big * n)) * (0.85 + 0.9 * big))
  light(1, 0.3, 0.02, exp(-abs(d) * 9) * 0.3)
  light(1, 0.6, 0.2, (1 - inside) * 1.6 * star(x * 6, y * 6 + t * 1.3, t, 0.84) * exp(-away * 3))
  light(0.6, 0.12, 0, inside * 0.3 * clouds(x * 2, y * 2 + t * 0.9) * exp(e * 2))
  A = inside * 0.6
}

function hole(x: number, y: number, rho: number, a: number, e: number, inside: number, t: number): void {
  // wisps dragged round it: they come in from outside and thin out over the edge
  const turn = (a - e * 1.5 + t * 0.5) / 6.2832
  const n1 = around(turn * 5, e * 5 + t * 0.25, 5), n2 = around(turn * 9 + 0.4, e * 11 + t * 0.35, 9), n3 = around(turn * 14, e * 20 - t * 0.2, 14)
  const band = e > 0 ? exp(-e * 7.5) : exp(e * 15), web = thread(n1, 5) * 0.8 + thread(n2, 5) * 0.8 + thread(n3, 4) * 0.55
  light(0.2, 0.42, 0.85, band * (0.28 + 0.6 * n1))
  light(0.55, 0.78, 1, band * web * 0.95)
  const side = 0.65 + 0.45 * sin(a - t * 0.35)
  light(0.75, 0.9, 1, exp(-abs(e + 0.01) * 42) * side * 1.1)
  // light that falls in
  light(0.4, 0.62, 1, inside * thread(around(turn * 6, rho * 3 + t * 0.7, 6), 10) * 0.35 * smoothstep(0.35, 1, rho))
  light(0.85, 0.93, 1, (1 - inside) * star(x * 8, y * 8, t, 0.86) * 0.9 + inside * star(x * 9 + 2, y * 9, t, 0.9) * 0.3 * rho)
  A = inside * 0.97
}

function twin(x: number, y: number, a: number, e: number, inside: number, t: number): void {
  const k = smoothstep(-0.55, 0.55, x + 0.35 * sin(t * 0.4) + y * 0.15)
  const r = mix(0.38, 1, k), g = mix(0.34, 0.5, k), b = mix(1, 0.08, k), turn = a / 6.2832
  // four loops that part from the edge and come back to it
  const o1 = 0.05 * sin(a * 2 + t * 0.9), o2 = 0.075 * sin(a * 3 - t * 0.7 + 1), o3 = 0.1 * sin(a + t * 0.5 + 3) + 0.02, o4 = 0.06 * sin(a * 4 + t * 1.1 + 5) - 0.03
  const flow = 0.45 + 0.9 * around(turn * 6 - t * 0.5, 2, 6), back = 0.45 + 0.9 * around(turn * 8 + t * 0.6, 8, 8)
  light(r, g, b, rim(e, o1, 0.028) * flow + rim(e, o2, 0.024) * back + 0.8 * rim(e, o3, 0.02) * flow + 0.7 * rim(e, o4, 0.02) * back)
  light(1, 0.92, 0.95, 0.8 * (exp(-pow(abs(e - o1) * 65, 2)) * flow + exp(-pow(abs(e - o2) * 75, 2)) * back))
  light(r, g, b, 0.55 * exp(-abs(e) * 8))
  light(r, g, b, inside * 0.14 * clouds(x * 2.4 + t * 0.2, y * 2.4))
  A = inside * 0.62
}

function beams(x: number, y: number, e: number, inside: number, k: number, t: number): void {
  // a ring of light lying on the ground, and what it throws up the portal
  const gy = (y - 0.86) * 3.6, gx = x * 1.04, d = sqrt(gx * gx + gy * gy), g = atan2(gy, gx)
  const up = clamp((0.95 - y) / (0.95 + k), 0, 1), wide = 0.86 + 0.16 * up
  const across = x / wide, b1 = pow(noise(across * 5 + 40 + t * 0.12, t * 0.22), 3), b2 = pow(noise(across * 11 + 9 - t * 0.2, t * 0.35 + 5), 3)
  const column = (1 - smoothstep(0.72, 1, abs(across))) * smoothstep(-0.02, 0.09, up) * pow(1 - up, 1.15)
  light(1, 0.68, 0.08, column * (b1 * 2.3 + b2 * 1.5 + 0.12))
  light(1, 0.92, 0.6, column * (b1 * b1 * 2.6 + b2 * b2 * 1.6))
  light(1, 0.78, 0.2, exp(-abs(d - 0.92) * 13) * 0.9 + exp(-abs(d - 0.8 - 0.05 * sin(g * 2 + t)) * 22) * 0.6)
  light(1, 0.96, 0.75, exp(-pow(abs(d - 0.92 - 0.03 * sin(g + t * 1.3)) * 22, 2)) * (0.6 + 0.8 * noise(cos(g - t) * 1.5 + 5, sin(g - t) * 1.5 + 5)))
  light(1, 0.85, 0.4, (1 - smoothstep(0.75, 1.05, abs(x))) * (star(x * 6, y * 6 + t * 0.9, t, 0.76) * 1.3 + star(x * 11 + 3, y * 11 + t * 1.5, t, 0.8)))
  light(1, 0.75, 0.25, 0.3 * rim(e, 0, 0.03) * (0.4 + 0.6 * up) + 0.1 * inside * exp(e * 5))
  A = inside * 0.14
}

// (x, y) from the middle of the ring, in its radii, y down; k: how much taller its upper half is; turn: the hue's, in
// radians; glow: how strong; e: how far out of its edge (negative inside)
export function shade(style: number, x: number, y: number, k: number, t: number, turn: number, glow: number): void {
  R = 0
  G = 0
  B = 0
  A = 0
  const ky = y < 0 ? k : 1, qy = y / ky, rho = sqrt(x * x + qy * qy) + 0.0001
  const e = (rho - 1) * rho / sqrt(x * x + qy * qy / (ky * ky) + 0.00000001), a = atan2(qy, x), inside = 1 - smoothstep(-0.02, 0.01, e)
  if (style === 1) { crystal(x, y, e, inside, k, t) }
  if (style === 2) { galaxy(x, y, e, inside, k, t) }
  if (style === 3) { starry(x, y, e, inside, k, t) }
  if (style === 4) { vortex(x, y, rho, e, inside, t) }
  if (style === 5) { sparks(a, e, inside, t) }
  if (style === 6) { fire(x, y, a, e, inside, t) }
  if (style === 7) { hole(x, y, rho, a, e, inside, t) }
  if (style === 8) { twin(x, y, a, e, inside, t) }
  if (style === 9) { beams(x, y, e, inside, k, t) }
  // the hue turned, its brightness kept; then nothing brighter than white, and nothing left where the canvas ends
  const c = cos(turn), s = -sin(turn), l = 0.299 * R + 0.587 * G + 0.114 * B, i = 0.596 * R - 0.274 * G - 0.322 * B, q = 0.211 * R - 0.523 * G + 0.312 * B
  const i2 = i * c - q * s, q2 = i * s + q * c, fade = 1 - smoothstep(0.27, 0.42, e), lit = 1.5 * glow
  R = (1 - exp(-max(0, l + 0.956 * i2 + 0.621 * q2) * lit)) * fade
  G = (1 - exp(-max(0, l - 0.272 * i2 - 0.647 * q2) * lit)) * fade
  B = (1 - exp(-max(0, l - 1.106 * i2 + 1.703 * q2) * lit)) * fade
  A = max(A, max(R, max(G, B)))
}
/* shader:end */

/** The style's number in `shade` (0: the lightning, which is not drawn here). */
export const shadeOf = (style: PortalStyle) => PORTAL_STYLES.findIndex(s => s.id === style)
