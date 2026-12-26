// The Mesas de chickenchess in the Parquinho (lib/pigchicken/chess-table.ts has the rules, chess-table-store.ts the
// queues and the matches): Usar on a stool, a slam on a table's top, the players of the match dragged onto their
// stools and held there while its board is open, the camera on the table, whoever walked away leaving the queue,
// and the Chaves de ouro the match won.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { t as tr } from "@/lib/i18n"
import type { Combat, FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { CHESS_QUEUE_REACH, chessPrompt, chessSlamOption, chessStool, chessTop, onChessTop, whoOf, type ChessPrompt, type ChessSide } from "@/lib/pigchicken/chess-table"
import { chessNpcSeat, chessTableSlam, chessTableStore, chessTableUse, setChessListener, stepChessTables, takeChessEggs, takeChessRewards, type ChessTableBox } from "@/lib/pigchicken/chess-table-store"
import { emitFireworkEvent, queueFireworkBurst } from "@/lib/pigchicken/firework-bus"

// what Usar would do on each stool a player of this screen stands on now, with that player's key (`${table}:${side}`)
export const chessHints = new Map<string, { prompt: ChessPrompt; key: string }>()

const bodyOf = (e: ChickenEngine) => {
  const st = e.getMotionState()
  return { x: st.x + liveCamera.x, y: st.y - liveCamera.y, grounded: st.grounded }
}
// the stool a body stands on (on its top, or on the floor right at it), if any (standing on its cushion her body's
// point is ~14 units over the top: 24 of room); `table`: by the table too (its nearer
// stool), where a match minimized on this screen opens again
function stoolUnder(body: { x: number; y: number; grounded: boolean }, table = false): { box: ChessTableBox; side: ChessSide; stool: boolean } | null {
  if (!body.grounded) return null
  for (const box of chessTableStore.boxes) {
    for (const side of [0, 1] as const) {
      const s = chessStool(box, side)
      if (body.x >= s.l - 4 && body.x <= s.r + 4 && body.y >= s.top - 24 && body.y <= s.floor + 2) return { box, side, stool: true }
    }
    const t = chessTop(box)
    if (table && body.x >= t.l && body.x <= t.r && body.y >= t.top - 24 && body.y <= t.floorY + 2) return { box, side: body.x < (t.l + t.r) / 2 ? 0 : 1, stool: false }
  }
  return null
}
// how long the players of a match take to be dragged onto their stools (ms), and how high the drag lifts them
const DRAG_MS = 520, DRAG_LIFT = 70

export function bindChessTablePlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; present?: (pid: number) => boolean }) {
  // the players being held on a stool: where each one stood when the drag began (world units) and when
  const drags = new Map<string, { x: number; y: number; at: number }>()
  // on the way to a stool from where the drag began, or on it
  const along = (d: { x: number; y: number; at: number }, s: ReturnType<typeof chessStool>, now: number) => {
    const k = Math.min(1, (now - d.at) / DRAG_MS), u = k * k * (3 - 2 * k)
    return { x: d.x + (s.cx - d.x) * u, y: d.y + (s.floor - d.y) * u - Math.sin(Math.PI * k) * DRAG_LIFT, face: s.face, keepJump: true }
  }
  return {
    // once a frame, before the players: the count, the queues and the keys won
    step(now: number) {
      chessHints.clear()
      const engines = new Map(o.engines())
      const near = (who: string, box: ChessTableBox) => {
        const e = engines.get(who)
        if (!e) return false
        const b = bodyOf(e)
        return Math.hypot(b.x - (box.x + box.w / 2), b.y - (box.y + box.h)) <= CHESS_QUEUE_REACH
      }
      const p1 = engines.get("p1")
      if (p1) { const b = bodyOf(p1); setChessListener(b.x, b.y) }
      stepChessTables(now, near, o.present)
      for (const { who, piks, tableId } of takeChessRewards()) {
        if (!engines.has(who)) continue
        combat.use(who)
        combat.grant("chesskey")
        combat.grantPiks(piks)
        const e = engines.get(who)!, b = bodyOf(e)
        combat.addText(b.x, b.y - 180, tr("Chave de ouro!"), "#ffd34a", 22)
        combat.burst(b.x, b.y - 120, 28, "#ffd34a", 260, 3)
        const tbl = chessTableStore.boxes.find(o => o.id === tableId)
        const fx = tbl ? tbl.x + tbl.w / 2 : b.x
        const fy = tbl ? tbl.y : b.y - 120
        const fw = chessTableStore.params(tableId).fireworks
        if (fw.style !== "off") queueFireworkBurst({ x: fx, y: fy, config: fw, accent: "#ffd34a" })
        emitFireworkEvent("chessWin", "#ffd34a")
      }
      // the golden eggs of a match that ended here go to the cesto of whoever took them
      for (const { who, eggs } of takeChessEggs()) {
        if (!engines.has(who)) continue
        combat.use(who)
        combat.grantEggs(eggs)
      }
      combat.use("p1")
    },
    // a player of this screen: her hint on the stool she stands on, and Usar there (it is the stool's, not Pegar's)
    player(who: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      const on = stoolUnder(bodyOf(eng), true)
      if (!on) return
      const st = chessTableStore.state(on.box.id), v = chessTableStore.view
      const prompt: ChessPrompt | null = v?.tableId === on.box.id && v.minimized ? "open" : on.stool ? chessPrompt(st, on.side, chessTableStore.who(who)) : null
      if (!prompt) return
      const at = `${on.box.id}:${on.side}`
      if (!chessHints.has(at)) chessHints.set(at, { prompt, key })
      if (input.grab) chessTableUse(on.box.id, on.side, who, performance.now())
      input.grab = false; input.grabReleased = false
      if (input.grabHeld !== undefined) input.grabHeld = false
    },
    // where a player of the match sits (world units), held there while its board is open on this screen (dragged
    // there from where she stood first); null: not in it, or its board minimized here
    seat(who: string, now = performance.now()): { x: number; y: number; face: number; keepJump: boolean } | null {
      const v = chessTableStore.view
      const box = v && !v.minimized ? chessTableStore.boxes.find(b => b.id === v.tableId) : null
      const st = box ? chessTableStore.state(box.id) : null
      const side = st ? st.seats.findIndex(o => whoOf(o) === chessTableStore.who(who)) : -1
      if (!box || side < 0) { drags.delete(who); return null }
      const s = chessStool(box, side as ChessSide)
      let d = drags.get(who)
      if (!d) {
        const e = new Map(o.engines()).get(who), b = e ? bodyOf(e) : { x: s.cx, y: s.floor }
        d = { x: b.x, y: b.y, at: now }
        drags.set(who, d)
      }
      return along(d, s, now)
    },
    // where an NPC playing as the bot sits (world units), from the count until the table is free; from: its feet now
    npcSeat(npc: string, from: { x: number; y: number }, now = performance.now()) {
      const key = `npc:${npc}`, at = chessNpcSeat(npc), box = at && chessTableStore.boxes.find(b => b.id === at.id)
      if (!box) { drags.delete(key); return null }
      const d = drags.get(key) ?? { x: from.x, y: from.y, at: now }
      drags.set(key, d)
      return along(d, chessStool(box, at.side), now)
    },
    // the table the camera centers (world x of its middle): the one whose match the first player sits at
    focus(): number | null {
      const v = chessTableStore.view
      if (!v || v.minimized || !drags.has("p1")) return null
      const box = chessTableStore.boxes.find(b => b.id === v.tableId)
      return box ? box.x + box.w / 2 : null
    },
    // a player landed holding Chocar at (x, y) (world): on a table's top, its option there steps to its next value
    slam(x: number, y: number) {
      for (const box of chessTableStore.boxes) {
        if (!onChessTop(box, x, y)) continue
        const option = chessSlamOption(box, x)
        if (option) chessTableSlam(box.id, option, performance.now())
        return
      }
    },
  }
}
