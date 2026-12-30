// The Mesas de chickenchess in the Parquinho (lib/pigchicken/chess-table.ts has the rules, chess-table-store.ts the
// queues and the matches): Usar on a stool or on
// the table, a slam on a table's top, the players of the match dragged onto their
// stools and held there while its board is open, the camera on the table, whoever walked away leaving the queue,
// and what the match gave: Piks, the Chave de ouro, its clothes (lib/chess-prizes.ts) and the ranking's points.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { getNetState } from "@/lib/chicken/online-room"
import { winChessPrize } from "@/lib/chess-prizes"
import { t as tr } from "@/lib/i18n"
import { reportChessDuel } from "@/lib/online/chess-ranking"
import { isRememberedOpen, rememberOpen } from "@/lib/pigchicken/chess-open"
import { lobbyFromUrl } from "@/lib/pigchicken/patio-store"
import type { Combat, FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { CHESS_QUEUE_REACH, atChessTable, chessPrompt, chessSlamOption, chessStool, chessTop, chessTopPrompt, onChessTop, whoOf, type ChessPrompt, type ChessSide } from "@/lib/pigchicken/chess-table"
import { chessNpcSeat, chessTableSlam, chessTableStore, chessTableUnlock, chessTableUse, chessWatchPrompt, setChessListener, stepChessTables, takeChessDuels, takeChessEggs, takeChessRewards, type ChessTableBox } from "@/lib/pigchicken/chess-table-store"
import { emitFireworkEvent, queueFireworkBurst } from "@/lib/pigchicken/firework-bus"

// the tables a player of this screen is at now (the ones with fixed options show them: draw/chess-table.ts)
export const chessNear = new Set<string>()
// what Usar would do on each stool a player of this screen stands on now (on the table: at its nearer stool), with that player's key (`${table}:${side}`)
export const chessHints = new Map<string, { prompt: ChessPrompt; key: string; by: string }>()

const bodyOf = (e: ChickenEngine) => {
  const st = e.getMotionState()
  return { x: st.x + liveCamera.x, y: st.y - liveCamera.y, grounded: st.grounded }
}
// the stool a body stands on (on its top, or on the floor right at it), if any (standing on its cushion her body's
// point is ~14 units over the top: 24 of room), or the table's top (its nearer stool)
function stoolUnder(body: { x: number; y: number; grounded: boolean }): { box: ChessTableBox; side: ChessSide; stool: boolean } | null {
  if (!body.grounded) return null
  for (const box of chessTableStore.boxes) {
    for (const side of [0, 1] as const) {
      const s = chessStool(box, side)
      if (body.x >= s.l - 4 && body.x <= s.r + 4 && body.y >= s.top - 24 && body.y <= s.floor + 2) return { box, side, stool: true }
    }
    const t = chessTop(box)
    if (body.x >= t.l && body.x <= t.r && body.y >= t.top - 24 && body.y <= t.floorY + 2) return { box, side: body.x < (t.l + t.r) / 2 ? 0 : 1, stool: false }
  }
  return null
}
// how long the players of a match take to be dragged onto their stools (ms), and how high the drag lifts them
const DRAG_MS = 520, DRAG_LIFT = 70
// how often a table opened before by this browser's player is asked to open again (ms; the lobby's owner answers)
const REOPEN_MS = 4000

export function bindChessTablePlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; present?: (pid: number) => boolean }) {
  // the players being held on a stool: where each one stood when the drag began (world units) and when
  const drags = new Map<string, { x: number; y: number; at: number }>()
  // on the way to a stool from where the drag began, or on it
  const along = (d: { x: number; y: number; at: number }, s: ReturnType<typeof chessStool>, now: number) => {
    const k = Math.min(1, (now - d.at) / DRAG_MS), u = k * k * (3 - 2 * k)
    return { x: d.x + (s.cx - d.x) * u, y: d.y + (s.floor - d.y) * u - Math.sin(Math.PI * k) * DRAG_LIFT, face: s.face, keepJump: true }
  }
  const reopened = new Map<string, number>()
  // the current player's Chave opens a table's ChickenChess (false: she has none)
  const unlock = (box: ChessTableBox) => {
    if (!combat.spend("key")) return false
    rememberOpen(lobbyFromUrl(), box.id)
    chessTableUnlock(box.id, performance.now())
    const t = chessTop(box), x = (t.l + t.r) / 2
    combat.addText(x, t.top - 70, tr("ChickenChess liberado!"), "#ffd34a", 22)
    combat.burst(x, t.top - 20, 28, "#ffd34a", 260, 3)
    return true
  }
  return {
    // a local player's Chaves, for the NPC that asks for one (patio-npcs.ts); it leaves her as the current player
    keys: {
      has(who: string) { combat.use(who); return combat.count("key") > 0 },
      hand(who: string, table: string) { combat.use(who); const box = chessTableStore.boxes.find(b => b.id === table); return !!box && unlock(box) },
      clicked() { combat.use("p1") },
    },
    // once a frame, before the players: the count, the queues and the keys won
    step(now: number) {
      chessHints.clear(); chessNear.clear()
      const engines = new Map(o.engines())
      for (const e of engines.values()) { const b = bodyOf(e); for (const box of chessTableStore.boxes) if (atChessTable(box, b.x, b.y)) chessNear.add(box.id) }
      const near = (who: string, box: ChessTableBox) => {
        const e = engines.get(who)
        if (!e) return false
        const b = bodyOf(e)
        return Math.hypot(b.x - (box.x + box.w / 2), b.y - (box.y + box.h)) <= CHESS_QUEUE_REACH
      }
      const p1 = engines.get("p1")
      if (p1) { const b = bodyOf(p1); setChessListener(b.x, b.y) }
      stepChessTables(now, near, o.present)
      // the tables whose ChickenChess was opened here before stay open
      for (const box of chessTableStore.boxes) {
        if (chessTableStore.isOpen(box.id) || now - (reopened.get(box.id) ?? -Infinity) < REOPEN_MS) continue
        reopened.set(box.id, now)
        if (isRememberedOpen(lobbyFromUrl(), box.id)) chessTableUnlock(box.id, now)
      }
      for (const duel of takeChessDuels()) {
        const net = getNetState(), account = (pid: number | null) => { const p = net.info?.players.find(o => o.pid === pid); return p && !p.guest ? p.userId : null }
        const rival = account(duel.rival)
        if (rival && account(net.myPid)) void reportChessDuel({ ...duel, rival })
      }
      for (const { who, piks, tableId, key, mode, won } of takeChessRewards()) {
        if (!engines.has(who)) continue
        combat.use(who)
        combat.grantPiks(piks)
        // (the clothes are the browser's, whichever of its players won them)
        if (won) winChessPrize(mode, won)
        const e = engines.get(who)!, b = bodyOf(e)
        if (piks > 0) combat.addText(b.x, b.y - 150, `+${piks} Piks`, "#9be37a", 18)
        if (!key) continue
        combat.grant("chesskey")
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
    // a player of this screen: her hint on the stool or the table she stands on, and Usar there (it is the stool's, not Pegar's)
    player(who: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      const on = stoolUnder(bodyOf(eng))
      if (!on) return
      const st = chessTableStore.state(on.box.id), v = chessTableStore.view
      const me = chessTableStore.who(who), here = on.stool ? chessPrompt(st, on.side, me) : null
      const watch = v?.tableId === on.box.id ? chessWatchPrompt(st, on.side, me) : null
      const unlocks = st.phase === "idle" && !chessTableStore.isOpen(on.box.id) && combat.count("key") > 0
      const does: { side: ChessSide; prompt: ChessPrompt } | null = unlocks ? { side: on.side, prompt: "unlock" } : watch ? { side: on.side, prompt: watch }
        : on.stool ? here && { side: on.side, prompt: here } : chessTopPrompt(st, on.side, me)
      if (!does) return
      const { side, prompt } = does, at = `${on.box.id}:${side}`
      if (!chessHints.has(at)) chessHints.set(at, { prompt, key, by: who })
      if (input.grab && prompt === "unlock") unlock(on.box)
      else if (input.grab) chessTableUse(on.box.id, side, who, performance.now())
      input.grab = false; input.grabReleased = false
      if (input.grabHeld !== undefined) input.grabHeld = false
    },
    // where a player of the match sits (world units), held there while its board is open on this screen (dragged
    // there from where she stood first; cards: with the hand of power cards, in a ChickenChess match);
    // null: not in it, or its board minimized here
    seat(who: string, now = performance.now()): { x: number; y: number; face: number; keepJump: boolean; cards: boolean } | null {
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
      return { ...along(d, s, now), cards: st?.match?.mode === "chicken" }
    },
    // where an NPC playing as the bot sits (world units), from the count until the table is free; from: its feet now
    npcSeat(npc: string, from: { x: number; y: number }, now = performance.now()) {
      const key = `npc:${npc}`, at = chessNpcSeat(npc), box = at && chessTableStore.boxes.find(b => b.id === at.id)
      if (!box) { drags.delete(key); return null }
      const d = drags.get(key) ?? { x: from.x, y: from.y, at: now }
      drags.set(key, d)
      return { ...along(d, chessStool(box, at.side), now), cards: chessTableStore.state(box.id).match?.mode === "chicken" }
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
        const option = chessSlamOption(box, x, chessTableStore.isOpen(box.id), chessTableStore.params(box.id).tags)
        if (option) chessTableSlam(box.id, option, performance.now())
        return
      }
    },
  }
}
