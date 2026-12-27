// The WebGL2 renderer: everything goes into one list of instances (images, ellipses, rectangles, arcs, curved strokes and
// their glows), drawn in order with as few draw calls as there are changes of texture. Coordinates are px of the
// canvas over the density given to begin(); colours are plain RGB with their alpha.
export type Region = { x: number; y: number; w: number; h: number }
export type RGB = readonly [number, number, number]

const COLS = 10, FLOATS = 17, MAX = 16384
const IMAGE = 0, ELLIPSE = 1, STROKE = 2, PIXELS = 3, RECT = 4, GLOW = 5, HALO = 6, EDGED = 7, ARC = 8

const VERT = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 a0;
layout(location=2) in vec4 a1;
layout(location=3) in vec4 a2;
layout(location=4) in vec4 a3;
layout(location=5) in float a4;
uniform vec2 size;
out vec2 st; out vec4 color; flat out float kind; flat out float halfW; flat out float bright; flat out float soft; flat out float ray;
void main() {
  ray = a2.y;
  kind = a1.w; halfW = a1.z; bright = a4; color = a3; soft = kind == ${STROKE}.0 || kind == ${ARC}.0 ? a2.x : 0.;
  vec2 pos;
  if (kind == ${STROKE}.0) {
    float n = ${COLS}.0, i = floor(corner.x * n + .5), t = clamp((i - 1.) / (n - 2.), 0., 1.), pad = halfW + 1. + 3. * soft;
    vec2 p0 = a0.xy, q = a0.zw, p2 = a1.xy, d = mix(q - p0, p2 - q, t);
    if (dot(d, d) < 1e-6) d = p2 - p0;
    if (dot(d, d) < 1e-6) d = vec2(1., 0.);
    d = normalize(d);
    float cap = i < .5 ? -pad : i > n - .5 ? pad : 0.;
    pos = mix(mix(p0, q, t), mix(q, p2, t), t) + d * cap + vec2(-d.y, d.x) * (corner.y * 2. - 1.) * pad;
    st = vec2(cap, (corner.y * 2. - 1.) * pad);
  } else {
    pos = a0.xy + corner.x * a0.zw + corner.y * a1.xy;
    st = kind == ${IMAGE}.0 || kind == ${PIXELS}.0 || kind == ${GLOW}.0 ? a2.xy + corner * a2.zw : corner * 2. - 1.;
    if (kind == ${ARC}.0) st *= length(a0.zw) * .5;
  }
  gl_Position = vec4(pos.x / size.x * 2. - 1., 1. - pos.y / size.y * 2., 0., 1.);
}`
const FRAG = `#version 300 es
precision highp float;
in vec2 st; in vec4 color; flat in float kind; flat in float halfW; flat in float bright; flat in float soft; flat in float ray;
uniform sampler2D tex;
out vec4 o;
float erf(float x) { float a = abs(x), t = 1. / (1. + .47047 * a); return sign(x) * (1. - t * (.3480242 + t * (-.0958798 + t * .7478556)) * exp(-a * a)); }
void main() {
  if (kind == ${IMAGE}.0) o = texture(tex, st) * color.a;
  else if (kind == ${PIXELS}.0) o = texelFetch(tex, ivec2(st * vec2(textureSize(tex, 0))), 0) * color.a;
  else {
    float a = color.a;
    if (kind == ${ELLIPSE}.0) { float l = length(st); a *= clamp((1. - l) / max(fwidth(l), 1e-4) + .5, 0., 1.); }
    else if (kind == ${STROKE}.0) {
      float l = length(st);
      if (soft > 0.) { float s = 1. / (1.41421 * soft); a *= .5 * (erf((halfW - l) * s) + erf((halfW + l) * s)); }
      else a *= clamp(halfW - l + .5, 0., 1.);
    }
    else if (kind == ${EDGED}.0) { vec2 e = (1. - abs(st)) / max(fwidth(st), vec2(1e-4)) + .5; a *= clamp(e.x, 0., 1.) * clamp(e.y, 0., 1.); }
    // (soft: half its opening, turned so its middle is on the x axis; ray: its radius)
    else if (kind == ${ARC}.0) {
      float l = abs(atan(st.y, st.x)) <= soft ? abs(length(st) - ray) : length(vec2(st.x, abs(st.y)) - ray * vec2(cos(soft), sin(soft)));
      a *= clamp(halfW - l + .5, 0., 1.);
    }
    else if (kind == ${GLOW}.0) a *= texture(tex, st).a;
    else if (kind == ${HALO}.0) a *= exp(-4.5 * dot(st, st));
    o = vec4(color.rgb * a, a);
  }
  o.rgb = min(o.rgb * bright, vec3(o.a));
}`

const colours = new Map<string, RGB>()
let namer: CanvasRenderingContext2D | null = null
/** A CSS colour as numbers (its own alpha, if it has one, is left out). */
export function rgb(css: string): RGB {
  let c = colours.get(css)
  if (!c) {
    let hex = css
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(css)) {
      namer ??= document.createElement("canvas").getContext("2d")!
      namer.fillStyle = "#000"; namer.fillStyle = css
      const said = namer.fillStyle as string, m = /^rgba?\((\d+), (\d+), (\d+)/.exec(said)
      const wide = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(said)
      hex = wide ? `#${[1, 2, 3].map(i => Math.round(Math.max(0, Math.min(1, Number(wide[i]))) * 255).toString(16).padStart(2, "0")).join("")}` : m ? `#${[1, 2, 3].map(i => Number(m[i]).toString(16).padStart(2, "0")).join("")}` : said
    }
    const h = hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1), n = parseInt(h, 16)
    c = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]
    if (colours.size > 2000) colours.clear()
    colours.set(css, c)
  }
  return c
}

