// The match of the Pátio in the world and on the screen (lib/pigchicken/soul-match.ts): the Gerenciador de partida (a
// post with a round face that shows the time left), the Botão de partida (a big button on a stand), the Placa de
// time (a board in the team's colour), the Ninho de almas (a nest on a stand, with its team's flag and score), the
// pennant over each player with a team, and the scoreboard at the top of the screen.
import { addTextTag } from "@/lib/pigchicken/use-tags"
import { t as tr } from "@/lib/i18n"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { BUTTON_PROMPT_LABELS, MATCH_TEAMS, matchClockText, matchCount, matchRanking, matchTimeLeft, openTeams, teamOf, type MatchState, type MatchTeam } from "@/lib/pigchicken/soul-match"
import { soulMatchStore } from "@/lib/pigchicken/soul-match-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { matchHints } from "../soul-match-play"

type Ctx = CanvasRenderingContext2D
const WOOD = "#7a5230", WOOD_DARK = "#4a3320", GOLD = "#ffd34a", ANYONE = "#e7efe9"
const FONT = "ui-monospace, monospace"
const off = (box: { x: number; w: number }, view: ViewRect) => box.x + box.w < view.x - 60 || box.x > view.x + view.w + 60

function hintUnder(ctx: Ctx, id: string, camX: number, x: number, floor: number, join: string) {
  const hint = matchHints.get(id)
  if (!hint) return
  const label = `${hint.key ? `${hint.key} - ` : ""}${hint.prompt === "join" ? join : tr(BUTTON_PROMPT_LABELS[hint.prompt])}`
  ctx.font = `bold 11px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(label, x, floor + 16)
  ctx.fillStyle = GOLD; ctx.fillText(label, x, floor + 16)
  addTextTag(ctx, hint.by, label, x + camX, floor + 16)
}
// the players it has and the ones it takes, while a match waits for them ("1/2"; "": it waits for nobody)
function waitText(s: MatchState): string {
  const rules = soulMatchStore.live
  return s.phase === "idle" && matchCount(s) < rules.need ? `${matchCount(s)}/${rules.need}` : ""
}
// what the face of the totem shows: the time left, the countdown, or who it waits for
function faceText(s: MatchState): string {
  if (s.phase === "countdown") return String(Math.ceil(s.t))
  if (s.phase === "playing") { const left = matchTimeLeft(s); return left === null ? matchClockText(s.t) : matchClockText(left) }
  return waitText(s)
}

/** the match's elements of the layout, behind the players. `editing`: the Modo editor is on (a hidden totem shows) */
export function drawSoulMatch(ctx: Ctx, camX: number, view: ViewRect, editing = false, time = performance.now() / 1000) {
  const s = soulMatchStore.state, { manager, buttons, signs, nests } = soulMatchStore.boxes
  const rules = soulMatchStore.rules, teams = rules.format === "teams"
  if (manager && (manager.rules.show || editing) && !off(manager, view)) {
    const c = manager, x = c.x + c.w / 2 - camX, floor = c.y + c.h, cy = c.y + 44, R = 40
    ctx.save()
    if (!manager.rules.show) ctx.globalAlpha = 0.45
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
    // the score of each team, down the post
    if (teams && s.phase !== "idle") openTeams(s.rules).forEach((t, i) => {
      const y = cy + R + 22 + i * 20
      ctx.fillStyle = MATCH_TEAMS[t].color; ctx.beginPath(); ctx.roundRect(x - 20, y - 9, 40, 18, 5); ctx.fill()
      ctx.font = `bold 13px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#0b110e"
      ctx.fillText(String(s.scores[t]), x, y + 1)
    })
    ctx.restore()
  }
  // a Gerenciador that does not count (a Pátio has one match: the first one's), for the Modo editor to find it
  if (editing) for (const c of soulMatchStore.boxes.spare ?? []) {
    if (off(c, view)) continue
    const x = c.x + c.w / 2 - camX, floor = c.y + c.h, cy = c.y + 44, R = 40
    ctx.save()
    ctx.globalAlpha = 0.35
    ctx.fillStyle = WOOD_DARK; ctx.fillRect(x - 5, cy + R - 4, 10, floor - cy - R + 4)
    ctx.fillStyle = WOOD; ctx.fillRect(x - 22, floor - 10, 44, 10)
    ctx.beginPath(); ctx.arc(x, cy, R + 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "#d9d2bd"; ctx.beginPath(); ctx.arc(x, cy, R, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
  for (const b of buttons) {
    if (off(b, view)) continue
    const x = b.x + b.w / 2 - camX, floor = b.y + b.h, ready = soulMatchStore.buttonPrompt(b.action) !== null
    const prompt = soulMatchStore.buttonPrompt(b.action), stops = prompt === "end" || prompt === "cancel"
    ctx.save()
    // the stand, and the button on it: lit while Usar does something (green starts, red stops)
    ctx.fillStyle = WOOD_DARK; ctx.fillRect(x - 9, b.y + 34, 18, floor - b.y - 34)
    ctx.fillStyle = WOOD; ctx.fillRect(x - 28, floor - 10, 56, 10)
    ctx.fillStyle = "#2c3530"; ctx.beginPath(); ctx.roundRect(x - 30, b.y + 22, 60, 16, 6); ctx.fill()
    const pulse = ready ? 0.5 + 0.5 * Math.sin(time * 5) : 0
    ctx.fillStyle = !ready ? "#5d6a63" : stops ? "#ff5a5a" : "#5ad66f"
    if (ready) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8 + pulse * 10 }
    ctx.beginPath(); ctx.ellipse(x, b.y + 22, 24, 14, 0, Math.PI, 0); ctx.fill()
    ctx.shadowBlur = 0
    hintUnder(ctx, b.id, camX, x, floor, "")
    ctx.restore()
  }
  for (const n of signs) {
    if (off(n, view)) continue
    const x = n.x + n.w / 2 - camX, floor = n.y + n.h, color = MATCH_TEAMS[n.team].color
    // (a team this match has not, or teams nobody chooses: the board is faded)
    const live = teams && rules.pick === "choose" && n.team < rules.teamCount
    const size = Object.values(s.teams).filter(t => t === n.team).length
    ctx.save()
    if (!live) ctx.globalAlpha = 0.4
    ctx.fillStyle = WOOD_DARK; ctx.fillRect(x - 4, n.y + 50, 8, floor - n.y - 50)
    ctx.fillStyle = WOOD; ctx.fillRect(x - 20, floor - 8, 40, 8)
    ctx.fillStyle = WOOD_DARK; ctx.beginPath(); ctx.roundRect(x - 38, n.y + 2, 76, 56, 8); ctx.fill()
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 33, n.y + 7, 66, 46, 5); ctx.fill()
    // who is of this team already
    ctx.font = `bold 22px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(11,17,14,0.85)"
    ctx.fillText(String(size), x, n.y + 31)
    hintUnder(ctx, n.id, camX, x, floor, tr("Entrar no time {team}", { team: tr(MATCH_TEAMS[n.team].name) }))
    ctx.restore()
  }
  for (const n of nests) {
    if (off(n, view)) continue
    const team = n.team, color = team === -1 || !teams ? ANYONE : MATCH_TEAMS[team].color
    const x = n.x + n.w / 2 - camX, floor = n.y + n.h, by = n.y + 66
    ctx.save()
    if (teams && team !== -1 && team >= rules.teamCount) ctx.globalAlpha = 0.4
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
    if (teams && team !== -1 && (s.phase === "playing" || s.phase === "over")) {
      const score = String(s.scores[team])
      ctx.font = `bold 22px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.75)"; ctx.strokeText(score, x, by - 14)
      ctx.fillStyle = color; ctx.fillText(score, x, by - 14)
    }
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

