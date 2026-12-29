// The neck of the Braços do violão (lib/pigchicken/fretboard.ts has the rules; the guitar's body, which stands still, is
// components/pigchicken/fretboard-art.tsx): its pieces with their cracks, the strings, the notes, the glint round their
// borders, the rounds done round the sound hole and the button. Each one is painted once in a small canvas, and laid in
// WebGL or, where there is none (Desenho: Clássico), by the 2D canvas, from the same list.
import { addUseTag } from "@/lib/pigchicken/use-tags"
import { t } from "@/lib/i18n"
import {
  BLOCK_COLORS, BUTTON, CRACKS, FRETBOARD_SIZE, FRETS, HINT_TIME, HOLE, NECK, PIECES,
  boardOf, buttonAt, buttonShown, clearLit, crackOpen, degreeNow, fretWire, fretY, isLit, neckStands, onPiece, pieceAt, pieceBox, piecePose, roundsOf, showAt, stringX,
  type BoardNote, type FretboardLabel, type FretboardState, type Pose,
} from "@/lib/pigchicken/fretboard"
import { fretboardsEdited, fretboardsSeen, type FretboardSeen } from "@/lib/pigchicken/fretboard-store"
import { NOTE_NAMES } from "@/lib/pigchicken/music"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { rgb, type GlStage } from "./gl/batch"
import type { Place } from "./gl/layer"
import type { Ctx } from "./shared"

type Shape = { x: number; y: number; alpha: number } & (
  | { img: HTMLCanvasElement; w: number; h: number; a: number }
  | { to: [number, number]; mid: [number, number]; line: string; width: number }
  | { arc: string; r: number; from: number; till: number; width: number })

// ---------- the painted pieces ----------
const kept = new Map<string, HTMLCanvasElement>()
// px of a piece's canvas per world px: close to what the screen shows, so a far neck does not flicker
let sharp = 1
const sharpFor = (z: number) => { sharp = z <= 0.6 ? 0.75 : z <= 1.1 ? 1.25 : 2 }
function piece(key: string, w: number, h: number, paint: (g: Ctx) => void) {
  const id = `${key}@${sharp}`
  let c = kept.get(id)
  if (!c) {
    c = document.createElement("canvas"); c.width = Math.ceil(w * sharp); c.height = Math.ceil(h * sharp)
    const g = c.getContext("2d")!; g.scale(sharp, sharp); paint(g); kept.set(id, c)
  }
  return c
}
const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif"
const noise = (n: number) => { const v = Math.sin(n * 91.7 + 47.3) * 24634.6345; return v - Math.floor(v) }

