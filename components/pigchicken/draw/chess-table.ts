// The Mesas de xadrez (lib/pigchicken/chess-table.ts) drawn in the world: a wooden table with a chess board and its
// pieces on top and a stool at each side; under the top, its options as tags (the city on the left half, the radius
// of its music on the right half, and between them the padlock of its ChickenChess or, once a Chave opened it, the
// game of the next match) that change like an airport board; over the table, the photo of the city picked or, while a
// match is on, its board, for everyone to follow; over each stool, the name of who is in its queue (or "Bot"); under the stool a player of this
// screen stands on, what Usar does there.
//
// The pieces on the table follow the table: seen from the side (the white pieces at the left stool, the a-file at the
// back), messed up with no match; the side of a player who sits down sets itself up, and during the match they
// stand where the match has them, the taken ones lying beside the board. They slide from one place to the next.
import { addTextTag } from "@/lib/pigchicken/use-tags"
import { cities, getCityById } from "@/lib/cities-data"
import { CHESS_RANDOM, CHESS_START_FEN, CHESS_TAG_H, CHESS_MODE_W, CHESS_PROMPT_LABELS, chessRadiusLabel, chessStool, chessTop, chessWhoParts, isBot, npcOf, whoOf, type ChessOption, type ChessSide, type ChessTableState } from "@/lib/pigchicken/chess-table"
import { CHESS_BOARD_W, CHESS_DZ, CHESS_SQ, PIECE_H, messPlaces, pieceSize, takenPlace, type PieceKind, type PiecePlace } from "@/lib/pigchicken/chess-pieces"
import { chessTableStore, type ChessTableBox } from "@/lib/pigchicken/chess-table-store"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { getNetState } from "@/lib/chicken/online-room"
import { PLAYER_COLORS } from "@/lib/chicken/lobby"
import { chessHints, chessNear } from "../chess-table-play"
import { npcNames } from "@/lib/pigchicken/npc-talk-store"
import { PIECE_IMAGE_PX, pieceImage, type PieceId } from "@/lib/chess-piece-image"
import { type Ctx } from "./shared"
import { t as tr } from "@/lib/i18n"

const WOOD = "#6b4226", WOOD_DARK = "#43271a", WOOD_LIGHT = "#8d5a36"
const GOLD = "#ffd34a"
// how long a tag's value takes to change, and the photo to come in (ms)
const FLIP_MS = 260, PHOTO_MS = 450

// the photos of the cities, loaded once each
const photos = new Map<string, HTMLImageElement>()
function photoOf(url: string) {
  let im = photos.get(url)
  if (!im) { im = new Image(); im.decoding = "async"; im.src = url; photos.set(url, im) }
  return im.complete && im.naturalWidth > 0 ? im : null
}

// the cities a table goes through after Random: the map's, by year
let order: string[] | null = null
export const chessCityOrder = () => (order ??= [...cities].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name)).map(c => c.id))

export const chessCityLabel = (city: string) => {
  if (city === CHESS_RANDOM) return tr("Random")
  const c = getCityById(city)
  return c ? `${c.year} ${c.name}` : city
}

export function drawChessTables(ctx: Ctx, camX: number, view: ViewRect, people: { names?: Record<string, string>; colors?: Record<string, string> }) {
  const boxes = chessTableStore.boxes
  if (!boxes.length) return
  const now = performance.now()
  for (const b of boxes) {
    if (!intersectsView({ x: b.x, y: b.y - 260, w: b.w, h: b.h + 300 }, view, 32)) continue
    ctx.save()
    drawStools(ctx, b, camX)
    drawTable(ctx, b, camX)
    drawTags(ctx, b, camX, now)
    if (chessTableStore.state(b.id).phase === "playing") drawMatchBoard(ctx, b, camX)
    else { drawPhoto(ctx, b, camX, now); drawFixed(ctx, b, camX, now) }
    drawSeats(ctx, b, camX, people)
    ctx.restore()
  }
}

