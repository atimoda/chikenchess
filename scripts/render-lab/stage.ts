// The lab's loop: one scene, one technology at a time, and how long each frame took.
import { DirectView, glLayer, useGl } from "@/components/pigchicken/draw/gl/layer"
import { drawAlien, drawPerson, drawRemains, drawZombie } from "@/components/pigchicken/draw/creatures"
import { drawFeathers, drawSpray, drawStains } from "@/components/pigchicken/draw/enemy-effects"
import { glDrops } from "@/components/pigchicken/draw/gl/weather"
import { drawDrops } from "@/components/pigchicken/draw/weather"
import { rgb, GlStage } from "@/components/pigchicken/draw/gl/batch"
import { glAlien, glFloor, glFlying, glPerson, glZombie } from "@/components/pigchicken/draw/gl/figures"
import type { Place } from "@/components/pigchicken/draw/gl/layer"
import { FLOOR, Sim, rainSpeed, sceneDef, type SceneId } from "./scenes"
import { drawGameWorld } from "./world"
import { Dolls } from "./dolls"
import { glStreet, moveStreet, showBackdrop, streetSlabs, type Slab } from "./street"

/** tuned: today's technology without the two wastes found in it (the flash's filter; the street painted again as the zoom moves);
    game: the game as it is now, with WebGL laid on its canvas; planes: the rain in WebGL, laid on the canvas of each
    plane; back: only what is far behind the street in WebGL, under the page's own street; webgl: everything on one WebGL canvas. */
export type Tech = "today" | "tuned" | "game" | "planes" | "back" | "webgl"
/** fps: frames a second; slow: the slowest 5% of the frames (ms); sim, draw: ms of script a frame, working out and drawing. */
export type Sample = { fps: number; slow: number; sim: number; draw: number }
export type Limit = { load: number; more: boolean }
export const HELD = 54 // frames a second that still count as "60"

const RAIN = 5, all = () => true
const canvas = (parent: HTMLElement) => { const c = document.createElement("canvas"); c.hidden = true; parent.append(c); return c }

export class Stage {
  scene: SceneId = "horde"
  tech: Tech = "today"
  load = 40
  density = 1
  /** stopped: the pictures of the street are being painted */
  busy = ""
  error = ""
  live: Sample = { fps: 0, slow: 0, sim: 0, draw: 0 }
  gl: GlStage | null = null
  private sim!: Sim
  private front: HTMLCanvasElement
  private rains: HTMLCanvasElement[]
  private glCanvas: HTMLCanvasElement
  private slabs: { key: string; list: Slab[] } | null = null
  readonly dolls: Dolls
  private direct: DirectView
  /** bytes of the street's images */
  weights: { back?: number; webgl?: number } = {}
  private raf = 0
  private last = 0
  private frames: { gap: number; sim: number; draw: number }[] = []
  private keep: { gap: number; sim: number; draw: number }[] | null = null
  private job = 0

