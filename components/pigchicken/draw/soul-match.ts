// The match of souls in the world and on the screen (lib/pigchicken/soul-match.ts): the Relógio da partida (a post
// with a round face that shows the time left), the Ninho de almas of each team (a nest on a stand, with the team's
// flag and score), the pennant over each player with a team, and the scoreboard at the top of the screen.
import { t as tr } from "@/lib/i18n"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { CLOCK_PROMPT_LABELS, MATCH_TEAMS, matchClockText, matchTimeLeft, type MatchState, type MatchTeam } from "@/lib/pigchicken/soul-match"
import { soulMatchStore } from "@/lib/pigchicken/soul-match-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { matchHints } from "../soul-match-play"

type Ctx = CanvasRenderingContext2D
const WOOD = "#7a5230", WOOD_DARK = "#4a3320", GOLD = "#ffd34a"
const FONT = "ui-monospace, monospace"

function hintUnder(ctx: Ctx, id: string, x: number, floor: number, text: (prompt: NonNullable<ReturnType<typeof matchHints.get>>["prompt"]) => string) {
  const hint = matchHints.get(id)
  if (!hint) return
  const label = `${hint.key ? `${hint.key} - ` : ""}${text(hint.prompt)}`
  ctx.font = `bold 11px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(label, x, floor + 16)
  ctx.fillStyle = GOLD; ctx.fillText(label, x, floor + 16)
}
// what the face of a clock shows: the time left, the countdown, or how the match stands
function faceText(s: MatchState): string {
  if (s.phase === "countdown") return String(Math.ceil(s.t))
  if (s.phase === "playing") { const left = matchTimeLeft(s); return left === null ? matchClockText(s.t) : matchClockText(left) }
  return ""
}

/** the Relógios and the Ninhos of the layout, behind the players */
export function drawSoulMatch(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  const s = soulMatchStore.state
  for (const c of soulMatchStore.clocks) {
    if (c.x + c.w < view.x - 60 || c.x > view.x + view.w + 60) continue
    const x = c.x + c.w / 2 - camX, floor = c.y + c.h, cy = c.y + 44, R = 40
    ctx.save()
    // the post and its foot
    ctx.fillStyle = WOOD_DARK; ctx.fillRect(x - 5, cy + R - 4, 10, floor - cy - R + 4)
    ctx.fillStyle = WOOD; ctx.fillRect(x - 22, floor - 10, 44, 10)
    // the face
    const on = s.phase === "playing" || s.phase === "countdown"
    ctx.fillStyle = WOOD; ctx.beginPath(); ctx.arc(x, cy, R + 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = on ? "#fff7dc" : "#d9d2bd"; ctx.beginPath(); ctx.arc(x, cy, R, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 2
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); ctx.lineTo(x + Math.cos(a) * (R - 2), cy + Math.sin(a) * (R - 2)); ctx.stroke() }
    // the part of the match already played, as a wedge; its hand
    const left = matchTimeLeft(s), k = s.phase === "playing" ? (left === null ? (s.t % 60) / 60 : 1 - left / s.rules.duration) : s.phase === "over" ? 1 : 0
    if (k > 0) { ctx.fillStyle = "rgba(255,90,90,0.28)"; ctx.beginPath(); ctx.moveTo(x, cy); ctx.arc(x, cy, R - 8, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.closePath(); ctx.fill() }
    const hand = -Math.PI / 2 + k * Math.PI * 2
    ctx.strokeStyle = "#2a1c10"; ctx.lineWidth = 3; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + Math.cos(hand) * (R - 12), cy + Math.sin(hand) * (R - 12)); ctx.stroke()
    ctx.fillStyle = "#2a1c10"; ctx.beginPath(); ctx.arc(x, cy, 3.5, 0, Math.PI * 2); ctx.fill()
    const text = faceText(s)
    if (text) {
      const big = s.phase === "countdown"
      ctx.font = `bold ${big ? 30 : 15}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,247,220,0.9)"; ctx.strokeText(text, x, cy + (big ? 0 : 20))
      ctx.fillStyle = "#2a1c10"; ctx.fillText(text, x, cy + (big ? 0 : 20))
    }
    hintUnder(ctx, c.id, x, floor, p => tr(p === "join" ? "" : CLOCK_PROMPT_LABELS[p]))
    ctx.restore()
  }
  for (const n of soulMatchStore.nests) {
    if (n.x + n.w < view.x - 60 || n.x > view.x + view.w + 60) continue
    const team = n.params.team, color = MATCH_TEAMS[team].color
    const x = n.x + n.w / 2 - camX, floor = n.y + n.h, by = n.y + 66
    ctx.save()
    // the stand
    ctx.fillStyle = WOOD_DARK; ctx.fillRect(x - 6, by + 16, 12, floor - by - 16)
    ctx.fillStyle = WOOD; ctx.fillRect(x - 26, floor - 8, 52, 8)
    // the nest: a bowl of twigs
    ctx.fillStyle = "#8a6238"; ctx.beginPath(); ctx.ellipse(x, by, 62, 26, 0, 0, Math.PI); ctx.fill()
    ctx.fillStyle = "#5c3f22"; ctx.beginPath(); ctx.ellipse(x, by, 62, 9, 0, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = "#b08a55"; ctx.lineWidth = 2
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16 - 8, by + 4); ctx.quadraticCurveTo(x + i * 16, by + 18, x + i * 16 + 10, by + 8); ctx.stroke() }
    // the flag of its team, and what the team banked while a match is on or just ended
    const wave = Math.sin(time * 3 + n.x * 0.01) * 3
    ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 50, by); ctx.lineTo(x + 50, n.y); ctx.stroke()
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + 50, n.y); ctx.lineTo(x + 84, n.y + 9 + wave); ctx.lineTo(x + 50, n.y + 20); ctx.closePath(); ctx.fill()
    if (s.phase === "playing" || s.phase === "over") {
      const score = String(s.scores[team])
      ctx.font = `bold 22px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.75)"; ctx.strokeText(score, x, by - 14)
      ctx.fillStyle = color; ctx.fillText(score, x, by - 14)
    }
    hintUnder(ctx, n.id, x, floor, () => tr("Entrar no time {team}", { team: tr(MATCH_TEAMS[team].name) }))
    ctx.restore()
  }
}

/** the pennant of her team over a player (x: on the canvas; y: world, the top of her head) */
export function drawTeamMark(ctx: Ctx, x: number, y: number, team: MatchTeam | undefined, scale = 1) {
  if (team === undefined) return
  const s = Math.max(0.6, scale)
  ctx.save()
  ctx.fillStyle = MATCH_TEAMS[team].color; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 14 * s); ctx.lineTo(x + 8 * s, y - 14 * s); ctx.lineTo(x, y - 2 * s); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.restore()
}

/** the scoreboard at the top of the screen while a match is on, and its result after it. Returns its height (0:
 * nothing drawn) */
export function drawMatchHud(ctx: Ctx, top: number, names: (who: string) => string): number {
  const s = soulMatchStore.state
  if (s.phase === "idle" || !soulMatchStore.on) return 0
  const W = stageWidth(), teams = soulMatchStore.openTeams()
  ctx.save()
  ctx.textBaseline = "middle"
  // the time (or the countdown, big, in the middle of the screen)
  if (s.phase === "countdown") {
    const n = String(Math.ceil(s.t)), k = 1 - (s.t % 1)
    ctx.globalAlpha = Math.max(0.25, 1 - k * 0.6)
    ctx.font = `bold ${Math.round(110 + k * 30)}px ${FONT}`; ctx.textAlign = "center"
    ctx.lineWidth = 8; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(n, W / 2, stageHeight() * 0.36)
    ctx.fillStyle = GOLD; ctx.fillText(n, W / 2, stageHeight() * 0.36)
    ctx.globalAlpha = 1
  }
  const chipW = 74, timeW = 86, gap = 6, total = timeW + teams.length * (chipW + gap), h = 30
  let x = W / 2 - total / 2
  const left = matchTimeLeft(s)
  const clock = s.phase === "playing" ? (left === null ? matchClockText(s.t) : matchClockText(left)) : s.phase === "over" ? tr("Fim") : ""
  const hurry = left !== null && left <= 10 && Math.floor(left * 2) % 2 === 0
  ctx.fillStyle = "rgba(8,14,11,0.78)"; ctx.beginPath(); ctx.roundRect(x, top, timeW, h, 8); ctx.fill()
  ctx.font = `bold 16px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = hurry ? "#ff5a5a" : "#ffffff"
  ctx.fillText(clock, x + timeW / 2, top + h / 2 + 1)
  x += timeW + gap
  for (const t of teams) {
    const won = s.phase === "over" && s.winner === t
    ctx.fillStyle = "rgba(8,14,11,0.78)"; ctx.beginPath(); ctx.roundRect(x, top, chipW, h, 8); ctx.fill()
    if (won) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke() }
    ctx.fillStyle = MATCH_TEAMS[t].color; ctx.beginPath(); ctx.roundRect(x + 6, top + 7, 6, h - 14, 3); ctx.fill()
    ctx.font = `bold 16px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"
    ctx.fillText(s.rules.goal > 0 ? `${s.scores[t]}/${s.rules.goal}` : String(s.scores[t]), x + chipW / 2 + 5, top + h / 2 + 1)
    x += chipW + gap
  }
  let bottom = top + h
  // the result, with what each player banked (the first eight), until the clock is cleared
  if (s.phase === "over") {
    const w = s.winner, title = typeof w === "number" ? tr("Time {team} venceu!", { team: tr(MATCH_TEAMS[w].name) }) : tr("Empate!")
    const rows = Object.entries(s.banked).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const pw = 260, ph = 40 + rows.length * 20 + (rows.length ? 8 : 0), px = W / 2 - pw / 2, py = bottom + 8
    ctx.fillStyle = "rgba(8,14,11,0.86)"; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.fill()
    ctx.font = `bold 18px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = typeof w === "number" ? MATCH_TEAMS[w].color : "#ffffff"
    ctx.fillText(title, W / 2, py + 21)
    ctx.font = `13px ${FONT}`
    rows.forEach(([who, n], i) => {
      const y = py + 46 + i * 20, team = s.teams[who]
      if (team !== undefined) { ctx.fillStyle = MATCH_TEAMS[team].color; ctx.beginPath(); ctx.arc(px + 18, y, 4, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = "#e7efe9"; ctx.textAlign = "left"; ctx.fillText(names(who).slice(0, 22), px + 30, y + 1)
      ctx.textAlign = "right"; ctx.fillText(String(n), px + pw - 16, y + 1)
    })
    bottom = py + ph
  }
  ctx.restore()
  return bottom - top + 8
}