const chip = (ctx: Ctx, x: number, top: number, w: number, h: number) => { ctx.fillStyle = "rgba(8,14,11,0.78)"; ctx.beginPath(); ctx.roundRect(x, top, w, h, 8); ctx.fill() }
/** the scoreboard at the top of the screen while a match is on, who it waits for before it, and its result after
 * it. Returns its height (0: nothing drawn) */
export function drawMatchHud(ctx: Ctx, top: number, names: (who: string) => string): number {
  const s = soulMatchStore.state
  if (!soulMatchStore.on) return 0
  const W = stageWidth(), h = 30
  ctx.save()
  ctx.textBaseline = "middle"
  if (s.phase === "idle") {
    // waiting for players: how many there are and how many it takes
    const text = waitText(s)
    if (text) { chip(ctx, W / 2 - 34, top, 68, h); ctx.font = `bold 16px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.fillText(text, W / 2, top + h / 2 + 1) }
    ctx.restore()
    return text ? h + 8 : 0
  }
  const teams = s.rules.format === "teams"
  // the countdown, big, in the middle of the screen
  if (s.phase === "countdown") {
    const n = String(Math.ceil(s.t)), k = 1 - (s.t % 1)
    ctx.globalAlpha = Math.max(0.25, 1 - k * 0.6)
    ctx.font = `bold ${Math.round(110 + k * 30)}px ${FONT}`; ctx.textAlign = "center"
    ctx.lineWidth = 8; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(n, W / 2, stageHeight() * 0.36)
    ctx.fillStyle = GOLD; ctx.fillText(n, W / 2, stageHeight() * 0.36)
    ctx.globalAlpha = 1
  }
  // the time, then each team's points (each for herself: the three best players)
  const rank = matchRanking(s)
  const cells: { color: string; text: string; won: boolean }[] = teams
    ? openTeams(s.rules).map(t => ({ color: MATCH_TEAMS[t].color, text: s.rules.goal > 0 ? `${s.scores[t]}/${s.rules.goal}` : String(s.scores[t]), won: s.phase === "over" && s.winner === t }))
    : rank.slice(0, 3).map(([who, n]) => ({ color: soulMatchStore.local(who) !== null ? GOLD : ANYONE, text: `${names(who).slice(0, 8)} ${n}`, won: s.phase === "over" && s.winnerWho === who }))
  const chipW = teams ? 74 : 132, timeW = 86, gap = 6, total = timeW + cells.length * (chipW + gap)
  let x = W / 2 - total / 2
  const left = matchTimeLeft(s)
  const clock = s.phase === "playing" ? (s.sudden ? tr("Morte súbita") : left === null ? matchClockText(s.t) : matchClockText(left)) : s.phase === "over" ? tr("Fim") : matchClockText(s.rules.duration)
  const hurry = s.sudden || (left !== null && left <= 10 && Math.floor(left * 2) % 2 === 0)
  ctx.font = `bold ${s.sudden ? 11 : 16}px ${FONT}`
  chip(ctx, x, top, timeW, h)
  ctx.textAlign = "center"; ctx.fillStyle = hurry ? "#ff5a5a" : "#ffffff"
  ctx.fillText(clock, x + timeW / 2, top + h / 2 + 1)
  x += timeW + gap
  for (const c of cells) {
    chip(ctx, x, top, chipW, h)
    if (c.won) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke() }
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.roundRect(x + 6, top + 7, 6, h - 14, 3); ctx.fill()
    ctx.font = `bold ${teams ? 16 : 13}px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"
    ctx.fillText(c.text, x + chipW / 2 + 5, top + h / 2 + 1)
    x += chipW + gap
  }
  let bottom = top + h
  // the result, with what each player banked (the first eight), while it stays
  if (s.phase === "over") {
    const w = s.winner
    const title = !teams ? (s.winnerWho ? tr("{name} venceu!", { name: names(s.winnerWho).slice(0, 16) }) : tr("Empate!")) : typeof w === "number" ? tr("Time {team} venceu!", { team: tr(MATCH_TEAMS[w].name) }) : tr("Empate!")
    const rows = rank.slice(0, 8)
    const pw = 260, ph = 40 + rows.length * 20 + (rows.length ? 8 : 0), px = W / 2 - pw / 2, py = bottom + 8
    ctx.fillStyle = "rgba(8,14,11,0.86)"; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.fill()
    ctx.font = `bold 18px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = teams && typeof w === "number" ? MATCH_TEAMS[w].color : "#ffffff"
    ctx.fillText(title, W / 2, py + 21)
    ctx.font = `13px ${FONT}`
    rows.forEach(([who, n], i) => {
      const y = py + 46 + i * 20, team = teamOf(s, who)
      if (teams && team !== undefined) { ctx.fillStyle = MATCH_TEAMS[team].color; ctx.beginPath(); ctx.arc(px + 18, y, 4, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = "#e7efe9"; ctx.textAlign = "left"; ctx.fillText(names(who).slice(0, 22), px + 30, y + 1)
      ctx.textAlign = "right"; ctx.fillText(String(n), px + pw - 16, y + 1)
    })
    bottom = py + ph
  }
  ctx.restore()
  return bottom - top + 8
}