/** The whole neck, in the element's px. */
function paintNeck(g: Ctx) {
  // the headstock, with its three pegs on each side
  g.fillStyle = "#e9e1cf"; g.strokeStyle = "#8a7a5c"; g.lineWidth = 1.5
  for (const y of [38, 76, 114]) for (const side of [-1, 1]) {
    const x = NECK.mid + side * 166
    g.fillStyle = "#c9a24b"; g.fillRect(Math.min(x, x + side * 14), y - 4, 14, 8)
    g.fillStyle = "#f1e9d6"; g.beginPath(); g.ellipse(x + side * 20, y, 9, 13, 0, 0, Math.PI * 2); g.fill(); g.stroke()
  }
  const head = g.createLinearGradient(NECK.l, 0, NECK.r, 0)
  head.addColorStop(0, "#5f3417"); head.addColorStop(0.5, "#8a5226"); head.addColorStop(1, "#5f3417")
  g.fillStyle = head
  g.beginPath(); g.moveTo(NECK.l, NECK.nut); g.lineTo(NECK.l - 16, 120); g.lineTo(NECK.l - 16, 26)
  g.quadraticCurveTo(NECK.l + 40, 18, NECK.mid - 34, 6); g.quadraticCurveTo(NECK.mid, 20, NECK.mid + 34, 6); g.quadraticCurveTo(NECK.r - 40, 18, NECK.r + 16, 26)
  g.lineTo(NECK.r + 16, 120); g.lineTo(NECK.r, NECK.nut); g.closePath(); g.fill()
  // the board: dark rosewood, its grain along the neck
  g.fillStyle = "#2f1d17"; g.fillRect(NECK.l, NECK.nut, NECK.r - NECK.l, NECK.end - NECK.nut)
  for (let i = 0; i < 90; i++) {
    const x = NECK.l + noise(i) * (NECK.r - NECK.l), y = NECK.nut + noise(i + 200) * (NECK.end - NECK.nut - 160), h = 60 + noise(i + 400) * 260
    g.fillStyle = noise(i + 600) > 0.45 ? "rgba(122,72,48,.2)" : "rgba(12,6,4,.3)"
    g.fillRect(x, y, 1.5 + noise(i + 800) * 5, Math.min(h, NECK.end - y))
  }
  // the inlays between the third and the fourth string (two at the 12th), under the notes
  g.fillStyle = "#efeadd"
  for (const f of [3, 5, 7, 9, 15]) { g.beginPath(); g.arc(NECK.mid, fretY(f), 6.5, 0, Math.PI * 2); g.fill() }
  for (const x of [NECK.mid - 50, NECK.mid + 50]) { g.beginPath(); g.arc(x, fretY(12), 6.5, 0, Math.PI * 2); g.fill() }
  // the frets and the nut
  for (let f = 1; f <= FRETS; f++) {
    g.fillStyle = "#8f8a80"; g.fillRect(NECK.l, fretWire(f) - 1, NECK.r - NECK.l, 4)
    g.fillStyle = "#ece8df"; g.fillRect(NECK.l, fretWire(f) - 1.5, NECK.r - NECK.l, 2)
  }
  g.fillStyle = "#f4eedd"; g.fillRect(NECK.l - 2, NECK.nut - 5, NECK.r - NECK.l + 4, 9)
  g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(NECK.l, NECK.nut, 5, NECK.end - NECK.nut); g.fillRect(NECK.r - 5, NECK.nut, 5, NECK.end - NECK.nut)
  // the frets' numbers beside it, the ones with an inlay stronger, and the open strings' names
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "rgba(38,20,12,.75)"
  for (let f = 1; f <= FRETS; f++) {
    const marked = [3, 5, 7, 9, 12, 15].includes(f)
    g.font = `${marked ? 800 : 600} ${marked ? 23 : 18}px ${SANS}`; g.lineWidth = 4
    g.strokeText(String(f), 88, fretY(f)); g.fillStyle = marked ? "#ffffff" : "#e6d9c8"; g.fillText(String(f), 88, fretY(f))
  }
  g.font = `700 17px ${SANS}`; g.fillStyle = "#f3dcae"
  ;[..."EADGBE"].forEach((n, s) => g.fillText(n, stringX(s), 108))
}
const crackPath = (g: Ctx, c: number, back = false, dy = 0) => (back ? [...CRACKS[c]].reverse() : CRACKS[c]).forEach(([x, y]) => g.lineTo(x, y + dy))
/** One of the ten pieces: the neck between two cracks (a hair over the next one, so a closed crack does not show). */
const neckPiece = (i: number) => {
  const b = pieceBox(i)
  return piece(`neck${i}`, b.r - b.l, b.b - b.t, g => {
    g.translate(-b.l, -b.t)
    g.beginPath()
    if (i) crackPath(g, i - 1); else { g.moveTo(b.l, b.t); g.lineTo(b.r, b.t) }
    if (i < PIECES - 1) crackPath(g, i, true, 2); else { g.lineTo(b.r, b.b); g.lineTo(b.l, b.b) }
    g.closePath(); g.clip()
    paintNeck(g)
  })
}
// an open crack: the dark inside, with the pale wood of its torn edge
const CRACK_H = 70
const crackImage = (c: number) => {
  const w = NECK.r - NECK.l + 8, top = CRACKS[c].reduce((n, [, y]) => n + y, 0) / CRACKS[c].length - CRACK_H / 2
  return { top, w, img: piece(`crack${c}`, w, CRACK_H, g => {
    g.translate(-NECK.l + 4, -top)
    g.beginPath(); g.rect(NECK.l, top, NECK.r - NECK.l, CRACK_H); g.clip()
    g.lineJoin = "miter"
    const line = (dy: number, width: number, color: string) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); CRACKS[c].forEach(([x, y]) => g.lineTo(x, y + dy)); g.stroke() }
    line(1, 9, "#c08a55"); line(0, 6, "#0d0705")
    // the splinters that run off it
    g.lineWidth = 2; g.strokeStyle = "#0d0705"
    CRACKS[c].forEach(([x, y], k) => { if (k % 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (noise(c * 9 + k) - 0.5) * 34, y + (noise(c * 9 + k + 50) > 0.5 ? 24 : -24)); g.stroke() } })
  }) }
}

