// The Bolas de futebol and the Quadras' scoreboards in the Parquinho's frame (lib/pigchicken/football.ts has the rules,
// football-store.ts who decides): where each ball can fly, the bodies that push it, the targets every weapon, peck and
// punch of the game meets (`Target.struck`), and what a goal says and sounds like.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { t } from "@/lib/i18n"
import type { Box, Combat, Target } from "@/lib/pigchicken/combat"
import { BALL_R, courtPlace, defaultCourt, type BallPlace } from "@/lib/pigchicken/football"
import { ballsSeen, courtsSeen, hitScoreboard, kickBall, setFootball, stepFootball, takeFootballNews } from "@/lib/pigchicken/football-store"
import { elementRoom, type HouseRoom } from "@/lib/pigchicken/house-rooms"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import { liveCamera } from "@/lib/pigchicken/live-camera"

// a blow lands a little before it touches the leather
const REACH = 10

const placeOf = (room: HouseRoom): BallPlace => room.court ? courtPlace(room.court)
  : { ...room.room, floors: room.floors, segs: room.outline?.map(([x, y], i, all) => { const [bx, by] = all[(i + 1) % all.length]; return [x, y, bx, by] }) }

export function bindFootballPlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; editing: () => boolean }) {
  const places = new Map<string, BallPlace>()
  const targets = new Map<string, Target>()
  let quiet = 0
  // the target of a ball or a scoreboard: it is there while they are
  const target = (key: string, w: number, h: number, struck: Target["struck"]) => {
    let g = targets.get(key)
    if (!g || !combat.targets.includes(g)) {
      combat.addButton(0, 0, `football:${key}`, w, h)
      g = combat.targets[combat.targets.length - 1]; g.struck = struck
      targets.set(key, g)
    }
    return g
  }
  const put = (g: Target, x: number, y: number, room: string | null) => { g.x = g.home = x; g.y = y; if (room) g.room = room; else delete g.room }
  return {
    /** the layout shown changed */
    set(shown: readonly LayoutElement[], rooms: readonly HouseRoom[]) {
      places.clear()
      for (const r of rooms) places.set(r.id, placeOf(r))
      setFootball(
        shown.filter(el => el.kind === "ball").map(el => ({ id: el.id, x: el.x + el.w / 2, y: el.y + el.h / 2, room: elementRoom(rooms, el) })),
        rooms.flatMap(r => r.court ? [{ id: r.id, shape: r.court, life: (shown.find(el => el.id === r.id)?.params.court ?? defaultCourt()).life }] : []),
      )
      const keep = new Set([...ballsSeen().map(b => b.id), ...courtsSeen().map(c => c.id)])
      for (const [key, g] of targets) if (!keep.has(key)) { const i = combat.targets.indexOf(g); if (i >= 0) combat.targets.splice(i, 1); targets.delete(key) }
    },
    /** once a frame, before the players' blows. outside: the Pátio's own walls, ceiling, ground and boxes */
    step(dt: number, outside: { l: number; r: number; t: number; b: number; boxes: readonly Box[] }) {
      if (!ballsSeen().length && !courtsSeen().length) return
      const bodies = o.engines().flatMap(([id, e]) => {
        const st = e.getMotionState()
        if (st.state.startsWith("portal")) return []
        return [{ x: st.x + liveCamera.x, y: st.y - liveCamera.y, vx: st.vx, vy: st.vy, scale: st.scale, room: houseRoomsStore.roomOf(id) }]
      })
      stepFootball(dt, { place: room => (room ? places.get(room) ?? null : outside), bodies, editing: o.editing() })
      for (const { id, room, ball } of ballsSeen()) put(target(id, (BALL_R + REACH) * 2, (BALL_R + REACH) * 2, hit => kickBall(id, hit.angle, hit.damage, hit.push)), ball.x, ball.y + BALL_R + REACH, room)
      for (const { id, shape: { board: b } } of courtsSeen()) put(target(id, b.r - b.l, b.b - b.t, hit => { hitScoreboard(id, hit.damage) }), (b.l + b.r) / 2, b.b, id)
      quiet = Math.max(0, quiet - dt)
      for (const n of takeFootballNews()) {
        if (n.kind === "goal") { combat.hear("goal"); combat.say(n.x, n.y - 90, t("GOL!"), "#ffe066", 26) }
        else if (n.kind === "reset") combat.say(n.x, n.y + 80, "0 × 0", "#ffe066", 18)
        else if (quiet === 0 && Math.abs(n.x - liveCamera.x - window.innerWidth / 2) < window.innerWidth) { quiet = 0.07; combat.hear("ball") }
      }
    },
  }
}
