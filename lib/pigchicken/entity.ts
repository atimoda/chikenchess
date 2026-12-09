// The Entities (docs/mechanics/patio/entities.md): a big floating face made of loose parts. Out of the Miração it is
// a small pixel body over its Fogueira; struck awake it expands into the face. It is not killed, it is tuned: each
// voice (a part that sings) fires notes that reach the player on the beat, and those notes rebated back into the
// part fill its harmony. Only its own notes count. Pixel echoes of it circle the face and swallow the rebated notes
// they meet. Pure: the Pátio gives it the clock, the players, its notes in flight and what to fire through.

import { DEGREE_COLORS, type Conductor } from './music'
import { aimShot, type NoteShot, type NoteShotEvent } from './note-shots'
import type { VoiceId } from './synth'

export type EntityPartKind = 'face' | 'leaf' | 'orbit'
export type EntityPartDef = {
  key: string; label: string; kind: EntityPartKind
  r: readonly [number, number, number, number] // its box on the sprite sheet
  x: number; y: number // where that box sits in the figure
  cx: number; cy: number // its middle
  px: number; py: number // where a hanging part is held
  area: number
}
// need: the rebated notes that tune it · motif: scale steps its notes walk · last: only opens once the others are tuned
export type EntityVoice = { part: string; need: number; voice: VoiceId; octave: number; motif: readonly number[]; last?: boolean }
export type EntityDef = {
  id: string; name: string; atlas: string; pixel: string; echo: string
  w: number; h: number; base: readonly [number, number, number, number]
  head: { x: number; y: number } // the middle the parts spread away from
  scale: number // world px per figure px
  pixelScale: number; echoScale: number; echoes: number
  voices: readonly EntityVoice[]; parts: readonly EntityPartDef[]
}

export type EntityPhase = 'pixel' | 'expanding' | 'battle' | 'tuned' | 'collapsing'
export type EntityEcho = { angle: number; deadT: number } // deadT: s until it comes back (0: circling)
export type EntityState = {
  phase: EntityPhase; t: number; phaseT: number
  x: number; y: number // its Fogueira: the middle of its foot (world)
  beat: number; spb: number
  knocks: number; knockT: number
  harmony: number[]; flash: number[] // one per voice: 0..1 and the s left of its glow
  fired: number; lastBeat: number
  peia: number // 0..1: the parts spread apart for a moment (a missed note, a part tuned)
  misses: number; awayT: number
  echoes: EntityEcho[]
  done: boolean // tuned at least once since the Pátio opened
}
export type EntitySound =
  | { kind: 'knock' } | { kind: 'wake'; root: number } | { kind: 'fire'; midi: number; voice: VoiceId }
  | { kind: 'hit'; midi: number } | { kind: 'tuned'; midi: number } | { kind: 'shield' } | { kind: 'pop' } | { kind: 'done'; root: number } | { kind: 'sleep' }
export type EntityIO = {
  music: Conductor
  bodies: readonly { x: number; y: number; scale: number }[] // the local players' feet
  knocks: number // strikes on it this frame
  events: readonly NoteShotEvent[]
  shots: readonly NoteShot[]
  fire: (shot: Omit<NoteShot, 'id' | 'state' | 't'>) => void
  take: (id: number) => void // a rebated note it swallowed
  clear: (source: string) => void
  fx: { burst: (x: number, y: number, n: number, color: string, speed?: number, size?: number) => void; text: (x: number, y: number, text: string, color?: string, size?: number) => void }
  sound: (s: EntitySound) => void
}

