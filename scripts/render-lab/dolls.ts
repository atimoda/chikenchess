// The game's own characters (lib/chicken/engine.ts), walking, jumping and holding things by themselves: shown by their
// SVG, as the game does today, or painted in WebGL from it.
import { GlStage } from "@/components/pigchicken/draw/gl/batch"
import { RigPainter } from "@/components/pigchicken/draw/gl/rigs"
import { CHICK_STYLES, chickArt } from "@/lib/chicken/chick-art"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { afterGameFrame } from "@/lib/game-frame"
import { ITEM_SVG } from "@/lib/pigchicken/art"
import { FLOOR } from "./scenes"

const CAST = ["caipira", "porco-rosa", "raposa-vermelha", "humano-zelador", "", "angola", "onagadori", "humano-bilheteira"]
const looks = () => { const ids = LOOK_ART.BREEDS.map(b => b.id); return [...CAST.filter(id => !id || ids.includes(id)), ...LOOK_ART.BREEDS.filter(b => b.klass === "humano" && !b.npc).slice(0, 4).map(b => b.id)] }

export class Dolls {
  private all: { eng: ChickenEngine; div: HTMLElement }[] = []
  private painter = new RigPainter()
  private off: () => void
  gl: GlStage | null = null
  webgl = false
  density = 1
  /** ms the last frame took to paint them */
  took = 0
  constructor(private el: HTMLElement, private canvas: HTMLCanvasElement) {
    try { this.gl = new GlStage(canvas, { clear: true }) } catch { /* the lab says it already */ }
    this.off = afterGameFrame(() => this.paint())
  }
  get waiting() { return this.painter.drawn < this.all.length }
  get drawn() { return this.painter.drawn }
  set(n: number) {
    const W = window.innerWidth, H = window.innerHeight, cast = looks(), items = Object.values(ITEM_SVG).filter(s => s && !s.includes("<image")) as string[]
    while (this.all.length > n) { const d = this.all.pop()!; d.eng.destroy(); d.div.remove() }
    while (this.all.length < n) {
      const i = this.all.length, div = document.createElement("div"), id = cast[i % cast.length]
      div.style.cssText = "position:absolute;inset:0;pointer-events:none"
      this.el.append(div)
      const eng = createChickenEngine(div, { groundHeight: H * (1 - FLOOR), fixedScale: true, ghost: true, ...(id ? { look: LOOK_ART.breedLook(id) } : { species: "chick" as const, art: chickArt(CHICK_STYLES[i % CHICK_STYLES.length]) }) })
      eng.setDevices([])
      let t = (i * 0.77) % 3, right = i % 2 === 0
      if (i % 6 === 5) eng.setGame({ buddha: 2, fizz: 1 })
      eng.setBot(dt => { t += dt; const x = eng.getState().x; if (x > W - 70) right = false; else if (x < 70) right = true; const beat = (t + i * 0.3) % 4; return { [right ? "right" : "left"]: beat < 2.8, jump: beat > 1 && beat < 1.2, run: i % 3 === 0 } as never })
      eng.placeAt(80 + ((i * 0.618) % 1) * (W - 160), H * FLOOR, right ? 1 : -1)
      if (i % 3 === 1 && id) eng.setHeld({ svg: items[i % items.length], itemKey: `lab${i}`, angle: right ? -0.2 : Math.PI + 0.2, kick: 0 })
      this.all.push({ eng, div })
    }
  }
  show(webgl: boolean) { this.webgl = webgl; this.canvas.hidden = !webgl; if (!webgl) this.painter.release() }
  paint() {
    if (!this.webgl || !this.gl || !this.all.length) return
    const t = performance.now(), W = window.innerWidth, H = window.innerHeight
    this.gl.begin(W, H, this.density, null)
    this.painter.paint(this.gl, this.all.map(d => d.div.firstElementChild as SVGSVGElement), W, H)
    this.gl.end()
    this.took = performance.now() - t
  }
  stop() { this.set(0); this.off(); this.painter.release() }
}