const DOT = 21, DOT_BOX = DOT * 2 + 6
const written = (n: BoardNote, label: FretboardLabel) => label === "degree" ? String(n.degree) : label === "name" ? NOTE_NAMES[n.midi % 12] : ""
/** A note: its block's colour, a white ring and what is written on it. */
const dotImage = (group: number, text: string, lit: boolean) => piece(`dot${group}:${text}:${lit}`, DOT_BOX, DOT_BOX, g => {
  const color = BLOCK_COLORS[group], pale = group === 0 || group === 3
  g.translate(DOT_BOX / 2, DOT_BOX / 2)
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, DOT, 0, Math.PI * 2); g.fill()
  if (lit) {
    const shine = g.createRadialGradient(0, -4, 2, 0, 0, DOT)
    shine.addColorStop(0, "rgba(255,255,255,.75)"); shine.addColorStop(1, "rgba(255,255,255,.12)")
    g.fillStyle = shine; g.beginPath(); g.arc(0, 0, DOT, 0, Math.PI * 2); g.fill()
  }
  g.strokeStyle = group ? "#ffffff" : lit ? "#ffffff" : "#6b5a44"; g.lineWidth = lit ? 3.5 : 2; g.beginPath(); g.arc(0, 0, DOT - 0.5, 0, Math.PI * 2); g.stroke()
  g.font = `800 ${text.length > 2 ? 16 : text.length > 1 ? 19 : 24}px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"
  if (!pale) { g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.28)"; g.strokeText(text, 0, 1.5) }
  g.fillStyle = pale ? "#1d1410" : "#ffffff"; g.fillText(text, 0, 1.5)
})
const GLOW_BOX = 118
const glowImage = (group: number) => piece(`glow${group}`, GLOW_BOX, GLOW_BOX, g => {
  const s = g.createRadialGradient(GLOW_BOX / 2, GLOW_BOX / 2, DOT - 4, GLOW_BOX / 2, GLOW_BOX / 2, GLOW_BOX / 2), c = group ? BLOCK_COLORS[group] : "#ffe9a8"
  s.addColorStop(0, "#fffbe8"); s.addColorStop(0.2, `${c}dd`); s.addColorStop(1, `${c}00`)
  g.fillStyle = s; g.fillRect(0, 0, GLOW_BOX, GLOW_BOX)
})
const GLINT_BOX = 90
/** The glint: a bright head with its tail, on the border of a note (turned as it runs), and a little star. */
const glintImage = () => piece("glint", GLINT_BOX, GLINT_BOX, g => {
  g.translate(GLINT_BOX / 2, GLINT_BOX / 2); g.lineCap = "round"
  for (let k = 0; k < 24; k++) {
    g.strokeStyle = `rgba(255,${Math.round(208 + k * 1.9)},${Math.round(90 + k * 6)},${(k + 1) / 24})`; g.lineWidth = 3 + k * 0.17
    g.beginPath(); g.arc(0, 0, DOT + 3, (k - 24) * 0.115, (k - 23) * 0.115); g.stroke()
  }
  star(g, DOT + 3, 0, 19)
})
function star(g: Ctx, x: number, y: number, r: number) {
  g.fillStyle = "#ffffff"; g.beginPath()
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.2 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
  g.closePath(); g.fill()
}
const sparkImage = () => piece("spark", 24, 24, g => star(g, 12, 12, 11))
const buttonImage = (text: string, strong: boolean) => piece(`button:${strong}:${text}`, BUTTON.w + 8, BUTTON.h + 8, g => {
  g.translate(4, 4)
  g.fillStyle = strong ? "#fff4d6" : "#f0dcb0"; g.strokeStyle = "#5a3316"; g.lineWidth = 3
  g.beginPath(); g.roundRect(0, 0, BUTTON.w, BUTTON.h, BUTTON.h / 2); g.fill(); g.stroke()
  g.fillStyle = "#3d210e"; g.textAlign = "center"; g.textBaseline = "middle"
  let size = 23
  do g.font = `700 ${size--}px ${SANS}`; while (size > 11 && g.measureText(text).width > BUTTON.w - 34)
  g.fillText(text, BUTTON.w / 2, BUTTON.h / 2 + 1)
})
const keyImage = (text: string) => piece(`key:${text}`, 60, 24, g => {
  g.font = `700 14px ui-monospace, Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"
  g.lineWidth = 4; g.strokeStyle = "rgba(20,12,8,.85)"; g.strokeText(text, 30, 12); g.fillStyle = "#ffffff"; g.fillText(text, 30, 12)
})