export const ENTITY_SOURCE = 'entity'
export const entitySource = (id: string) => `${ENTITY_SOURCE}:${id}`
export const isEntityLabel = (label: string | undefined) => !!label?.startsWith(`${ENTITY_SOURCE}:`)
// strikes that wake it, and how long a strike is remembered (s)
export const WAKE_KNOCKS = 3, KNOCK_MEMORY = 4
export const EXPAND_TIME = 1.6, TUNED_TIME = 4, COLLAPSE_TIME = 1.1
// the pixel body hovers this far over the Fogueira's foot, the face's middle this far (world px)
export const PIXEL_HOVER = 150, FACE_HOVER = 380
// beats between a note's shot and its arrival, the ring it arrives at around her and her middle over her feet (px)
export const LEAD_BEATS = 2, ARRIVE_R = 72, BODY_MID = 70
// a player this far from it for this long ends the battle (it folds back into pixel, untuned)
export const LEAVE_DIST = 1100, LEAVE_TIME = 5
// the echoes' orbit (shares of the figure's size), turn (rad/s), hit radius (px) and beats until one comes back
export const ECHO_ORBIT = { rx: 0.7, ry: 0.36 }, ECHO_TURN = 0.9, ECHO_R = 30, ECHO_BACK_BEATS = 8
// a missed note takes this share of a rebated note back from the voice that fired it
export const MISS_COST = 0.5
// when the notes of a bar arrive (beats of the bar), by how many voices are tuned already: it gets busier
export const BAR_PATTERNS: readonly (readonly number[])[] = [[0, 2], [0, 2, 3], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 2.5, 3], [0, 0.5, 1, 2, 3], [0, 1, 1.5, 2, 3, 3.5]]

export const newEntityState = (def: EntityDef, x: number, y: number): EntityState => ({
  phase: 'pixel', t: 0, phaseT: 0, x, y, beat: 0, spb: 0.5, knocks: 0, knockT: 0,
  harmony: def.voices.map(() => 0), flash: def.voices.map(() => 0), fired: 0, lastBeat: -1, peia: 0, misses: 0, awayT: 0,
  echoes: Array.from({ length: def.echoes }, (_, i) => ({ angle: (i / def.echoes) * Math.PI * 2, deadT: 0 })), done: false,
})

const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
const hash = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
export const voiceTuned = (s: EntityState, i: number) => s.harmony[i] >= 1 - 1e-6
// the voices that sing now: the untuned ones, the last one only when it is alone
export function activeVoices(def: EntityDef, s: EntityState): number[] {
  const open = def.voices.map((_, i) => i).filter(i => !voiceTuned(s, i))
  const early = open.filter(i => !def.voices[i].last)
  return early.length ? early : open
}
// how assembled the face is: 0 the parts far away, 1 in place
export function assembled(s: EntityState) {
  if (s.phase === 'expanding') return ease(s.phaseT / EXPAND_TIME)
  if (s.phase === 'collapsing') return 1 - ease(s.phaseT / COLLAPSE_TIME)
  return s.phase === 'pixel' ? 0 : 1
}
// where the face's middle is in the world, and a figure point there
export const faceMiddle = (def: EntityDef, s: EntityState) => ({ x: s.x + 4 * Math.sin(s.t * 0.7), y: s.y - FACE_HOVER + 6 * Math.sin(s.t * 0.5 + 1) })
export function figureToWorld(def: EntityDef, s: EntityState, fx: number, fy: number) {
  const m = faceMiddle(def, s)
  return { x: m.x + (fx - def.w / 2) * def.scale, y: m.y + (fy - def.h / 2) * def.scale }
}