function drawStools(ctx: Ctx, b: ChessTableBox, camX: number) {
  for (const side of [0, 1] as const) {
    const s = chessStool(b, side), l = s.l - camX, w = s.r - s.l, h = s.floor - s.top
    // three legs and a rung
    ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 5; ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(l + 8, s.top + 8); ctx.lineTo(l + 4, s.floor)
    ctx.moveTo(l + w - 8, s.top + 8); ctx.lineTo(l + w - 4, s.floor)
    ctx.moveTo(l + w / 2, s.top + 8); ctx.lineTo(l + w / 2, s.floor - 2)
    ctx.stroke()
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l + 7, s.top + h * 0.62); ctx.lineTo(l + w - 7, s.top + h * 0.62); ctx.stroke()
    // the seat: a round cushion on a wooden disc
    ctx.fillStyle = WOOD; ctx.beginPath(); ctx.roundRect(l, s.top, w, 9, 3); ctx.fill()
    ctx.fillStyle = "#b8323a"; ctx.beginPath(); ctx.ellipse(l + w / 2, s.top + 1, w / 2 - 3, 5, 0, Math.PI, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(l + 3, s.top + 2, w - 6, 1.5)
  }
}

function drawTable(ctx: Ctx, b: ChessTableBox, camX: number) {
  const t = chessTop(b), l = t.l - camX, w = t.r - t.l
  // the legs and the apron (the tags hang on it)
  ctx.fillStyle = WOOD_DARK
  ctx.fillRect(l + 12, t.bottom, 12, t.floorY - t.bottom)
  ctx.fillRect(l + w - 24, t.bottom, 12, t.floorY - t.bottom)
  ctx.fillRect(l + 18, t.floorY - 26, w - 36, 5)
  ctx.fillStyle = WOOD; ctx.fillRect(l + 6, t.bottom, w - 12, CHESS_TAG_H + 8)
  // the top, going back behind its front edge as far as the board does: the pieces beside the board lie on it
  const back = t.top - 2 - 8 * DZ
  ctx.fillStyle = WOOD; ctx.beginPath(); ctx.moveTo(l - 6, t.top + 2); ctx.lineTo(l, back); ctx.lineTo(l + w, back); ctx.lineTo(l + w + 6, t.top + 2); ctx.closePath(); ctx.fill()
  ctx.fillStyle = "rgba(255,255,255,0.1)"; ctx.fillRect(l, back, w, 1.5)
  ctx.fillStyle = WOOD_LIGHT; ctx.beginPath(); ctx.roundRect(l - 6, t.top, w + 12, t.bottom - t.top, 3); ctx.fill()
  ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(l - 4, t.top + 2, w + 8, 2)
  // the board on it, seen from its side: its front edge, its squares going back, the pieces standing on them
  const bl = l + (w - BOARD_W) / 2, front = t.top - 1
  ctx.fillStyle = "#1c1410"; ctx.fillRect(bl - 3, front - 1, BOARD_W + 6, 8)
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#3b2b22" : "#e9dcc4"; ctx.fillRect(bl + (i * BOARD_W) / 8, front + 1, BOARD_W / 8, 5) }
  for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
    ctx.fillStyle = (x + z) % 2 === 0 ? "#5a4231" : "#e3d3b4"
    ctx.fillRect(bl + x * SQ, front - 1 - (8 - z) * DZ, SQ, DZ)
  }
  const list = stepPieces(b)
  for (const p of list) drawPiece(ctx, bl + (p.x + 0.5) * SQ, front - 1 - (7.5 - p.z) * DZ, p.kind, p.white, pieceSize(p.z), p.tip)
}

// ---------- the pieces on the table ----------

const BOARD_W = CHESS_BOARD_W, SQ = CHESS_SQ, DZ = CHESS_DZ
// a piece on the table: along the table (x: 0 the first rank, at the left stool; 8 the last), going back (z: 0 the
// a-file, at the back, to 7) and how far it lies over (tip, radians); where it goes next
type Piece = { kind: PieceKind; white: boolean; x: number; z: number; tip: number; tx: number; tz: number; ttip: number }
type TablePieces = { list: Piece[]; key: string; at: number }
const tables = new Map<string, TablePieces>()
const START: [PieceKind, boolean][] = []
for (const ch of "rnbqkbnrpppppppp") START.push([ch as PieceKind, true])
for (const ch of "rnbqkbnrpppppppp") START.push([ch as PieceKind, false])

// a little random of its own for each table: the same mess every time it is messed up
function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }

// the squares of a position (FEN): [kind, white, x, z]
function squaresOf(fen: string): [PieceKind, boolean, number, number][] {
  const out: [PieceKind, boolean, number, number][] = []
  fen.split(" ")[0].split("/").forEach((row, r) => {
    let c = 0
    for (const ch of row) {
      if (/\d/.test(ch)) { c += Number(ch); continue }
      out.push([ch.toLowerCase() as PieceKind, ch === ch.toUpperCase(), 7 - r, c])
      c++
    }
  })
  return out
}