// ---------- one frame of a guitar ----------
const pieceOf = new WeakMap<BoardNote, number>()
const notePiece = (n: BoardNote) => { let i = pieceOf.get(n); if (i === undefined) pieceOf.set(n, i = pieceAt(stringX(n.string), fretY(n.fret))); return i }
const STRINGS = [["#d9a441", 4], ["#d9a441", 3.4], ["#d9a441", 2.8], ["#e8e2d2", 2.6], ["#e8e2d2", 2.1], ["#e8e2d2", 1.7]] as const
/** The note each player who climbed the neck would play with Usar, and the button in reach (fretboard-play.ts). */
export type FretboardMark = { note: number; key: string; by: string }
export const fretboardMarks = new Map<string, FretboardMark[]>()
/** The note or the button under the mouse. */
export const fretboardHover: { id: string; note: number } = { id: "", note: -1 }

const bump = (x: number) => 1 + Math.sin(Math.min(1, x) * Math.PI) * 0.28
function shapes(b: FretboardSeen): Shape[] {
  const out: Shape[] = [], s: FretboardState = b.state, edited = fretboardsEdited(), { notes, same: degrees } = boardOf(b.params)
  const poses: Pose[] = Array.from({ length: PIECES }, (_, i) => piecePose(s, b.params, i)), stands = neckStands(s)
  const img = (at: { x: number; y: number }, i: HTMLCanvasElement, w: number, h: number, a = 0, alpha = 1) => { if (alpha > 0.01) out.push({ img: i, x: b.x + at.x, y: b.y + at.y, w, h, a, alpha }) }
  // the rounds done, round the sound hole
  const rounds = roundsOf(b.params), done = s.phase === "won" ? rounds : s.phase === "idle" || s.phase === "show" ? 0 : s.round + (s.phase === "clear" ? 1 : 0), gap = rounds > 1 ? 0.1 : 0
  for (let i = 0; i < rounds; i++) {
    const from = -Math.PI / 2 + i * Math.PI * 2 / rounds + gap / 2, till = from + Math.PI * 2 / rounds - gap, on = i < done
    out.push({ arc: on ? "#ffd24a" : "#7a4a22", x: b.x + HOLE.x, y: b.y + HOLE.y, r: HOLE.r + 11, from, till, width: on ? 9 : 6, alpha: 1 })
  }
  // the neck, its cracks and the strings over it
  for (let i = PIECES - 1; i >= 0; i--) {
    const box = pieceBox(i), at = onPiece(poses[i], i, (box.l + box.r) / 2, (box.t + box.b) / 2)
    img(at, neckPiece(i), box.r - box.l, box.b - box.t, poses[i].a)
  }
  if (stands) {
    CRACKS.forEach((_, c) => {
      const open = crackOpen(c, s.misses, b.params.misses)
      if (!open) return
      const { img: line, top, w } = crackImage(c)
      img({ x: NECK.mid + (poses[c].dx + poses[c + 1].dx) / 2, y: top + CRACK_H / 2 }, line, w, CRACK_H, 0, open)
    })
    const rung: { t: number; y: number }[] = STRINGS.map(() => ({ t: 9, y: 0 }))
    s.rang.forEach((v, i) => { const n = notes[i]; if (n && v < rung[n.string].t) rung[n.string] = { t: v, y: n.fret ? fretWire(n.fret) : NECK.nut } })
    STRINGS.forEach(([line, width], k) => {
      const x = b.x + stringX(k), top = b.y + 124, bottom = b.y + FRETBOARD_SIZE.h - 4, { t: rang, y } = rung[k]
      const swing = rang < 1.1 ? Math.sin(rang * 95) * 5 * (1 - rang / 1.1) ** 2 : 0, from = swing ? b.y + y : top
      if (swing) out.push({ line, width, x, y: top, mid: [x, (top + from) / 2], to: [x, from], alpha: 1 })
      out.push({ line, width, x, y: from, mid: [x + swing * 2, (from + bottom) / 2], to: [x, bottom], alpha: 1 })
    })
  }
  // the notes
  const same = new Set(s.phase === "play" && b.params.glint ? degrees[degreeNow(s)] : []), hint = s.hintT < HINT_TIME ? s.hintT / HINT_TIME : -1
  const at = (i: number) => { const n = notes[i], k = notePiece(n); return onPiece(poses[k], k, stringX(n.string), fretY(n.fret)) }
  notes.forEach((n, i) => {
    if (!edited && i >= s.shown) return
    const p = at(i), lit = isLit(s, b.params, i), rang = s.rang.get(i), pop = s.phase === "show" ? Math.min(1, 0.4 + Math.max(0, s.t - showAt(b.params, i)) / 0.12 * 0.6) : 1
    const size = pop * (rang !== undefined && rang < 0.22 ? bump(rang / 0.22) : 1) * (fretboardHover.id === b.id && fretboardHover.note === i ? 1.1 : 1)
    const glow = lit ? 1 : rang !== undefined && rang < 0.5 && s.phase !== "broken" ? 0.8 * (1 - rang / 0.5) : 0
    if (glow) img(p, glowImage(n.group), GLOW_BOX * size, GLOW_BOX * size, 0, glow)
    img(p, dotImage(n.group, written(n, b.params.label), lit), DOT_BOX * size, DOT_BOX * size, stands ? 0 : poses[notePiece(n)].a)
    if (hint < 0 || !same.has(i) || lit) return
    // the glint: twice round the border, with a few sparks left behind
    const fade = Math.min(1, hint * 8, (1 - hint) * 5), turn = -Math.PI / 2 + hint * Math.PI * 4
    out.push({ arc: "#ffe08a", x: b.x + p.x, y: b.y + p.y, r: DOT + 3, from: 0, till: Math.PI * 2, width: 3, alpha: fade * 0.55 })
    img(p, glintImage(), GLINT_BOX, GLINT_BOX, turn, fade)
    for (let k = 1; k <= 3; k++) {
      const a = turn - k * 0.9, life = (hint * 9 + k * 0.33) % 1
      img({ x: p.x + Math.cos(a) * (DOT + 4 + life * 13), y: p.y + Math.sin(a) * (DOT + 4 + life * 13) }, sparkImage(), 20 * (1 - life * 0.6), 20 * (1 - life * 0.6), a, fade * (1 - life))
    }
  })
  // a round done: one ring goes out of its notes as they go off
  if (s.phase === "clear") {
    const ring = (i: number, u: number) => { const p = at(i); if (u < 1) out.push({ arc: "#fff3c4", x: b.x + p.x, y: b.y + p.y, r: DOT + u * 24, from: 0, till: Math.PI * 2, width: 3, alpha: (1 - u) * 0.9 }) }
    const off = s.t - clearLit(s, b.params)
    if (off > 0) for (const i of degrees[degreeNow(s)] ?? []) ring(i, off / 0.5)
    // (and one of each as they are played in a row)
    else if (s.replayed) s.rang.forEach((v, i) => ring(i, v / 0.5))
  }
  // the button, and what Usar would play
  if (buttonShown(s)) {
    const p = buttonAt(s), over = fretboardHover.id === b.id && fretboardHover.note < 0
    img(p, buttonImage(s.phase === "broken" ? t("Tentar de novo") : t("Jogar de novo"), over), BUTTON.w + 8, BUTTON.h + 8)
  }
  for (const m of fretboardMarks.get(b.id) ?? []) {
    const p = m.note < 0 ? buttonAt(s) : at(m.note)
    if (m.note >= 0) out.push({ arc: "#7bdff2", x: b.x + p.x, y: b.y + p.y, r: DOT + 5, from: 0, till: Math.PI * 2, width: 3, alpha: 1 })
    if (!m.key) continue
    const k = m.note < 0 ? { x: p.x, y: p.y - BUTTON.h / 2 - 14 } : { x: p.x + DOT + 24, y: p.y }
    img(k, keyImage(m.key), 60, 24)
    addUseTag(m.by, b.x + k.x, b.y + k.y, Math.max(20, m.key.length * 8.5), 20)
  }
  return out
}
// (thrown aside, the pieces go past the element's sides)
const SPREAD = 340
/** The guitars in view (px of the screen per world px: z). */
export function fretboardsInView(view: ViewRect, z: number): Shape[] {
  const list = fretboardsSeen().filter(b => intersectsView({ x: b.x - SPREAD, y: b.y - 260, w: FRETBOARD_SIZE.w + SPREAD * 2, h: FRETBOARD_SIZE.h + 300 }, view, 0))
  if (!list.length) return []
  sharpFor(z)
  return list.flatMap(shapes)
}