// a part's own motion (figure px, degrees): each floats at its own pace, pulses on the beat, hangs like a pendulum or
// circles the head, and all of them spread from the head in the Peia and fly in from afar while the face assembles
export type PartPose = { dx: number; dy: number; rot: number; sx: number; sy: number; alpha: number; pivot: { x: number; y: number } }
export function partPose(def: EntityDef, i: number, s: EntityState): PartPose {
  const p = def.parts[i], t = s.t, K = def.w / 1000
  const ph = (k: number) => hash(i + 1, k) * Math.PI * 2, fr = (k: number) => 0.35 + 0.45 * hash(i + 1, k + 7)
  const pulse = Math.exp(-(s.beat - Math.floor(s.beat)) * 5)
  let dx = 5 * K * Math.sin(t * fr(0) * 2 + ph(0)), dy = 6 * K * Math.sin(t * fr(1) * 2 + ph(1)), rot = 1.4 * Math.sin(t * fr(2) * 2 + ph(2)), sc = 1 + 0.012 * Math.sin(t * 1.3 + ph(3)), sy = 1
  const vx = p.cx - def.head.x, vy = p.cy - def.head.y, d = Math.hypot(vx, vy) || 1
  let out = s.peia * (50 * K + 0.17 * d)
  let pivot = { x: p.cx, y: p.cy }
  if (p.kind === 'leaf') {
    pivot = { x: p.px, y: p.py }
    rot = 5.5 * Math.sin(Math.PI * s.beat + ph(0)) + s.peia * 14 * Math.sin(ph(1)); dx *= 0.4; dy *= 0.4; out *= 0.6
  } else if (p.kind === 'orbit') {
    const a = 0.09 * Math.sin(t * 0.6 + ph(0)), c = Math.cos(a), si = Math.sin(a)
    dx += vx * c - vy * si - vx; dy += vx * si + vy * c - vy; rot += a * 180 / Math.PI; out = s.peia * 100 * K + 12 * K
  }
  if (p.key === 'coroa') { rot = 7 * Math.sin(t * 1.1); sc = 1 + 0.04 * pulse; dy -= 6 * K }
  else if (p.key === 'terceiro') { sc = 1 + 0.07 * pulse; dx *= 0.4; dy *= 0.4 }
  else if (p.key === 'cobra') rot = 3.5 * Math.sin(Math.PI * s.beat) + s.peia * 10
  else if (p.key === 'totem') dy += 4 * K * Math.sin(Math.PI * 2 * s.beat)
  else if (p.key === 'boca') sy = 1 + 0.1 * pulse
  else if (p.key === 'olhoE' || p.key === 'olhoD') { const m = t % 3.7; sy = 1 - 0.85 * Math.exp(-(((m - 3.2) / 0.07) ** 2)) }
  const asm = assembled(s), fly = 1 - ease(asm), far = 0.9 + 0.6 * hash(i + 1, 21), from = ph(20)
  dx += Math.cos(from) * fly * 620 * K * far; dy += Math.sin(from) * fly * 620 * K * far; rot += fly * 160; sc *= 1 - 0.5 * fly
  return { dx: dx + (vx / d) * out, dy: dy + (vy / d) * out, rot, sx: sc, sy: sc * sy, alpha: Math.min(1, asm * 3), pivot }
}
// where a part's middle is in the world now, and the radius a note meets it at
export function partSpot(def: EntityDef, i: number, s: EntityState) {
  const p = def.parts[i], pose = partPose(def, i, s), w = figureToWorld(def, s, p.cx + pose.dx, p.cy + pose.dy)
  return { x: w.x, y: w.y, r: Math.max(26, Math.sqrt(p.area / Math.PI) * def.scale * 0.85) }
}
export function echoSpot(def: EntityDef, s: EntityState, e: EntityEcho) {
  const m = faceMiddle(def, s), rx = def.w * def.scale * ECHO_ORBIT.rx * (1 + 0.1 * s.peia), ry = def.h * def.scale * ECHO_ORBIT.ry
  return { x: m.x + Math.cos(e.angle) * rx, y: m.y + 20 + Math.sin(e.angle) * ry }
}