// where each piece of a table goes now: [kind, white, x, z, tip] for the ones set up; the rest are messed up
function targetsOf(st: ChessTableState): { set: [PieceKind, boolean, number, number][]; mess: (white: boolean) => boolean; key: string } {
  const m = st.match
  if (st.phase !== "idle" && m) return { set: squaresOf(m.fen), mess: () => false, key: `m:${m.serial}:${m.fen}` }
  // no match: the side of whoever sits down sets itself up
  const all = squaresOf(CHESS_START_FEN), w = !!st.seats[0], k = !!st.seats[1]
  return { set: all.filter(([, white]) => (white ? w : k)), mess: white => !(white ? w : k), key: `q:${w}:${k}` }
}

function stepPieces(b: ChessTableBox): Piece[] {
  const st = chessTableStore.state(b.id), now = performance.now()
  let tp = tables.get(b.id)
  const target = targetsOf(st)
  const fresh = !tp
  if (!tp) {
    // a new table: its pieces are where they go from the start
    tp = { list: START.map(([kind, white]) => ({ kind, white, x: 3.5, z: 3.5, tip: 0, tx: 3.5, tz: 3.5, ttip: 0 })), key: "", at: now }
    tables.set(b.id, tp)
  }
  if (tp.key !== target.key) {
    tp.key = target.key
    // each place set up takes the nearest free piece of its kind and color (a promoted pawn: any of its color)
    const free = new Set(tp.list)
    const pick = (kind: PieceKind, white: boolean, x: number, z: number, any: boolean) => {
      let best: Piece | null = null, bd = Infinity
      for (const p of free) {
        if (p.white !== white || (!any && p.kind !== kind)) continue
        const d = (p.x - x) ** 2 + (p.z - z) ** 2
        if (d < bd) { bd = d; best = p }
      }
      return best
    }
    const left: [PieceKind, boolean, number, number][] = []
    for (const sq of target.set) {
      const p = pick(sq[0], sq[1], sq[2], sq[3], false)
      if (p) { free.delete(p); p.tx = sq[2]; p.tz = sq[3]; p.ttip = 0 } else left.push(sq)
    }
    for (const sq of left) { const p = pick(sq[0], sq[1], sq[2], sq[3], true); if (p) { free.delete(p); p.kind = sq[0]; p.tx = sq[2]; p.tz = sq[3]; p.ttip = 0 } }
    // the others: messed up (no match) or lying beside the board, each color at its own side (taken)
    const messed = [...free].filter(p => target.mess(p.white)), taken = { w: 0, b: 0 }
    const spots = messPlaces(messed.map(p => p.kind), target.set.map(([, , x, z]) => ({ x, z })), mulberry(hash(`${b.id}:mess`)))
    const go = (p: Piece, to: PiecePlace) => { p.tx = to.x; p.tz = to.z; p.ttip = to.tip }
    messed.forEach((p, i) => go(p, spots[i]))
    for (const p of free) if (!target.mess(p.white)) go(p, takenPlace(p.white, p.white ? taken.w++ : taken.b++))
    if (fresh) for (const p of tp.list) { p.x = p.tx; p.z = p.tz; p.tip = p.ttip }
    tp.list.sort((a, c) => a.tz - c.tz)
  }
  const dt = Math.min(0.1, (now - tp.at) / 1000), k = 1 - Math.exp(-dt * 7)
  tp.at = now
  for (const p of tp.list) { p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; p.tip += (p.ttip - p.tip) * k }
  // the ones at the back first
  tp.list.sort((a, c) => a.z - c.z)
  return tp.list
}

