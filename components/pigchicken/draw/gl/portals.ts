// The portals' styles in WebGL: one canvas on no page, where each portal is drawn at its turn and copied to its own
// canvas (few are ever in view). null from `glPortal`'s stage: no WebGL worth using, and portal-paint.ts does it in 2D.
import { webglLost } from "@/lib/drawing-mode"
import { glWanted } from "./layer"
import { PORTAL_SHADE } from "./portal-shader"

const VERT = `#version 300 es
in vec2 corner; uniform vec4 span; out vec2 at;
void main() { at = mix(span.xy, span.zw, corner); gl_Position = vec4(corner.x * 2. - 1., 1. - corner.y * 2., 0., 1.); }`
const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec2 at; uniform float style, top, time, turn, glow; out vec4 colour;
float R, G, B, A;
#define atan2 atan
float cell(float x, float y) {
  uint h = uint(int(x) & 255) * 374761393u + uint(int(y) & 255) * 668265263u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return float((h ^ (h >> 16)) & 65535u) / 65535.;
}
${PORTAL_SHADE}
void main() { shade(style, at.x, at.y, top, time, turn, glow); colour = vec4(R, G, B, A); }`
const NAMES = ["span", "style", "top", "time", "turn", "glow"] as const

type Stage = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; at: Record<typeof NAMES[number], WebGLUniformLocation | null> }
let stage: Stage | null = null, tried = false, losses = 0

function open(real: boolean): Stage | null {
  if (tried) return stage
  tried = true
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 2
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: real })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s)
  }
  gl.bindAttribLocation(program, 0, "corner"); gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn("portals: ", gl.getProgramInfoLog(program), gl.getShaderInfoLog(gl.getAttachedShaders(program)![1]))
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); stage = null; losses++; webglLost("portals", true) })
  canvas.addEventListener("webglcontextrestored", () => { if (losses < 3) { tried = false; webglLost("portals", false) } })
  return stage = { gl, canvas, at: Object.fromEntries(NAMES.map(n => [n, gl.getUniformLocation(program, n)])) as Stage["at"] }
}

/** Whether the portals are drawn here now. */
export function portalsInGl() {
  if (typeof document === "undefined") return false
  const { on, real } = glWanted(), s = on ? open(real) : null
  return !!s && !s.gl.isContextLost()
}

/** The style over the box of `ctx` (px of its canvas) that goes from (x0, y0) to (x1, y1) in the portal's radii. */
export function glPortal(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, span: [number, number, number, number], style: number, top: number, time: number, turn: number, glow: number) {
  if (!stage) return
  const { gl, canvas, at } = stage, { w, h } = box
  // (it only grows: portals of several sizes take turns)
  if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h) }
  gl.viewport(0, canvas.height - h, w, h)
  gl.uniform4f(at.span, ...span); gl.uniform1f(at.style, style); gl.uniform1f(at.top, top)
  gl.uniform1f(at.time, time); gl.uniform1f(at.turn, turn); gl.uniform1f(at.glow, glow)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(canvas, 0, 0, w, h, box.x, box.y, w, h)
  ctx.restore()
}
