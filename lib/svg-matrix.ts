// SVG transforms as numbers, read from the attributes: asking the browser (getCTM) makes it lay the page out again.
export type Mat = readonly [number, number, number, number, number, number]
export const ONE: Mat = [1, 0, 0, 1, 0, 0]
export const mul = (m: Mat, n: Mat): Mat => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
const PIECE = /(translate|rotate|scale|matrix)\(([^)]*)\)/g
/** An SVG transform as a matrix. */
export function transformOf(text: string | null): Mat {
  if (!text) return ONE
  let m = ONE
  for (const [, what, args] of text.matchAll(PIECE)) {
    const v = args.trim().split(/[\s,]+/).map(Number)
    if (what === "translate") m = mul(m, [1, 0, 0, 1, v[0], v[1] ?? 0])
    else if (what === "scale") m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0])
    else if (what === "matrix") m = mul(m, v as unknown as Mat)
    else {
      const a = v[0] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x = v[1] ?? 0, y = v[2] ?? 0
      m = mul(m, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y])
    }
  }
  return m
}
/** Where an element's own units are in those of `top`, an SVG above it. */
export function matrixIn(el: Element, top: Element): Mat {
  let m = transformOf(el.getAttribute("transform"))
  for (let up = el.parentElement; up && up !== top; up = up.parentElement) { const t = up.getAttribute("transform"); if (t) m = mul(transformOf(t), m) }
  return m
}