// a little piece's silhouette standing at (x, y) (its base), at a size, lying over by `tip` (radians)
function drawPiece(ctx: Ctx, x: number, y: number, kind: PieceKind, white: boolean, size: number, tip = 0) {
  ctx.save()
  ctx.translate(x, y)
  // lying over, it rests on its side: half its foot up
  if (tip) { ctx.translate(0, -5 * size * Math.abs(Math.sin(tip))); ctx.rotate(tip) }
  ctx.scale(size, size)
  x = 0; y = 0
  ctx.fillStyle = white ? "#f4efe2" : "#1d1a18"
  ctx.strokeStyle = white ? "#7d7261" : "#d6cbb8"; ctx.lineWidth = 0.8
  const h = PIECE_H[kind]
  ctx.beginPath()
  ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x + 4, y - 3); ctx.lineTo(x + 2.4, y - h + 6); ctx.lineTo(x - 2.4, y - h + 6); ctx.lineTo(x - 4, y - 3); ctx.closePath()
  ctx.fill(); ctx.stroke()
  ctx.beginPath()
  if (kind === "p") ctx.arc(x, y - h + 4, 3.4, 0, Math.PI * 2)
  else if (kind === "r") ctx.rect(x - 4, y - h, 8, 6)
  else if (kind === "n") { ctx.moveTo(x - 3, y - h + 7); ctx.lineTo(x - 2, y - h); ctx.lineTo(x + 5, y - h + 3); ctx.lineTo(x + 3, y - h + 7); ctx.closePath() }
  else if (kind === "q") { ctx.arc(x, y - h + 4, 4, 0, Math.PI * 2); ctx.moveTo(x + 1.6, y - h - 1); ctx.arc(x, y - h - 1, 1.6, 0, Math.PI * 2) }
  else if (kind === "b") { ctx.ellipse(x, y - h + 4, 3.2, 4.6, 0, 0, Math.PI * 2); ctx.moveTo(x + 1.2, y - h - 1.4); ctx.arc(x, y - h - 1.4, 1.2, 0, Math.PI * 2) }
  else { ctx.arc(x, y - h + 5, 4, 0, Math.PI * 2); ctx.rect(x - 0.8, y - h - 4, 1.6, 6); ctx.rect(x - 2.6, y - h - 2.2, 5.2, 1.6) }
  ctx.fill(); ctx.stroke()
  ctx.restore()
}

// the options as tags hanging under the top, each on its half; a new value comes in from above as the old one leaves
// down (like an airport board)
function drawTags(ctx: Ctx, b: ChessTableBox, camX: number, now: number) {
  const t = chessTop(b), p = chessTableStore.params(b.id), mid = (t.l + t.r) / 2
  const open = chessTableStore.isOpen(b.id), half = open ? CHESS_MODE_W / 2 : LOCK_W / 2
  const tags: [ChessOption, string, number, number][] = p.tags ? [["city", chessCityLabel(p.city), t.l + 8, mid - half - 3], ["radius", chessRadiusLabel(p.radius), mid + half + 3, t.r - 8]] : []
  if (open) tags.push(["mode", chessTableStore.game(b.id) === "chicken" ? "ChickenChess" : tr("xadrez"), mid - half, mid + half])
  else drawLock(ctx, mid - camX, t.bottom + 4 + CHESS_TAG_H / 2)
  ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"
  for (const [option, text, l, r] of tags) {
    ctx.font = `bold ${option === "mode" ? 9 : 11}px ui-monospace, monospace`
    const x = l - camX, y = t.bottom + 4, w = r - l
    ctx.fillStyle = "rgba(10,12,16,0.78)"; ctx.beginPath(); ctx.roundRect(x, y, w, CHESS_TAG_H, 4); ctx.fill()
    ctx.strokeStyle = "rgba(255,211,74,0.5)"; ctx.lineWidth = 1; ctx.stroke()
    const k = Math.min(1, (now - chessTableStore.changedAt(b.id, option)) / FLIP_MS)
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, CHESS_TAG_H); ctx.clip()
    const fit = fitText(ctx, text, w - 8)
    ctx.fillStyle = option === "radius" && p.radius === 0 ? "#ff8a80" : "#f3ead2"
    ctx.fillText(fit, x + w / 2, y + CHESS_TAG_H / 2 + 1 - (1 - easeOut(k)) * CHESS_TAG_H)
    ctx.restore()
  }
  ctx.font = "bold 11px ui-monospace, monospace"
  // a table whose Chave de ouro goes to whoever loses says so, on a golden tag under the others
  if (p.prize === "loser") {
    const text = tr("a chave é de quem perde"), w = Math.min(t.r - t.l - 60, ctx.measureText(text).width + 16), x = mid - camX - w / 2, y = t.bottom + (p.tags ? CHESS_TAG_H + 12 : 4)
    ctx.fillStyle = "rgba(10,12,16,0.78)"; ctx.beginPath(); ctx.roundRect(x, y, w, CHESS_TAG_H, 4); ctx.fill()
    ctx.strokeStyle = "#ffd34a"; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = "#ffd34a"; ctx.fillText(fitText(ctx, text, w - 8), x + w / 2, y + CHESS_TAG_H / 2 + 1)
  }
  ctx.textBaseline = "alphabetic"
}
const easeOut = (k: number) => 1 - (1 - k) * (1 - k)
function fitText(ctx: Ctx, text: string, w: number) {
  if (ctx.measureText(text).width <= w) return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > w) s = s.slice(0, -1)
  return `${s}…`
}