export class GlStage {
  readonly gl: WebGL2RenderingContext
  readonly maxTexture: number
  /** draw calls and instances of the last frame; bytes of textures held */
  calls = 0; drawn = 0; textureBytes = 0
  /** the box (px of the canvas) of all that was drawn since begin() */
  box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity }
  /** a multiplier of colour over what is drawn next (a blow's flash) */
  bright = 1
  private data = new Float32Array(MAX * FLOATS)
  private count = 0
  private bound: WebGLTexture | null = null
  private atlas: WebGLTexture | null = null
  private atlasSize = 2048
  private frames = 0
  private filled = 0
  private places = new WeakMap<HTMLCanvasElement, Region>()
  private shelf = { x: 0, y: 0, h: 0 }
  private size: WebGLUniformLocation
  private buffer: WebGLBuffer
  private k = 1
  /** px of the canvas per px given to the drawing calls (begin's density): how fine an image has to be */
  get density() { return this.k }

  /** clear: nothing behind what is drawn (to be laid over another canvas); real: refuse a WebGL done by the processor. */
  constructor(readonly canvas: HTMLCanvasElement, { clear = false, real = false } = {}) {
    const gl = canvas.getContext("webgl2", { alpha: clear, antialias: false, depth: false, failIfMajorPerformanceCaveat: real, powerPreference: "high-performance" })
    if (!gl) throw new Error("WebGL2 indisponível neste navegador")
    this.gl = gl
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader")
      gl.attachShader(program, s)
    }
    gl.linkProgram(program); gl.useProgram(program)
    this.size = gl.getUniformLocation(program, "size")!
    const strip = new Float32Array((COLS + 1) * 4)
    for (let i = 0; i <= COLS; i++) strip.set([i / COLS, 0, i / COLS, 1], i * 4)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.buffer = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i + 1)
      gl.vertexAttribPointer(i + 1, i < 4 ? 4 : 1, gl.FLOAT, false, FLOATS * 4, i * 16)
      gl.vertexAttribDivisor(i + 1, 1)
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  }

  begin(w: number, h: number, density: number, back: RGB | null) {
    const { gl, canvas } = this, cw = Math.round(w * density), ch = Math.round(h * density), [r, g, b] = back ?? BLACK
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch }
    this.frames++; this.k = density; this.calls = this.drawn = 0; this.bright = 1
    this.box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity }
    gl.viewport(0, 0, cw, ch); gl.uniform2f(this.size, cw, ch)
    gl.clearColor(r, g, b, back ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT)
  }
  end() {
    this.flush()
    // (what stopped being shown is let go)
    if (this.films.size) for (const [img, f] of this.films) if (this.frames - f.seen > 120) { if (this.bound === f.tex) this.bind(null); this.gl.deleteTexture(f.tex); this.textureBytes -= f.bytes; this.films.delete(img) }
  }
  /** What waits to be drawn now, for `back` to forget what came after (what was sent meanwhile stays). */
  mark() { return { calls: this.calls, count: this.count } }
  back(to: { calls: number; count: number }) { this.count = this.calls === to.calls ? to.count : 0 }
  /** Forgets what waits to be drawn. */
  drop() { this.count = 0 }

  private flush() {
    if (!this.count) return
    const { gl } = this
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.count * FLOATS)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2, this.count)
    this.calls++; this.drawn += this.count; this.count = 0
  }
  private bind(t: WebGLTexture | null) {
    if (this.bound === t) return
    this.flush(); this.gl.bindTexture(this.gl.TEXTURE_2D, t); this.bound = t
  }
  private push(kind: number, x: number, y: number, ax: number, ay: number, bx: number, by: number, half: number, u: number, v: number, uw: number, vh: number, c: RGB, alpha: number) {
    if (this.count === MAX) this.flush()
    const d = this.data, k = this.k, box = this.box
    if (kind === STROKE) {
      const pad = half + 1 / k + 3 * u / k
      box.l = Math.min(box.l, (Math.min(x, ax, bx) - pad) * k); box.r = Math.max(box.r, (Math.max(x, ax, bx) + pad) * k)
      box.t = Math.min(box.t, (Math.min(y, ay, by) - pad) * k); box.b = Math.max(box.b, (Math.max(y, ay, by) + pad) * k)
    } else {
      box.l = Math.min(box.l, (x + Math.min(0, ax) + Math.min(0, bx)) * k); box.r = Math.max(box.r, (x + Math.max(0, ax) + Math.max(0, bx)) * k)
      box.t = Math.min(box.t, (y + Math.min(0, ay) + Math.min(0, by)) * k); box.b = Math.max(box.b, (y + Math.max(0, ay) + Math.max(0, by)) * k)
    }
    let i = this.count++ * FLOATS
    d[i++] = x * k; d[i++] = y * k; d[i++] = ax * k; d[i++] = ay * k; d[i++] = bx * k; d[i++] = by * k; d[i++] = half * k; d[i++] = kind
    d[i++] = u; d[i++] = v; d[i++] = uw; d[i++] = vh
    d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = alpha; d[i] = this.bright
  }

  /** An ellipse with its half axes along the screen's. */
  ellipse(x: number, y: number, rx: number, ry: number, c: RGB, alpha = 1) { this.push(ELLIPSE, x - rx, y - ry, rx * 2, 0, 0, ry * 2, 0, 0, 0, 0, 0, c, alpha) }
  /** The same turned any way: its middle and its two half axes. */
  oval(x: number, y: number, ax: number, ay: number, bx: number, by: number, c: RGB, alpha = 1) { this.push(ELLIPSE, x - ax - bx, y - ay - by, ax * 2, ay * 2, bx * 2, by * 2, 0, 0, 0, 0, 0, c, alpha) }
  /** A straight line with square ends. */
  bar(x0: number, y0: number, x1: number, y1: number, width: number, c: RGB, alpha = 1) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * width, ny = dx / l * width
    this.push(EDGED, x0 - nx / 2, y0 - ny / 2, dx, dy, nx, ny, 0, 0, 0, 0, 0, c, alpha)
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, alpha = 1) { this.push(RECT, x, y, w, 0, 0, h, 0, 0, 0, 0, 0, c, alpha) }
  /** A round-ended curve from (x0, y0) to (x2, y2) with one control point. soft: only its shape blurred by so many px. */
  stroke(x0: number, y0: number, qx: number, qy: number, x2: number, y2: number, width: number, c: RGB, alpha = 1, soft = 0) { this.push(STROKE, x0, y0, qx, qy, x2, y2, width / 2, soft * this.k, 0, 0, 0, c, alpha) }
  /** A round-ended arc of a circle round (x, y), from one angle to another (a whole turn: a ring). */
  arc(x: number, y: number, r: number, from: number, to: number, width: number, c: RGB, alpha = 1) {
    const mid = (from + to) / 2, e = r + width / 2 + 1 / this.k, ax = Math.cos(mid) * e, ay = Math.sin(mid) * e
    this.push(ARC, x - ax + ay, y - ay - ax, ax * 2, ay * 2, -ay * 2, ax * 2, width / 2, Math.min(Math.PI, (to - from) / 2), r * this.k, 0, 0, c, alpha)
  }
  /** A small canvas of the game (kept in the atlas), or a part of it, with its corner at (x, y) and its sides (ax, ay)
      and (bx, by). */
  image(img: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, bx: number, by: number, alpha = 1, pixels = false, part?: Region) {
    const p = part ? this.partOf(img, part) : this.place(img), s = this.atlasSize
    this.bind(this.atlas)
    this.push(pixels ? PIXELS : IMAGE, x, y, ax, ay, bx, by, 0, p.x / s, p.y / s, p.w / s, p.h / s, WHITE, alpha)
  }
  /** The blurred shape (white on clear) of an image, in a colour. */
  glow(img: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, bx: number, by: number, c: RGB, alpha = 1) {
    const p = this.place(img), s = this.atlasSize
    this.bind(this.atlas)
    this.push(GLOW, x, y, ax, ay, bx, by, 0, p.x / s, p.y / s, p.w / s, p.h / s, c, alpha)
  }
  /** The blurred shape of a disc of radius r. */
  halo(x: number, y: number, r: number, soft: number, c: RGB, alpha = 1) {
    const peak = 1 - Math.exp(-r * r / (2 * soft * soft)), far = 3 * r / Math.sqrt(2 * peak)
    this.push(HALO, x - far, y - far, far * 2, 0, 0, far * 2, 0, 0, 0, 0, 0, c, alpha * peak)
  }
  /** A texture of its own, upright. */
  texture(t: WebGLTexture, x: number, y: number, w: number, h: number) {
    this.bind(t); this.push(IMAGE, x, y, w, 0, 0, h, 0, 0, 0, 1, 1, WHITE, 1)
  }

  /** Part of a texture (u, v, uw, vh: 0 to 1), its sides (ax, ay) and (bx, by). */
  cut(t: WebGLTexture, x: number, y: number, ax: number, ay: number, bx: number, by: number, u: number, v: number, uw: number, vh: number, alpha = 1) {
    this.bind(t); this.push(IMAGE, x, y, ax, ay, bx, by, 0, u, v, uw, vh, WHITE, alpha)
  }
  /** A canvas that is painted all the time, as it is now, with its corner at (x, y) and its sides (ax, ay) and (bx, by).
      again false: it has not changed since the last time. */
  film(img: HTMLCanvasElement, x: number, y: number, ax: number, ay: number, bx: number, by: number, alpha = 1, again = true) {
    const { gl } = this
    if (!img.width || !img.height) return
    let f = this.films.get(img)
    if (!f) this.films.set(img, f = { tex: gl.createTexture()!, bytes: 0, seen: 0 })
    this.bind(f.tex)
    if (again || !f.bytes) {
      this.flush()
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); if (!f.bytes) this.filter(gl.LINEAR)
      this.textureBytes += img.width * img.height * 4 - f.bytes; f.bytes = img.width * img.height * 4
    }
    f.seen = this.frames
    this.push(IMAGE, x, y, ax, ay, bx, by, 0, 0, 0, 1, 1, WHITE, alpha)
  }
  private films = new Map<HTMLCanvasElement, { tex: WebGLTexture; bytes: number; seen: number }>()

  /** An image that is shown about as big as it is. */
  createTile(img: HTMLCanvasElement) {
    const { gl } = this, t = gl.createTexture()!
    this.bind(t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); this.filter(gl.LINEAR)
    this.textureBytes += img.width * img.height * 4
    return t
  }
  deleteTile(t: WebGLTexture, w: number, h: number) { if (this.bound === t) this.bind(null); this.gl.deleteTexture(t); this.textureBytes -= w * h * 4 }
  createTexture(img: HTMLCanvasElement) {
    const { gl } = this, t = gl.createTexture()!
    this.bind(t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D)
    this.filter(gl.LINEAR_MIPMAP_LINEAR)
    this.textureBytes += img.width * img.height * 4 * 4 / 3
    return t
  }
  deleteTexture(t: WebGLTexture, w: number, h: number) { if (this.bound === t) this.bind(null); this.gl.deleteTexture(t); this.textureBytes -= w * h * 4 * 4 / 3 }
  private filter(min: number) {
    const { gl } = this
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  // the atlas: the small images of the characters in rows, 2 px apart. Full, it starts again, twice the size if it
  // filled up fast and it can
  private newAtlas() {
    const { gl } = this
    if (this.atlas) { this.bind(null); gl.deleteTexture(this.atlas); this.textureBytes -= this.atlasSize ** 2 * 4; if (this.frames - this.filled < 1200) this.atlasSize = Math.min(4096, this.maxTexture, this.atlasSize * 2) }
    this.filled = this.frames
    this.atlas = gl.createTexture()
    this.bind(this.atlas)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, this.atlasSize, this.atlasSize); this.filter(gl.LINEAR)
    this.textureBytes += this.atlasSize ** 2 * 4
    this.places = new WeakMap(); this.shelf = { x: 0, y: 0, h: 0 }
  }
  private piece: Region = { x: 0, y: 0, w: 0, h: 0 }
  private partOf(img: HTMLCanvasElement, part: Region) {
    const p = this.place(img), q = this.piece
    q.x = p.x + part.x; q.y = p.y + part.y; q.w = part.w; q.h = part.h
    return q
  }
  private place(img: HTMLCanvasElement): Region {
    const known = this.places.get(img)
    if (known) return known
    const w = img.width, h = img.height, s = this.shelf
    if (s.x + w + 2 > this.atlasSize) { s.y += s.h; s.x = s.h = 0 }
    if (!this.atlas || s.y + h + 2 > this.atlasSize) { this.newAtlas(); return this.place(img) }
    const p = { x: s.x, y: s.y, w, h }
    s.x += w + 2; s.h = Math.max(s.h, h + 2)
    this.bind(this.atlas)
    this.gl.texSubImage2D(this.gl.TEXTURE_2D, 0, p.x, p.y, this.gl.RGBA, this.gl.UNSIGNED_BYTE, img)
    this.places.set(img, p)
    return p
  }
}
const WHITE: RGB = [1, 1, 1], BLACK: RGB = [0, 0, 0]