export function createEntity(def: EntityDef, id: string, x: number, y: number) {
  const SOURCE = entitySource(id)
  const s = newEntityState(def, x, y)
  const partOf = def.voices.map(v => def.parts.findIndex(p => p.key === v.part))
  const enter = (phase: EntityPhase) => { s.phase = phase; s.phaseT = 0 }
  const nearest = (io: EntityIO) => {
    const m = faceMiddle(def, s)
    return [...io.bodies].sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0] ?? null
  }
  const sleep = (io: EntityIO, tuned: boolean) => {
    io.clear(SOURCE); enter('collapsing')
    if (!tuned) io.sound({ kind: 'sleep' })
    s.done = s.done || tuned
  }

  // a voice fires the note that reaches her ring `beats` from now
  function fire(io: EntityIO, vi: number, beats: number, body: { x: number; y: number; scale: number }) {
    const v = def.voices[vi], from = partSpot(def, partOf[vi], s)
    const pool = io.music.aimPool('scale', v.octave, 2)
    const midi = pool[(Math.floor(pool.length / 3) + v.motif[s.fired % v.motif.length]) % pool.length]
    const cx = body.x, cy = body.y - BODY_MID * body.scale
    const a = Math.atan2(from.y - cy, from.x - cx), tx = cx + Math.cos(a) * ARRIVE_R, ty = cy + Math.sin(a) * ARRIVE_R
    const secs = beats * s.spb
    io.fire({ x: from.x, y: from.y, ...aimShot(from.x, from.y, tx, ty, secs), midi, color: DEGREE_COLORS[io.music.degreeOf(midi) % DEGREE_COLORS.length],
      size: 11, glow: 0.8, arriveAt: io.music.time + secs, source: `${SOURCE}:${vi}`, trail: 0.6, timbre: v.voice })
    io.sound({ kind: 'fire', midi, voice: v.voice })
    s.flash[vi] = Math.max(s.flash[vi], 0.18); s.fired++
  }

  function battle(dt: number, io: EntityIO) {
    const body = nearest(io), m = faceMiddle(def, s)
    // nobody near for a while: it folds back, untuned
    s.awayT = body && Math.hypot(body.x - m.x, body.y - m.y) < LEAVE_DIST ? 0 : s.awayT + dt
    if (s.awayT > LEAVE_TIME) { s.harmony.fill(0); sleep(io, false); return }
    // the notes of this bar that should leave on this sixteenth, so they arrive LEAD_BEATS later
    const step = Math.floor(s.beat * 4 + 1e-6)
    if (step !== s.lastBeat) {
      s.lastBeat = step
      const arrive = step / 4 + LEAD_BEATS, inBar = arrive % 4
      const open = activeVoices(def, s), tunedN = def.voices.length - def.voices.filter((_, i) => !voiceTuned(s, i)).length
      const pattern = BAR_PATTERNS[Math.min(BAR_PATTERNS.length - 1, tunedN)]
      const at = pattern.indexOf(inBar)
      if (body && open.length && at >= 0) {
        // the voices take turns: question and answer
        const bar = Math.floor(arrive / 4)
        fire(io, open[(bar + at) % open.length], arrive - s.beat, body)
      }
    }
    for (const e of s.echoes) {
      e.angle += ECHO_TURN * dt
      if (e.deadT > 0) e.deadT = Math.max(0, e.deadT - dt)
    }
    // its own notes rebated: an echo swallows the one it meets; the others tune the voice they reach
    for (const n of io.shots) {
      if (n.state !== 'rebated' || !n.source.startsWith(SOURCE)) continue
      const echo = s.echoes.find(e => e.deadT <= 0 && (p => Math.hypot(n.x - p.x, n.y - p.y) < ECHO_R + n.size)(echoSpot(def, s, e)))
      if (echo) {
        echo.deadT = ECHO_BACK_BEATS * s.spb
        io.take(n.id); io.fx.burst(n.x, n.y, 14, n.color, 220, 4); io.sound({ kind: 'pop' })
        continue
      }
      const open = activeVoices(def, s)
      const vi = def.voices.findIndex((_, i) => !voiceTuned(s, i) && (p => Math.hypot(n.x - p.x, n.y - p.y) < p.r + n.size)(partSpot(def, partOf[i], s)))
      if (vi < 0) continue
      io.take(n.id)
      if (!open.includes(vi)) { io.fx.burst(n.x, n.y, 6, '#c9c4d6', 160, 2); io.sound({ kind: 'shield' }); continue }
      s.harmony[vi] = Math.min(1, s.harmony[vi] + 1 / def.voices[vi].need); s.flash[vi] = 0.5
      io.fx.burst(n.x, n.y, 12, n.color, 240, 3)
      if (voiceTuned(s, vi)) {
        s.peia = Math.max(s.peia, 0.6)
        io.fx.burst(n.x, n.y, 30, n.color, 340, 4); io.fx.text(n.x, n.y - 30, '♪', n.color, 30); io.sound({ kind: 'tuned', midi: n.midi })
        if (def.voices.every((_, i) => voiceTuned(s, i))) { io.clear(SOURCE); enter('tuned'); io.sound({ kind: 'done', root: io.music.zone.root }) }
      } else io.sound({ kind: 'hit', midi: n.midi })
    }
    // a note she missed: the voice that fired it loses part of what it had, and the face shudders
    for (const e of io.events) {
      if (e.kind !== 'miss' || !e.shot.source.startsWith(SOURCE)) continue
      const vi = Number(e.shot.source.slice(SOURCE.length + 1))
      s.misses++; s.peia = Math.max(s.peia, 0.35)
      if (vi >= 0 && vi < s.harmony.length && !voiceTuned(s, vi)) s.harmony[vi] = Math.max(0, s.harmony[vi] - MISS_COST / def.voices[vi].need)
    }
  }

  return {
    def, id, source: SOURCE, state: s,
    place(x: number, y: number) { s.x = x; s.y = y },
    step(dt: number, io: EntityIO) {
      s.t += dt; s.phaseT += dt; s.beat = io.music.beat; s.spb = 60 / io.music.zone.bpm
      s.peia = Math.max(0, s.peia - dt * 1.3)
      for (let i = 0; i < s.flash.length; i++) s.flash[i] = Math.max(0, s.flash[i] - dt)
      if (s.phase === 'pixel') {
        s.knockT = Math.max(0, s.knockT - dt)
        if (s.knockT <= 0) s.knocks = 0
        if (io.knocks > 0) {
          s.knocks += io.knocks; s.knockT = KNOCK_MEMORY
          const m = { x: s.x, y: s.y - PIXEL_HOVER }
          io.fx.burst(m.x, m.y, 10, '#ffd166', 200, 3)
          if (s.knocks >= WAKE_KNOCKS) {
            s.knocks = 0; s.harmony.fill(0); s.fired = 0; s.misses = 0; s.awayT = 0; s.lastBeat = -1
            s.echoes.forEach(e => { e.deadT = 0 })
            enter('expanding'); io.sound({ kind: 'wake', root: io.music.zone.root })
          } else io.sound({ kind: 'knock' })
        }
      } else if (s.phase === 'expanding') { if (s.phaseT >= EXPAND_TIME) enter('battle') }
      else if (s.phase === 'battle') battle(dt, io)
      else if (s.phase === 'tuned') {
        // every voice sings with her for a while: fireworks, then it folds back into pixel
        if (Math.random() < dt * 7) { const m = faceMiddle(def, s); io.fx.burst(m.x + (Math.random() - 0.5) * def.w * def.scale, m.y + (Math.random() - 0.5) * def.h * def.scale, 26, DEGREE_COLORS[Math.floor(Math.random() * DEGREE_COLORS.length)], 300, 4) }
        if (s.phaseT >= TUNED_TIME) sleep(io, true)
      } else if (s.phase === 'collapsing') { if (s.phaseT >= COLLAPSE_TIME) enter('pixel') }
    },
    // put to sleep from outside (the Pátio closes, its Fogueira is removed)
    stop(io: Pick<EntityIO, 'clear'>) { io.clear(SOURCE); s.harmony.fill(0); enter('pixel') },
  }
}
export type Entity = ReturnType<typeof createEntity>