// the table's ChickenChess is still locked: a little golden padlock between its tags
const LOCK_W = 16
function drawLock(ctx: Ctx, x: number, y: number) {
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(x, y - 2, 3.4, Math.PI, 0); ctx.lineTo(x + 3.4, y + 1); ctx.moveTo(x - 3.4, y - 2); ctx.lineTo(x - 3.4, y + 1); ctx.stroke()
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.roundRect(x - 6, y, 12, 8, 2); ctx.fill()
  ctx.fillStyle = WOOD_DARK; ctx.beginPath(); ctx.arc(x, y + 3.4, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 0.7, y + 3.4, 1.4, 3)
}

// ---------- the match on, over the table ----------

// the board as the players see it, big enough to follow, painted once for each position; hidden on the screen that
// has the match open. Its last move is marked
const MATCH_W = 176, MATCH_PX = 512, MATCH_EDGE = 5
const matchBoards = new Map<string, { canvas: HTMLCanvasElement; key: string }>()
function drawMatchBoard(ctx: Ctx, b: ChessTableBox, camX: number) {
  const m = chessTableStore.state(b.id).match, v = chessTableStore.view
  if (!m || (v?.tableId === b.id && !v.minimized)) return
  const t = chessTop(b), x = (t.l + t.r) / 2 - camX - MATCH_W / 2, y = t.top - 48 - MATCH_W
  ctx.fillStyle = WOOD_DARK; ctx.beginPath(); ctx.roundRect(x - MATCH_EDGE, y - MATCH_EDGE, MATCH_W + MATCH_EDGE * 2, MATCH_W + MATCH_EDGE * 2, 5); ctx.fill()
  ctx.strokeStyle = WOOD_LIGHT; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.drawImage(matchBoard(b.id, m), x, y, MATCH_W, MATCH_W)
}
function matchBoard(id: string, m: NonNullable<ChessTableState["match"]>) {
  let board = matchBoards.get(id)
  if (!board) { const canvas = document.createElement("canvas"); canvas.width = canvas.height = MATCH_PX; matchBoards.set(id, board = { canvas, key: "" }) }
  const moves = m.acts.filter(a => /^[a-h][1-8][a-h]/.test(a)), last = m.acts.some(a => a.startsWith("U:")) ? undefined : moves.at(-1), key = `${m.fen}|${last}`
  if (board.key === key) return board.canvas
  const g = board.canvas.getContext("2d")!, sq = MATCH_PX / 8
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? "#7c5a43" : "#e9dcc4"; g.fillRect(c * sq, r * sq, sq, sq) }
  if (last) {
    g.fillStyle = "rgba(255,211,74,0.5)"
    for (const at of [last.slice(0, 2), last.slice(2, 4)]) g.fillRect((at.charCodeAt(0) - 97) * sq, (8 - Number(at[1])) * sq, sq, sq)
  }
  let ready = true
  for (const [kind, white, rank, file] of squaresOf(m.fen)) {
    const image = pieceImage(`${white ? "w" : "b"}${kind.toUpperCase()}` as PieceId)
    if (image) g.drawImage(image, 0, 0, PIECE_IMAGE_PX, PIECE_IMAGE_PX, file * sq + sq * 0.06, (7 - rank) * sq + sq * 0.06, sq * 0.88, sq * 0.88)
    else ready = false
  }
  // (painted again once its pieces are loaded)
  board.key = ready ? key : ""
  return board.canvas
}

// the city picked: its photo in a frame over the table (Random: none)
function drawPhoto(ctx: Ctx, b: ChessTableBox, camX: number, now: number) {
  const p = chessTableStore.params(b.id)
  if (!p.photo || p.city === CHESS_RANDOM) return
  const city = getCityById(p.city), im = city ? photoOf(city.image) : null
  const t = chessTop(b), cx = (t.l + t.r) / 2 - camX
  const k = Math.min(1, (now - chessTableStore.changedAt(b.id, "city")) / PHOTO_MS)
  const w = 168, h = 104, x = cx - w / 2, y = t.top - 54 - h - (1 - easeOut(k)) * 14
  ctx.save()
  ctx.globalAlpha = easeOut(k)
  ctx.fillStyle = "#f6f1e4"; ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 10
  ctx.fillRect(x - 6, y - 6, w + 12, h + 24); ctx.shadowBlur = 0
  if (im) {
    // cover the frame
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
  } else { ctx.fillStyle = city?.color ?? "#555"; ctx.fillRect(x, y, w, h) }
  if (city) {
    ctx.font = "bold 10px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#2a2118"
    ctx.fillText(fitText(ctx, `${city.year} ${city.name}`, w), cx, y + h + 13)
  }
  ctx.restore()
}