  constructor(private el: HTMLElement, private street: HTMLElement, private floor: HTMLElement) {
    this.rains = Array.from({ length: RAIN }, () => canvas(el))
    this.front = canvas(el)
    el.append(this.rains[RAIN - 1])
    const between = document.createElement("div")
    between.style.display = "contents"; el.append(between)
    this.direct = new DirectView(between, "")
    this.glCanvas = canvas(el)
    try { this.gl = new GlStage(this.glCanvas) } catch (e) { this.error = String((e as Error).message) }
    this.glCanvas.addEventListener("webglcontextlost", () => { this.error = "O aparelho descartou o WebGL (pouca memória de vídeo). Recarregue a página." })
    this.dolls = new Dolls(el, canvas(el))
    this.density = Math.min(2, window.devicePixelRatio || 1)
  }
  start() { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame) }
  stop() { this.dolls.stop(); this.job++; cancelAnimationFrame(this.raf); this.el.querySelectorAll("canvas").forEach(c => c.remove()) }

  /** Puts a scene up from its beginning; ready when its pictures are. */
  async show(scene: SceneId, tech: Tech, load: number) {
    const job = ++this.job, W = window.innerWidth, H = window.innerHeight, street = !!sceneDef(scene).street, gl = tech === "webgl", back = tech === "back"
    this.scene = scene; this.tech = tech; this.load = load
    this.direct.start(false); this.direct.end()
    this.sim = new Sim(scene, W, H, load); this.sim.step(0)
    showBackdrop(true)
    if (street && (gl || back) && this.gl) {
      const key = `${W}|${H}|${this.density}|${back}`
      if (this.slabs?.key !== key) {
        this.slabs?.list.forEach(s => this.gl!.deleteTexture(s.tex, s.pw, s.ph)); this.slabs = null
        this.street.hidden = false; this.busy = "Preparando as imagens da rua"
        try {
          const list = await streetSlabs(this.gl, W, H, this.density, back, () => job !== this.job, k => { this.busy = `Preparando as imagens da rua: ${Math.round(k * 100)}%` })
          if (job !== this.job) { list.forEach(s => this.gl!.deleteTexture(s.tex, s.pw, s.ph)); return }
          this.slabs = { key, list }
          this.weights[back ? "back" : "webgl"] = list.reduce((n, s) => n + s.pw * s.ph * 4 * 4 / 3, 0)
        } catch (e) { this.error = `Este navegador não deixou transformar a rua em imagens (${(e as Error).name}). Abra no Chrome.` }
        this.busy = ""
      }
    }
    this.street.hidden = !street || gl
    const dolls = scene === "dolls"
    this.floor.hidden = street || gl && !dolls
    if (back) showBackdrop(false)
    this.glCanvas.hidden = !gl && !back || dolls
    this.glCanvas.style.zIndex = back ? "-1" : ""
    this.dolls.density = this.density; this.dolls.show(gl); this.dolls.set(dolls ? Math.round(load) : 0)
    const rain = scene === "rain" || scene === "all"
    this.rains.forEach(c => { c.hidden = gl || !rain })
    this.front.hidden = gl || dolls || scene === "rain" || scene === "street" || scene === "zoom"
    this.frames.length = 0
  }
  setLoad(n: number) { this.load = n; this.sim.setLoad(n); if (this.scene === "dolls") this.dolls.set(Math.round(n)) }

  /** The scene exactly `seconds` after its beginning, standing still (to compare one picture with the other). */
  hold(seconds: number) {
    cancelAnimationFrame(this.raf)
    for (let i = 0; i < seconds * 60; i++) this.sim.step(1 / 60)
    this.draw()
  }
  draw() { if (this.scene === "dolls") return; if (this.tech !== "webgl") this.drawToday(this.tech !== "today"); else if (this.gl) this.drawGl(this.gl) }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const gap = now - this.last
    this.last = now
    if (this.busy || !this.sim || document.hidden) return
    const t0 = performance.now()
    this.sim.step(Math.min(0.05, Math.max(0, gap / 1000)))
    const t1 = performance.now()
    this.draw()
    const f = { gap, sim: t1 - t0, draw: this.scene === "dolls" ? this.tech === "webgl" ? this.dolls.took : 0 : performance.now() - t1 }
    this.keep?.push(f)
    this.frames.push(f)
    let span = 0
    for (const o of this.frames) span += o.gap
    if (span > 600) { this.live = sampleOf(this.frames); this.frames.length = 0 }
  }

  private place(): Place { const { cam, W, H } = this.sim, z = cam.zoom; return { x: W / 2 * (1 - z) - cam.x * z, y: H / 2 * (1 - z) + H * FLOOR * z, z } }

  /** As the game does it: HTML and SVG behind, the figures on one canvas, each plane of the rain on its own. */
  private drawToday(tuned: boolean) {
    const { sim } = this, { W, H } = sim
    if (!this.street.hidden) moveStreet(sim.cam.x, H, sim.cam.zoom, tuned)
    if (this.tech === "back" && this.gl) { this.gl.begin(W, H, this.density, rgb("#1b2338")); glStreet(this.gl, this.slabs?.list ?? [], W, H, sim.cam); this.gl.end() }
    if (sim.rain) this.rains.forEach((c, plane) => {
      const px = plane < 3 ? 0.6 : 1, ctx = fit(c, W, H, px), { size, vx, vy } = rainSpeed(plane)
      if (this.tech === "planes") useGl("always")
      const layer = this.tech === "planes" ? glLayer(ctx) : null
      if (layer) { glDrops(layer.open(), layer.at, "water", sim.drops[plane], sim.drops[plane].length, size, 1, vx, vy); layer.paint() }
      else drawDrops(ctx, "water", sim.drops[plane], sim.drops[plane].length, size, 1, vx, vy)
      ctx.globalAlpha = 1
    })
    if (this.front.hidden) return
    const ctx = fit(this.front, W, H, this.density), at = this.place(), d = this.density
    ctx.setTransform(d * at.z, 0, 0, d * at.z, at.x * d, at.y * d)
    if (this.tech === "game") { useGl("always"); this.direct.start(true); drawGameWorld(ctx, sim, this.direct); this.direct.end(); return }
    for (const a of sim.aliens) drawAlien(ctx, a, a.x)
    for (const fx of sim.effects) { drawStains(ctx, fx, 0, all); drawRemains(ctx, fx, 0, all) }
    for (const p of sim.people) drawPerson(ctx, p, p.x)
    for (const f of sim.fighters) drawZombie(ctx, f.t, f.t.x, tuned)
    for (const fx of sim.effects) { drawSpray(ctx, fx, 0, all); drawFeathers(ctx, fx, 0, all) }
  }

  private drawGl(gl: GlStage) {
    const { sim } = this, { W, H } = sim, at = this.place()
    gl.begin(W, H, this.density, rgb("#1b2338"))
    if (sceneDef(sim.scene).street) glStreet(gl, this.slabs?.list ?? [], W, H, sim.cam)
    else gl.rect(0, H * FLOOR, W, H * (1 - FLOOR), rgb("#2b2a33"))
    if (sim.rain) for (let p = 0; p < RAIN - 1; p++) this.glRain(gl, p)
    for (const a of sim.aliens) glAlien(gl, a, a.x, at)
    for (const fx of sim.effects) glFloor(gl, fx, 0, at, all)
    for (const p of sim.people) glPerson(gl, p, p.x, at)
    for (const f of sim.fighters) glZombie(gl, f.t, f.t.x, at)
    for (const fx of sim.effects) glFlying(gl, fx, 0, at, all)
    if (sim.rain) this.glRain(gl, RAIN - 1)
    gl.end()
  }
  private glRain(gl: GlStage, plane: number) {
    const { size, vx, vy } = rainSpeed(plane), list = this.sim.drops[plane]
    glDrops(gl, { x: 0, y: 0, z: 1 }, "water", list, list.length, size, 1, vx, vy)
  }

  /** What `seconds` of the scene on the screen take, after `warm` s that do not count. Null: stopped. */
  async sample(seconds: number, warm: number): Promise<Sample | null> {
    const job = this.job
    // (the characters' images arrive a sheet at a time: what is measured is after that)
    for (let i = 0; i < 80 && this.scene === "dolls" && this.tech === "webgl" && this.dolls.waiting && job === this.job; i++) await wait(100)
    await wait(warm * 1000); this.keep = []
    await wait(seconds * 1000)
    const got = this.keep; this.keep = null
    return job === this.job && got && got.length > 3 ? sampleOf(got) : null
  }
  /** The biggest load that keeps 60 frames a second (or the screen's own rate, if lower). */
  async limit(from: number, top: number, tick: (load: number) => void, stop: () => boolean): Promise<Limit | null> {
    let held = 0
    for (let n = from; ; n *= 1.35) {
      const load = Math.min(top, Math.round(n))
      this.setLoad(load); tick(load)
      let s = await this.sample(0.9, 0.5)
      // (a single hiccup of the machine is not the limit)
      if (s && s.fps < HELD && !stop()) s = await this.sample(0.9, 0.2)
      if (!s || stop()) return null
      if (s.fps < HELD) return { load: held, more: false }
      held = load
      if (load >= top) return { load, more: true }
    }
  }
}
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
function fit(c: HTMLCanvasElement, W: number, H: number, density: number) {
  const w = Math.round(W * density), h = Math.round(H * density), ctx = c.getContext("2d")!
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.setTransform(density, 0, 0, density, 0, 0)
  return ctx
}
function sampleOf(list: { gap: number; sim: number; draw: number }[]): Sample {
  const mean = (k: "gap" | "sim" | "draw") => list.reduce((a, f) => a + f[k], 0) / list.length, gaps = list.map(f => f.gap).sort((a, b) => a - b)
  return { fps: 1000 / mean("gap"), slow: gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * 0.95))], sim: mean("sim"), draw: mean("draw") }
}