export function glFretboards(gl: GlStage, list: readonly Shape[], camX: number, at: Place) {
  const z = at.z, X = (x: number) => at.x + (x - camX) * z, Y = (y: number) => at.y + y * z
  for (const s of list) {
    if ("line" in s) gl.stroke(X(s.x), Y(s.y), X(s.mid[0]), Y(s.mid[1]), X(s.to[0]), Y(s.to[1]), s.width * z, rgb(s.line), s.alpha)
    else if ("arc" in s) gl.arc(X(s.x), Y(s.y), s.r * z, s.from, s.till, s.width * z, rgb(s.arc), s.alpha)
    else {
      const cos = Math.cos(s.a) * z, sin = Math.sin(s.a) * z, ax = s.w * cos, ay = s.w * sin, bx = -s.h * sin, by = s.h * cos
      gl.image(s.img, X(s.x) - (ax + bx) / 2, Y(s.y) - (ay + by) / 2, ax, ay, bx, by, s.alpha)
    }
  }
}
export function drawFretboards(ctx: Ctx, list: readonly Shape[], camX: number) {
  ctx.save(); ctx.lineCap = "round"
  const whole = ctx.globalAlpha
  for (const s of list) {
    ctx.globalAlpha = whole * s.alpha
    if ("line" in s) { ctx.strokeStyle = s.line; ctx.lineWidth = s.width; ctx.beginPath(); ctx.moveTo(s.x - camX, s.y); ctx.quadraticCurveTo(s.mid[0] - camX, s.mid[1], s.to[0] - camX, s.to[1]); ctx.stroke() }
    else if ("arc" in s) { ctx.strokeStyle = s.arc; ctx.lineWidth = s.width; ctx.beginPath(); ctx.arc(s.x - camX, s.y, s.r, s.from, s.till); ctx.stroke() }
    else if (!s.a) ctx.drawImage(s.img, s.x - camX - s.w / 2, s.y - s.h / 2, s.w, s.h)
    else { ctx.save(); ctx.translate(s.x - camX, s.y); ctx.rotate(s.a); ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore() }
  }
  ctx.restore()
}