// a table whose options cannot be changed (no tags): while a player of this screen is at it, the year, city and style
// it plays, where the photo is, not with its match open on the screen (with the photo,
// whose foot says the year and city, only the style, over it)
const FIXED_MS = 180
const fixedShown = new Map<string, { k: number; at: number }>()
function drawFixed(ctx: Ctx, b: ChessTableBox, camX: number, now: number) {
  const p = chessTableStore.params(b.id), v = chessTableStore.view, was = fixedShown.get(b.id) ?? { k: 0, at: now }
  const step = Math.min(100, now - was.at) / FIXED_MS, k = Math.max(0, Math.min(1, was.k + (!p.tags && chessNear.has(b.id) && !(v?.tableId === b.id && !v.minimized) ? step : -step)))
  fixedShown.set(b.id, { k, at: now })
  if (k <= 0) return
  const t = chessTop(b), cx = (t.l + t.r) / 2 - camX, city = getCityById(p.city), photo = p.photo && !!city, y = t.top - (photo ? 192 : 138)
  ctx.save()
  ctx.globalAlpha *= easeOut(k); ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(0,0,0,0.75)"
  const line = (text: string, at: number, size: number, color: string) => {
    ctx.font = `bold ${size}px ui-monospace, monospace`; ctx.lineWidth = size / 4
    ctx.strokeText(text, cx, at); ctx.fillStyle = color; ctx.fillText(text, cx, at)
  }
  if (!photo) line(chessCityLabel(p.city), y, 20, "#f6f1e4")
  if (city) line(city.genre, y + 20, 13, GOLD)
  ctx.restore()
}

// the name over a stool: a player of this screen by her name here, one of another browser by that browser's name (with
// her number when it has more than one), the bot (or the NPC that plays as it)
function seatName(who: string | null, bot: boolean, npc: string | null, people: { names?: Record<string, string>; colors?: Record<string, string> }) {
  if (bot || who === null) return { name: (npc && npcNames.get(npc)) || "Bot", color: "#9fd3ff" }
  const local = chessTableStore.local(who)
  if (local !== null) return { name: people.names?.[local] ?? local, color: people.colors?.[local] ?? "#ffffff" }
  const { pid, local: id } = chessWhoParts(who), p = getNetState().info?.players.find(o => o.pid === pid)
  if (!p) return { name: "…", color: "#ffffff" }
  const n = /^p(\d+)$/.exec(id)?.[1]
  return { name: p.chickens > 1 && n ? `${p.name} ${n}` : p.name, color: PLAYER_COLORS[p.color % PLAYER_COLORS.length] }
}

// over each stool, who is in its queue (or the bot); under the stool a player of this screen stands on, what Usar does
function drawSeats(ctx: Ctx, b: ChessTableBox, camX: number, people: { names?: Record<string, string>; colors?: Record<string, string> }) {
  const st = chessTableStore.state(b.id), v = chessTableStore.view
  // (the match open on this screen covers them, with the players' faces of its own)
  const covered = v?.tableId === b.id && v.phase === "playing" && !v.minimized
  ctx.textAlign = "center"
  for (const side of [0, 1] as ChessSide[]) {
    const s = chessStool(b, side), x = s.cx - camX, o = st.seats[side]
    if (o && !covered) {
      const { name, color } = seatName(whoOf(o), isBot(o), npcOf(o), people)
      ctx.font = "bold 14px ui-monospace, monospace"
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(0,0,0,0.75)"; ctx.strokeText(name, x, s.top - 150)
      ctx.fillStyle = color; ctx.fillText(name, x, s.top - 150)
    }
    const hint = chessHints.get(`${b.id}:${side}`)
    if (hint) {
      const text = `${hint.key ? `${hint.key} - ` : ""}${tr(CHESS_PROMPT_LABELS[hint.prompt])}`
      ctx.font = "bold 11px ui-monospace, monospace"
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(text, x, s.floor + 16)
      ctx.fillStyle = GOLD; ctx.fillText(text, x, s.floor + 16)
      addTextTag(ctx, hint.by, text, s.cx, s.floor + 16)
    }
  }
}
