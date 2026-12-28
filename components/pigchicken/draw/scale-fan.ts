// The "Escala da mira" layer (debug, the header's layers menu): around each player holding an item whose note
// follows the aim, the aim's fan cut in lanes where the note changes, each one labelled small with its note and its
// degree in the zone's scale (in brackets when the note is outside the scale, a chord note on a pentatonic).
// Instruments: their pitch set, octave and span (music.noteFor). Weapons: only when their rebate chain has
// "Pelo ângulo do golpe" (the scale, that step's octave). The note only depends on how high the aim points, so the
// lanes are the same on both sides; the labels go on the side she aims at.
import type { Combat } from "@/lib/pigchicken/combat"
import { dynamicsVary } from "@/lib/pigchicken/stance-dynamics"
import { aimUp, DEGREE_COLORS, NOTE_NAMES, SCALES, type Conductor, type PitchSet } from "@/lib/pigchicken/music"
import { HangScale, HarmonicFieldScale, INSTRUMENT_SCALES, SpiralScale, StringsScale, fieldHouses, fieldTurn, houseAt, sectorEdges, spiralAngle, spiralGap, spiralRadius, type InstrumentScale, type ToneQuery, type HangLayout, type HangShape, type HarpString, type ScaleShape, type StringTouch, type ScaleRegion, type SpiralLayout } from "@/lib/pigchicken/instrument-scales"
import { hangOf, pitchOctave, registersOf } from "@/lib/pigchicken/items"
import { intervalsOf, type Intervals } from "@/lib/pigchicken/chord-intervals"
import { tonicNote } from "@/lib/pigchicken/vuvuzela"
import { GLISS_RUNGS, rungAt, rungEdge } from "@/lib/pigchicken/gliss-float"
import { DrumsScale } from "@/lib/pigchicken/instrument-scales"
import { drumKit } from "@/lib/pigchicken/drum-kit"
import { drumBindName } from "@/lib/pigchicken/drum-input"
import { drawDrumChart, drumFrame, drumHints } from "./drum-chart"
import { StarScale, TRIPLE_HOLES, TripleFluteScale, tripleHarmony, type TripleLayout } from "@/lib/pigchicken/instrument-scales"
import { MarimbulaScale, TINE_BASE, type MarimbulaTine } from "@/lib/pigchicken/instrument-scales"
import { RegistersScale, type RegisterLayout, type RegisterShape } from "@/lib/pigchicken/instrument-scales"
import { HARMONICA_HOLES, HarmonicaScale, type HarmonicaLayout } from "@/lib/pigchicken/instrument-scales"
import { DidgeScale, type DidgeLayout } from "@/lib/pigchicken/instrument-scales"
import { SlideScale } from "@/lib/pigchicken/instrument-scales"
import { SLIDE_SHAPE, alternatePositions, nearestTarget, reachOfSlide, slideBandAt, slideBandEdges, slidePitch, slideTargets, snapPitch, type SlideLayout, type SlideShape } from "@/lib/pigchicken/trombone"
import { HarpejjiScale, LETTERS, type HarpejjiLayout } from "@/lib/pigchicken/instrument-scales"
import { GuitarRingScale, GuitarScale, type GuitarLayout } from "@/lib/pigchicken/instrument-scales"
import { sideAngle, stringSpan, tuningNow } from "@/lib/pigchicken/guitar"
import { RING_FLASH, RING_HOLE, type RingFlash } from "@/lib/pigchicken/guitar-ring"
import { drawStar, starSeatFrame } from "./star-grid"
import { ClaveScale } from "@/lib/pigchicken/instrument-scales"
import { claveSeatFrame, drawClave } from "./clave-ring"
import { t as tr } from "@/lib/i18n"


const noteName = (m: number) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`

// what the held item's aim plays: its pitch set, octave (with its Transposição) and span, and whether it has one note
// only (Nota única) (null: its note does not follow the aim)
function aimSource(combat: Combat): { set: PitchSet; octave: number; span: number; tonic?: boolean } | null {
  if (!combat.held) return null
  const d = combat.def()
  if (d.instrument) return { set: d.pitchSet, octave: pitchOctave(d), span: d.span, tonic: d.tonicOnly }
  const by = d.rebateChain?.find(t => t.kind === "byAngle")
  return by ? { set: "scale", octave: by.n, span: 2 } : null
}

// the fan's radius at size 1x (the layers menu's "Escalas (Tamanho)" goes from 0.1x to 3x; 0.3x by default)
export const SCALE_FAN_R = 390
// the Estrela's notes outside the zone's scale while the instrument's Notas cromáticas are off: this much of their
// own strength (they play the scale's nearest note)
export const STAR_SNAP_FADE = 0.35
// sitting at a fixed instrument (the Harpa), its strings show at least this big (in SCALE_FAN_R), whatever the
// layer's "Escalas (Tamanho)" says: they are what she plays on
export const SEATED_FAN_MIN = 0.9
export const seatedFanSize = (size: number) => Math.max(SEATED_FAN_MIN, size)

// the current player's fan (combat.use(id) first), centred at (cx, cy) in screen units; alpha: the layer's
// strength (with the scale's standby already in it); alphaOn: the same for the cell the aim is on (the standby's
// "Visibilidade da célula mirada"); size: its radius in SCALE_FAN_R; fade: "Escalas (Degradê)" from 0 to 1. Each lane fades out toward the
// circle (0 at its edge) as (1 - t)^(fade * 2) up to 1/2 and then up to (1 - t)^4: 0 is solid, 1/2 linear, 1 a long
// soft tail. lines: "Escalas (Linhas)", how strongly the lanes' dividing lines show (0 to 1). The labels sit
// in the middle of each lane on the side she aims at.
// how much the Estrela's notes outside the zone's scale show: its own Notas fora da escala, fainter without Notas
// cromáticas (they step back), all alike with Notas cromáticas and no Notas da escala ressaltadas
const starOff = (shape: ScaleShape, snap: boolean, marks: boolean) => (snap ? (shape.starOffScale / 100) * STAR_SNAP_FADE : marks ? shape.starOffScale / 100 : 1)

export function drawScaleFan(ctx: CanvasRenderingContext2D, combat: Combat, cx: number, cy: number, aim: number, scale = 1, alpha = 1, size = 0.3, fade = 0.5, lines = 1, alphaOn = alpha) {
  const src = aimSource(combat)
  if (!src) return
  const chart = combat.def().instrument ? combat.scale : null
  if (chart instanceof DrumsScale) {
    // (its size is the kit's own, not the layer's "Escalas (Tamanho)")
    const kit = drumKit(), at = drumFrame(kit, cx, cy, SCALE_FAN_R * scale)
    drawDrumChart(ctx, kit, at.x, at.y, at.r, { alpha, lines, pulse: p => combat.drumPulse(p), sticks: combat.drumSticks, open: combat.hatOpen, knocks: combat.drumKnocks, hint: drumHints(kit, drumBindName) })
    return
  }
  const d = combat.def()
  // her instrument's Notas cromáticas are off now (her stance may open them): the notes outside the zone's scale step back
  const snap = d.instrument && !(d.chromatic > 0)
  // Notas da escala ressaltadas (with them on): the zone's notes stand out among the others
  const marks = d.scaleMarks !== false
  if (chart instanceof StarScale) {
    // (sitting at the Piano de cauda it fits the screen, like the Bateria)
    const r = SCALE_FAN_R * size * scale, at = combat.seated ? starSeatFrame(cx, cy, r) : { x: cx, y: cy, r }
    drawStar(ctx, chart.layout(combat.music, { octave: pitchOctave(d) }), chart.grid, { hands: combat.starHands, age: i => combat.starAge(i), run: combat.starRun, dyn: dynamicsVary(d.stances) ? combat.starDynamic : null, opacity: chart.shape.starOpacity / 100, offScale: starOff(chart.shape, snap, marks) }, at.x, at.y, at.r, alpha, lines, alphaOn)
    return
  }
  // (sitting at the Clavemusicum its keyboard fits the screen too)
  const r = SCALE_FAN_R * size * scale, seat = chart instanceof ClaveScale && combat.seated ? claveSeatFrame(cx, cy, r) : { x: cx, y: cy, r }
  drawScaleShape(ctx, chart, combat.music, {
    ...src, descending: d.spiralDescending, hang: hangOf(d), registers: registersOf(d), tuning: tuningNow(d.id, d.tuning), chordType: d.chordType, flashes: combat.ringFlashes, said: combat.registerSaid, aim, reach: combat.aimReach, free: combat.aimFree, chord: d.pellets, ints: intervalsOf(d), snap, marks, fade, unit: scale, rungs: d.instrument && d.gliss,
    slide: combat.slide ? { ...SLIDE_SHAPE, x: combat.slide.x, valve: combat.slide.valve, snap: d.slideSnap / 100, fixed: d.slideBb } : undefined,
    hands: chart instanceof StringsScale ? combat.stringHands.flatMap(h => h ? [chart.touch(h.angle, h.r)] : []) : undefined,
    stringAge: i => combat.stringAge(i),
  }, seat.x, seat.y, seat.r, alpha, lines, alphaOn)
}

/**
 * What a scale's drawing asks besides the scale itself: the register it covers (its instrument's numbers) and where
 * the aim is. aim null: nobody aiming (the Escalas panel's preview with the pointer away), so no cell is lit.
 * hands / stringAge: the Cordas soltas' hands and how long ago (s) each string was plucked (without them, one hand
 * where the aim is and still strings). fade: "Escalas (Degradê)"; unit: the screen's zoom, for the leque's middle.
 * still: the Campo harmônico's wheel already at its key, without easing round (the preview).
 */
export type ScaleDraw = {
  set: PitchSet; octave: number; span: number; descending?: boolean; hang?: HangShape; registers?: RegisterShape
  aim: number | null; reach: number
  hands?: StringTouch[]; stringAge?: (i: number) => number
  fade?: number; unit?: number; still?: boolean
  rungs?: boolean // Arpejo ao arrastar a mira: the leque's lanes cut in rungs (lib/pigchicken/gliss-float.ts)
  tonic?: boolean // Nota única: the leque is one lane, the zone's tonic (lib/pigchicken/vuvuzela.ts)
  free?: boolean // the aim has no distance (the keys): the Harpejji takes the string's lowest fret in the scale, the Violão the open string
  chord?: number // Notas simultâneas: the Harpejji and the Violão light the cells of the chord's shape
  ints?: Intervals // the interval of each of those notes (lib/pigchicken/chord-intervals.ts)
  tuning?: number // the Violão's Afinação (lib/pigchicken/guitar.ts)
  chordType?: number // the Violão horizontal's or the Clavemusicum's Acorde (lib/pigchicken/guitar-ring.ts)
  flashes?: readonly RingFlash[] // its cells whose note just sounded
  said?: { name: string; left: number } | null // the Clavemusicum's register just chosen
  snap?: boolean // Notas cromáticas off: the cells outside the zone's scale play the nearest note in it (they step back)
  marks?: boolean // Notas da escala ressaltadas (with Notas cromáticas on): false draws the zone's notes like the others
  slide?: SlideShape // the Vara's slide now (where it is, the valves held, the Encaixe, Si♭ fixo: lib/pigchicken/trombone.ts)
}

// the notes of the chord by the instrument's intervals (undefined: the chord's own shape)
const voicedCells = (chart: InstrumentScale, music: Conductor, tq: ToneQuery, q: ScaleDraw) => (q.ints && (q.chord ?? 1) > 1 ? chart.voiced(music, tq, q.chord!, q.ints) ?? undefined : undefined)

/**
 * A scale's drawing centred at (cx, cy) with radius rOut (screen units): the same for the Pátio's layer and for the
 * Escalas panel's preview. chart null (a weapon whose note follows the aim) or the Escala primária: the leque.
 * The Bateria is not here: its chart is the kit's (draw/drum-chart.ts).
 */
export function drawScaleShape(ctx: CanvasRenderingContext2D, chart: InstrumentScale | null, music: Conductor, q: ScaleDraw, cx: number, cy: number, rOut: number, alpha = 1, lines = 1, alphaOn = alpha) {
  const aim = q.aim, fade = q.fade ?? 0.5
  // an instrument on a chart scale (Ciclo de quintas, Tensão e resolução): the round chart instead of the leque;
  // on the Espiral, the spiral of the zone's scale
  if (chart instanceof SpiralScale) {
    const lay = chart.layout(music, { octave: q.octave, span: q.span, descending: q.descending })
    drawSpiral(ctx, lay, aim === null ? -1 : chart.pieceAt(lay, aim, q.reach), cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof HangScale) {
    const lay = chart.layout(music, { octave: q.octave, hang: q.hang })
    drawHang(ctx, lay, aim === null ? { index: -1, slap: false } : chart.touch(lay, aim, q.reach), aim ?? 0, q.reach, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof TripleFluteScale) {
    drawTriple(ctx, chart, chart.layout(music, { octave: q.octave }), music, aim, q.reach, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof RegistersScale) {
    const lay = chart.layout(music, { octave: q.octave, registers: q.registers })
    drawRegisters(ctx, chart, lay, music, aim, q.reach, cx, cy, rOut, alpha, lines, alphaOn, q.unit ?? 1)
    return
  }
  if (chart instanceof SlideScale) {
    const sh = q.slide ?? SLIDE_SHAPE
    drawSlide(ctx, chart.layout(music, { octave: q.octave, slide: sh }), music, sh, aim, !!q.snap, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof HarmonicaScale) {
    drawHarmonica(ctx, chart, chart.layout(music, { octave: q.octave }), music, aim, q.reach, cx, cy, rOut, alpha, lines, alphaOn, q.unit ?? 1)
    return
  }
  if (chart instanceof DidgeScale) {
    drawDidge(ctx, chart, chart.layout(music, { octave: q.octave }), music, aim, q.reach, cx, cy, rOut, alpha, lines, alphaOn, q.unit ?? 1)
    return
  }
  if (chart instanceof HarpejjiScale) {
    const tq = { angle: aim ?? 0, reach: q.reach, set: q.set, octave: q.octave, span: q.span, free: q.free, snap: q.snap }
    drawHarpejji(ctx, chart, chart.layout(music, { octave: q.octave, snap: q.snap }), aim === null ? [] : chart.shapeCells(music, tq, q.chord ?? 1, voicedCells(chart, music, tq, q)), aim, music, !!q.snap, q.marks !== false, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof GuitarRingScale) {
    const tq = { angle: aim ?? 0, reach: q.reach, set: q.set, octave: q.octave, span: q.span, tuning: q.tuning, chordType: q.chordType, free: q.free, snap: q.snap }
    drawGuitarRing(ctx, chart, chart.layout(music, { octave: q.octave, tuning: q.tuning, snap: q.snap }), aim === null ? [] : chart.shapeCells(music, tq), aim === null ? "" : chart.chordName(music, tq), q.flashes ?? [], q.marks !== false, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof ClaveScale) {
    const tq = { angle: aim ?? 0, reach: q.reach, set: q.set, octave: q.octave, span: q.span, chordType: q.chordType, free: q.free, snap: q.snap }
    drawClave(ctx, chart.layout(music, { octave: q.octave }), { lit: aim === null ? [] : chart.shapeCells(music, tq), name: aim === null ? "" : chart.chordName(music, tq), flashes: q.flashes ?? [], said: q.said ? { text: tr(q.said.name), left: q.said.left } : null, marks: q.marks !== false, dim: !!q.snap }, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof GuitarScale) {
    const tq = { angle: aim ?? 0, reach: q.reach, set: q.set, octave: q.octave, span: q.span, tuning: q.tuning, free: q.free, snap: q.snap }
    drawGuitar(ctx, chart, chart.layout(music, { octave: q.octave, tuning: q.tuning, snap: q.snap }), aim === null ? [] : chart.shapeCells(music, tq, q.chord ?? 1, voicedCells(chart, music, tq, q)), aim, q.marks !== false, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof MarimbulaScale) {
    drawMarimbula(ctx, chart.layout(music, { octave: q.octave }), aim === null ? -1 : chart.tineAt(aim), cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof StarScale) {
    drawStar(ctx, chart.layout(music, { octave: q.octave }), chart.grid, { hands: aim === null ? [] : [chart.touch(aim, q.reach)], opacity: chart.shape.starOpacity / 100, offScale: starOff(chart.shape, !!q.snap, q.marks !== false) }, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof StringsScale) {
    drawStrings(ctx, chart.layout(music, { octave: q.octave }), q.hands ?? (aim === null ? [] : [chart.touch(aim, q.reach)]), chart.shape, q.stringAge ?? (() => -1), !q.snap && q.marks !== false, cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  if (chart instanceof HarmonicFieldScale) {
    drawHarmonicWheel(ctx, music, aim, cx, cy, rOut, alpha, lines, alphaOn, q.still)
    return
  }
  if (chart && chart.regions().length) {
    drawScaleChart(ctx, chart, music, aim === null ? null : chart.regionAt(aim, q.reach), cx, cy, rOut, alpha, lines, alphaOn)
    return
  }
  const zone = music.zone
  const pool = q.tonic ? [tonicNote(zone.root, 60 + 12 * q.octave)] : music.aimPool(q.set, q.octave, q.span)
  const n = pool.length
  if (!n) return
  const steps = SCALES[zone.scale].steps
  // lane i covers "up" (-1 lowest … 1 highest) from edge(i) to edge(i + 1)
  const edge = (i: number) => (n === 1 ? (i <= 0 ? -1 : 1) : Math.max(-1, Math.min(1, ((i - 0.5) / (n - 1)) * 2 - 1)))
  const right = aim === null || Math.cos(aim) >= 0
  // the angle on a side for a lane height: right side low-bottom to high-top, left side inverted (low-top to high-bottom)
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI - Math.asin(up))
  const now = aim === null ? -1 : Math.round(((aimUp(aim) + 1) / 2) * (n - 1))
  const rIn = Math.min(rOut * 0.3, 34 * (q.unit ?? 1))
  // fading from the centre to nothing at the circle (solid when fade is 0)
  const power = fade <= 0.5 ? fade * 2 : 1 + (fade - 0.5) * 6
  const fill = (color: string, a: number): string | CanvasGradient => {
    if (power <= 0) return hexA(color, a)
    const g = ctx.createRadialGradient(cx, cy, rIn, cx, cy, rOut)
    const stops = power === 1 ? 1 : 12
    for (let k = 0; k <= stops; k++) { const t = k / stops; g.addColorStop(t, hexA(color, a * (1 - t) ** power)) }
    return g
  }
  const font = Math.max(8, Math.min(14, rOut * 0.07))
  ctx.save()
  ctx.lineWidth = 1
  for (let i = 0; i < n; i++) {
    const m = pool[i], pc = (((m - zone.root) % 12) + 12) % 12
    const deg = music.degreeOf(m), inScale = steps.includes(pc)
    const color = DEGREE_COLORS[deg % DEGREE_COLORS.length]
    const lo = edge(i), hi = edge(i + 1)
    for (const side of [true, false]) {
      const a0 = angle(lo, side), a1 = angle(hi, side)
      ctx.beginPath()
      ctx.arc(cx, cy, rOut, Math.min(a0, a1), Math.max(a0, a1))
      ctx.arc(cx, cy, rIn, Math.max(a0, a1), Math.min(a0, a1), true)
      ctx.closePath()
      ctx.fillStyle = fill(color, i === now ? alphaOn * 0.4 : alpha * 0.14)
      ctx.fill()
      if (q.rungs) {
        // the rungs: thin arcs across the lane; on the lane aimed at, the rung under the aim lights up
        const lo2 = Math.min(a0, a1), hi2 = Math.max(a0, a1)
        if (i === now && side === right) {
          const k = rungAt(q.reach), r0 = Math.max(rIn, k === 0 ? rIn : rungEdge(k) * rOut), r1 = k === GLISS_RUNGS - 1 ? rOut : rungEdge(k + 1) * rOut
          ctx.beginPath(); ctx.arc(cx, cy, r1, lo2, hi2); ctx.arc(cx, cy, r0, hi2, lo2, true); ctx.closePath()
          ctx.fillStyle = hexA(color, alphaOn * 0.35); ctx.fill()
        }
        ctx.strokeStyle = hexA(color, alpha * 0.5 * Math.max(0.4, lines))
        for (let k = 1; k < GLISS_RUNGS; k++) {
          const r = rungEdge(k) * rOut
          if (r <= rIn) continue
          ctx.beginPath(); ctx.arc(cx, cy, r, lo2, hi2); ctx.stroke()
        }
      }
      if (lines > 0) {
        ctx.strokeStyle = fill(color, alpha * 0.6 * lines)
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn)
        ctx.lineTo(cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut)
        ctx.stroke()
      }
    }
    // the label in the middle of the lane, on the side she aims at
    const mid = angle((lo + hi) / 2, right), r = (rIn + rOut) / 2
    ctx.globalAlpha = i === now ? alphaOn : alpha * 0.8
    ctx.font = `${i === now ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = color
    ctx.fillText(`${noteName(m)} ${inScale ? deg + 1 : `(${deg + 1})`}`, cx + Math.cos(mid) * r, cy + Math.sin(mid) * r)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

// "#rrggbb" with an alpha
function hexA(hex: string, a: number) {
  const v = parseInt(hex.slice(1, 7), 16)
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${Math.max(0, Math.min(1, a))})`
}

// The round chart of a chart scale: 12 sectors (the first centred straight up), the inner ring up to the scale's ring split
// (shape.ringSplit) of the radius and the outer one to the edge, each region with its chord. Tensão e resolução draws its outer
// ring as a circle of balls; the region she aims at (direction and reach) is lit. Each region shows its chord in
// letters (cifra) and, small above it, its degree in the zone's key (Roman numerals).
function drawScaleChart(ctx: CanvasRenderingContext2D, chart: InstrumentScale, music: Conductor, now: ScaleRegion | null, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  const regions = chart.regions()
  const rHole = rOut * chart.shape.hole, rMid = rOut * chart.shape.ringSplit
  const font = Math.max(8, Math.min(14, rOut * 0.075))
  ctx.save()
  ctx.lineWidth = 1
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const r of regions) {
    const { a0, a1 } = sectorEdges(r.sector), on = r === now
    const inner = r.ring === 0 ? rHole : rMid, outer = r.ring === 0 ? rMid : rOut
    const mid = (a0 + a1) / 2, rc = (inner + outer) / 2
    if (r.kind === "resolution") {
      // a ball in the middle of the sector's outer band
      const br = Math.min((outer - inner) * 0.42, rc * Math.sin((a1 - a0) / 2) * 0.85)
      ctx.beginPath()
      ctx.arc(cx + Math.cos(mid) * rc, cy + Math.sin(mid) * rc, br, 0, Math.PI * 2)
      ctx.fillStyle = hexA(r.color, on ? alphaOn * 0.85 : alpha * 0.4)
      ctx.fill()
      if (lines > 0) { ctx.strokeStyle = hexA("#f3e6c4", alpha * 0.6 * lines); ctx.stroke() }
    } else {
      ctx.beginPath()
      ctx.arc(cx, cy, outer, a0, a1)
      ctx.arc(cx, cy, inner, a1, a0, true)
      ctx.closePath()
      ctx.fillStyle = hexA(r.color, on ? alphaOn * 0.6 : alpha * 0.2)
      ctx.fill()
      if (lines > 0) { ctx.strokeStyle = hexA("#ffffff", alpha * 0.35 * lines); ctx.stroke() }
    }
    const fs = Math.round(r.ring === 1 ? font : font * 0.85), px = cx + Math.cos(mid) * rc, py = cy + Math.sin(mid) * rc
    ctx.globalAlpha = on ? alphaOn : alpha * 0.75
    ctx.fillStyle = "#ffffff"
    ctx.font = `${on ? "bold " : ""}${fs}px monospace`
    ctx.fillText(r.label, px, py + fs * 0.35)
    ctx.globalAlpha = on ? alphaOn * 0.9 : alpha * 0.55
    ctx.font = `${Math.round(fs * 0.7)}px monospace`
    ctx.fillText(chart.degreeLabel(r, music), px, py - fs * 0.55)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

// The Espiral: a dashed spiral line from the outer edge (straight up) inward, clockwise, cut into one piece per note
// of the zone's scale, each a band coloured by its degree with the note in letters and, small above it, its degree
// number; the piece she aims at is lit.
function drawSpiral(ctx: CanvasRenderingContext2D, lay: SpiralLayout, now: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  const n = lay.pieces.length
  if (!n) return
  const half = spiralGap(lay.turns) * 0.46 * rOut // half a band: the distance between turns, a hair less
  const at = (u: number, off = 0) => { const a = spiralAngle(u, lay.turns), r = spiralRadius(u, lay.turns) * rOut + off; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r } }
  const font = Math.max(8, Math.min(14, Math.min(half * 0.9, rOut * 0.07)))
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  lay.pieces.forEach((p, i) => {
    const on = i === now, color = DEGREE_COLORS[(p.degree - 1) % DEGREE_COLORS.length]
    // the band: out along the piece's outer edge, back along its inner one
    const steps = Math.max(4, Math.ceil((p.u1 - p.u0) * lay.turns * 48))
    ctx.beginPath()
    for (let k = 0; k <= steps; k++) { const q = at(p.u0 + ((p.u1 - p.u0) * k) / steps, half); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y) }
    for (let k = steps; k >= 0; k--) { const q = at(p.u0 + ((p.u1 - p.u0) * k) / steps, -half); ctx.lineTo(q.x, q.y) }
    ctx.closePath()
    ctx.fillStyle = hexA(color, on ? alphaOn * 0.6 : alpha * 0.18)
    ctx.fill()
    if (lines > 0) { ctx.strokeStyle = hexA("#ffffff", alpha * 0.25 * lines); ctx.lineWidth = 1; ctx.stroke() }
  })
  // the spiral's own line, dashed, like the reference drawing
  if (lines > 0) {
    ctx.beginPath()
    const steps = Math.ceil(lay.turns * 96)
    for (let k = 0; k <= steps; k++) { const q = at(k / steps); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y) }
    ctx.setLineDash([4, 4]); ctx.strokeStyle = hexA("#ffffff", alpha * 0.45 * lines); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([])
  }
  lay.pieces.forEach((p, i) => {
    const on = i === now, q = at((p.u0 + p.u1) / 2)
    ctx.globalAlpha = on ? alphaOn : alpha * 0.75
    ctx.fillStyle = "#ffffff"
    ctx.font = `${on ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.fillText(p.letter, q.x, q.y + font * 0.35)
    ctx.globalAlpha = on ? alphaOn * 0.9 : alpha * 0.55
    ctx.font = `${Math.round(font * 0.7)}px monospace`
    ctx.fillText(String(p.degree), q.x, q.y - font * 0.55)
  })
  ctx.globalAlpha = 1
  ctx.restore()
}


// The Campo harmônico: the zone's key as a wheel of 7 houses (I ii iii IV V vi vii°), each with its triad in letters
// and, small above it, its degree. The wheel turns to the key (the I where the tonic is on the circle of fifths),
// easing round when the zone changes. The house she aims at is lit; the bar's chord has a light outline.
const HOUSE_COLORS = { major: "#5e9e3c", minor: "#9cc77f", other: "#b8a77a" }
let wheelTurn: number | null = null
function drawHarmonicWheel(ctx: CanvasRenderingContext2D, music: Conductor, aim: number | null, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha, still = false) {
  const target = fieldTurn(music.zone.root)
  let turnNow = 0
  if (!still) {
    if (wheelTurn === null) wheelTurn = target
    // the shortest way round, a bit each frame
    let diff = target - wheelTurn
    diff = ((diff + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
    wheelTurn = Math.abs(diff) < 0.002 ? target : wheelTurn + diff * 0.12
    turnNow = wheelTurn - target
  }
  const houses = fieldHouses(music.zone), now = aim === null ? -1 : houseAt(aim, target), bar = music.degree % houses.length
  const rIn = rOut * INSTRUMENT_SCALES.harmonic.shape.hole, rc = (rIn + rOut) / 2
  const font = Math.max(8, Math.min(14, rOut * 0.075))
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const h of houses) {
    const on = h.degree === now, a0 = h.a0 + turnNow, a1 = h.a1 + turnNow, mid = (a0 + a1) / 2
    const color = HOUSE_COLORS[h.quality]
    ctx.beginPath()
    ctx.arc(cx, cy, rOut, a0, a1)
    ctx.arc(cx, cy, rIn, a1, a0, true)
    ctx.closePath()
    ctx.fillStyle = hexA(color, on ? alphaOn * 0.6 : alpha * 0.2)
    ctx.fill()
    if (lines > 0) { ctx.lineWidth = 1; ctx.strokeStyle = hexA("#ffffff", alpha * 0.35 * lines); ctx.stroke() }
    if (h.degree === bar) { ctx.lineWidth = 2; ctx.strokeStyle = hexA("#ffffff", alpha * 0.8); ctx.stroke() }
    const px = cx + Math.cos(mid) * rc, py = cy + Math.sin(mid) * rc
    ctx.globalAlpha = on ? alphaOn : alpha * 0.75
    ctx.fillStyle = "#ffffff"
    ctx.font = `${on ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.fillText(h.label, px, py + font * 0.35)
    ctx.globalAlpha = on ? alphaOn * 0.9 : alpha * 0.55
    ctx.font = `${Math.round(font * 0.7)}px monospace`
    ctx.fillText(h.numeral, px, py - font * 0.55)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

// The Hangdrum: the hang seen from above, a steel disc with the big ding in the middle and its rows of round notes,
// each one coloured by its degree with the note in letters and, small above it, its degree number. The note she
// aims at is lit; between the notes (a slap) a small ring marks where the hand lands.
function drawHang(ctx: CanvasRenderingContext2D, lay: HangLayout, now: { index: number; slap: boolean }, aim: number, reach: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.beginPath()
  ctx.arc(cx, cy, rOut * Math.min(1, lay.edge + 0.06), 0, Math.PI * 2)
  ctx.fillStyle = hexA("#6b4a2b", alpha * 0.28)
  ctx.fill()
  if (lines > 0) { ctx.lineWidth = 1; ctx.strokeStyle = hexA("#e8c896", alpha * 0.35 * lines); ctx.stroke() }
  lay.fields.forEach((f, i) => {
    const on = i === now.index && !now.slap, color = DEGREE_COLORS[(f.degree - 1) % DEGREE_COLORS.length]
    const x = cx + f.x * rOut, y = cy + f.y * rOut, r = f.r * rOut
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = hexA(color, on ? alphaOn * 0.65 : alpha * 0.22)
    ctx.fill()
    if (lines > 0) { ctx.lineWidth = 1; ctx.strokeStyle = hexA("#ffffff", (i === now.index && now.slap ? alphaOn * 0.8 : alpha * 0.35) * lines); ctx.stroke() }
    const font = Math.max(8, Math.min(i ? 14 : 18, r * 0.62))
    ctx.globalAlpha = on ? alphaOn : alpha * 0.75
    ctx.fillStyle = "#ffffff"
    ctx.font = `${on ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.fillText(f.letter, x, y + font * 0.35)
    ctx.globalAlpha = on ? alphaOn * 0.9 : alpha * 0.55
    ctx.font = `${Math.round(font * 0.7)}px monospace`
    ctx.fillText(String(f.degree), x, y - font * 0.55)
    ctx.globalAlpha = 1
  })
  if (now.slap) {
    const rr = (reach > lay.edge ? lay.ring : reach) * rOut
    ctx.beginPath()
    ctx.arc(cx + Math.cos(aim) * rr, cy + Math.sin(aim) * rr, Math.max(3, rOut * 0.035), 0, Math.PI * 2)
    ctx.lineWidth = 1.5; ctx.strokeStyle = hexA("#ffffff", alphaOn * 0.9); ctx.stroke()
  }
  ctx.restore()
}

// The Flauta tripla: a leque of the melody pipe's holes (by how high the aim points, the same on both sides) cut by
// two arcs into the three reaches: near her the melody alone, then with the drone, then with the harmony pipe too.
// Each lane shows its melody note (and, small above it, its degree) across the middle and, in the outer band, the
// harmony pipe's note under it (the drone is always the tonic, the lowest lane's note). The cell she aims at is lit.
function drawTriple(ctx: CanvasRenderingContext2D, chart: TripleFluteScale, lay: TripleLayout, music: Conductor, aim: number | null, reach: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  const n = TRIPLE_HOLES, { droneFrom, harmonyFrom } = chart.shape
  const rIn = rOut * 0.12, rDrone = rOut * Math.max(0.15, droneFrom), rHarm = rOut * Math.max(droneFrom, harmonyFrom)
  const bands = [rIn, rDrone, rHarm, rOut]
  const right = aim === null || Math.cos(aim) >= 0
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI + Math.asin(up))
  const edge = (i: number) => Math.max(-1, Math.min(1, ((i - 0.5) / (n - 1)) * 2 - 1))
  const now = aim === null ? -1 : chart.holeAt(aim), pipes = aim === null ? 0 : chart.pipesAt(reach)
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  const letter = (m: number) => NOTE_NAMES[((m % 12) + 12) % 12]
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.lineWidth = 1
  for (let i = 0; i < n; i++) {
    const m = lay.melody[i], deg = music.degreeOf(m), color = DEGREE_COLORS[deg % DEGREE_COLORS.length]
    const lo = edge(i), hi = edge(i + 1)
    for (const side of [true, false]) {
      const a0 = Math.min(angle(lo, side), angle(hi, side)), a1 = Math.max(angle(lo, side), angle(hi, side))
      for (let b = 0; b < 3; b++) {
        if (bands[b + 1] <= bands[b]) continue
        const on = i === now && b + 1 === pipes && side === right
        ctx.beginPath()
        ctx.arc(cx, cy, bands[b + 1], a0, a1)
        ctx.arc(cx, cy, bands[b], a1, a0, true)
        ctx.closePath()
        ctx.fillStyle = hexA(color, on ? alphaOn * 0.5 : alpha * (0.08 + 0.05 * b))
        ctx.fill()
      }
      if (lines > 0) {
        ctx.strokeStyle = hexA(color, alpha * 0.5 * lines)
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn); ctx.lineTo(cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut); ctx.stroke()
      }
    }
    // the melody's note across the middle band, the harmony pipe's in the outer one, on the side she aims at
    const mid = angle((lo + hi) / 2, right), on = i === now
    const rm = (rDrone + rHarm) / 2, rh = (rHarm + rOut) / 2
    ctx.fillStyle = color
    ctx.globalAlpha = on ? alphaOn : alpha * 0.8
    ctx.font = `${on ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.fillText(letter(m), cx + Math.cos(mid) * rm, cy + Math.sin(mid) * rm + font * 0.3)
    ctx.font = `${Math.round(font * 0.7)}px monospace`
    ctx.fillText(String(deg + 1), cx + Math.cos(mid) * rm, cy + Math.sin(mid) * rm - font * 0.55)
    if (rOut > rHarm) {
      const h = tripleHarmony(lay, m)
      ctx.globalAlpha = on && pipes === 3 ? alphaOn : alpha * 0.55
      ctx.fillStyle = "#ffffff"
      ctx.font = `${on && pipes === 3 ? "bold " : ""}${Math.round(font * 0.8)}px monospace`
      ctx.fillText(letter(h), cx + Math.cos(mid) * rh, cy + Math.sin(mid) * rh)
    }
    ctx.globalAlpha = 1
  }
  // the bands' edges: where the drone joins, where the harmony pipe joins
  if (lines > 0) {
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = hexA("#ffffff", alpha * 0.4 * lines)
    for (const r of [rDrone, rHarm]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke() }
    ctx.setLineDash([])
  }
  ctx.restore()
}

// The Marimbula: its wooden tongues around her, each a bar from the bridge (a thin ring) out to its tip, the longest
// (the lowest) pointing down and the shortest at the top. The wood is the same on all of them; the tip takes its
// note's degree colour, with the note (and, small above it, the degree) just past it. The tongue she aims at is lit.
function drawMarimbula(ctx: CanvasRenderingContext2D, tines: MarimbulaTine[], now: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  const n = tines.length, rIn = rOut * TINE_BASE
  const w = Math.max(3, Math.min(rOut * 0.09, 2 * rIn * Math.sin(Math.PI / n) * 0.9))
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (lines > 0) {
    ctx.lineWidth = Math.max(1.5, w * 0.35)
    ctx.strokeStyle = hexA("#3b2414", alpha * 0.8 * lines)
    ctx.beginPath(); ctx.arc(cx, cy, rIn * 0.92, 0, Math.PI * 2); ctx.stroke()
  }
  for (const k of tines) {
    const on = k.index === now, tip = rOut * k.tip, color = DEGREE_COLORS[(k.degree - 1) % DEGREE_COLORS.length]
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(k.angle)
    ctx.beginPath()
    ctx.roundRect(rIn, -w / 2, tip - rIn, w, w / 2)
    ctx.fillStyle = hexA(on ? "#f2c98a" : "#c8925a", on ? alphaOn * 0.9 : alpha * 0.45)
    ctx.fill()
    if (lines > 0) { ctx.lineWidth = 1; ctx.strokeStyle = hexA(on ? color : "#6b4220", (on ? alphaOn : alpha) * 0.7 * lines); ctx.stroke() }
    ctx.beginPath()
    ctx.roundRect(tip - Math.min(w * 1.4, (tip - rIn) * 0.3), -w / 2, Math.min(w * 1.4, (tip - rIn) * 0.3), w, w / 2)
    ctx.fillStyle = hexA(color, on ? alphaOn : alpha * 0.6)
    ctx.fill()
    ctx.restore()
    const r = tip + font * 0.9, x = cx + Math.cos(k.angle) * r, y = cy + Math.sin(k.angle) * r
    ctx.fillStyle = color
    ctx.globalAlpha = on ? alphaOn : alpha * 0.8
    ctx.font = `${on ? "bold " : ""}${Math.round(font)}px monospace`
    ctx.fillText(k.name, x, y + font * 0.3)
    ctx.font = `${Math.round(font * 0.7)}px monospace`
    ctx.fillText(String(k.degree), x, y - font * 0.55)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

// The Registros (Chave de registro): the leque of one octave, its leaves cut in bands by the aim's reach, the low
// register near her and the ones the register key opens farther out (a brighter line between two bands). Each leaf
// takes its note's degree colour; the leaf she aims at, in the band she aims at, is lit on both sides, and the notes
// are written on the side she aims at: the note (small above it, its degree) in every band.
function drawRegisters(ctx: CanvasRenderingContext2D, chart: RegistersScale, lay: RegisterLayout, music: Conductor, aim: number | null, reach: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number, unit: number) {
  const n = lay.lanes, nb = lay.bands.length
  if (!n || !nb) return
  const rIn = Math.min(rOut * 0.3, 34 * unit)
  const radius = (k: number) => (k <= 0 ? rIn : k >= nb ? rOut : Math.max(rIn, Math.min(rOut, chart.bandEdges(k, nb)[0] * rOut)))
  const edge = (i: number) => (n === 1 ? (i <= 0 ? -1 : 1) : Math.max(-1, Math.min(1, ((i - 0.5) / (n - 1)) * 2 - 1)))
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI + Math.asin(up))
  const right = aim === null || Math.cos(aim) >= 0
  const lane = aim === null ? -1 : chart.laneAt(aim, n), band = aim === null ? -1 : chart.bandAt(reach, nb)
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  ctx.save()
  ctx.lineWidth = 1
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let i = 0; i < n; i++) {
    const lo = edge(i), hi = edge(i + 1)
    for (let k = 0; k < nb; k++) {
      const m = lay.bands[k].notes[i], deg = music.degreeOf(m), color = DEGREE_COLORS[deg % DEGREE_COLORS.length]
      const r0 = radius(k), r1 = radius(k + 1), on = i === lane && k === band
      for (const side of [true, false]) {
        const a0 = angle(lo, side), a1 = angle(hi, side), s0 = Math.min(a0, a1), s1 = Math.max(a0, a1)
        ctx.beginPath()
        ctx.arc(cx, cy, r1, s0, s1)
        ctx.arc(cx, cy, r0, s1, s0, true)
        ctx.closePath()
        ctx.fillStyle = hexA(color, on ? alphaOn * 0.45 : alpha * (0.1 + 0.04 * k))
        ctx.fill()
        if (lines > 0) { ctx.strokeStyle = hexA(color, alpha * 0.5 * lines); ctx.stroke() }
      }
      const mid = angle((lo + hi) / 2, right), r = (r0 + r1) / 2, px = cx + Math.cos(mid) * r, py = cy + Math.sin(mid) * r
      const fs = Math.min(font, Math.max(7, (r1 - r0) * 0.42))
      ctx.fillStyle = color
      ctx.globalAlpha = on ? alphaOn : alpha * 0.8
      ctx.font = `${on ? "bold " : ""}${Math.round(fs)}px monospace`
      ctx.fillText(noteName(m), px, py + fs * 0.3)
      ctx.font = `${Math.round(fs * 0.7)}px monospace`
      ctx.fillText(String(deg + 1), px, py - fs * 0.6)
      ctx.globalAlpha = 1
    }
  }
  // the register key's lines: where each band above the first starts
  if (lines > 0) {
    ctx.lineWidth = 2
    ctx.strokeStyle = hexA("#ffffff", alpha * 0.55 * lines)
    for (let k = 1; k < nb; k++) {
      const r = radius(k)
      for (const side of [true, false]) { const a0 = angle(-1, side), a1 = angle(1, side); ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke() }
    }
  }
  ctx.restore()
}

// The Vara: the partials as bands of a leque (the pedal pointing down, the 8th partial up, on both sides), the slide
// along each from her (the 1st position) to the edge (the 7th), its positions marked where the slide plays them
// (spreading out toward the 7th like the real ones): in the note's degree colour where the note is in tune (the
// zone's scale's; every semitone with Notas cromáticas), a dim dot where it is not. The band she aims at is lit and
// its notes written on the side she aims at; a white line across it is where the slide is now, and the other places
// that play the same note (the alternate positions) show as rings on the other bands.
function drawSlide(ctx: CanvasRenderingContext2D, lay: SlideLayout, music: Conductor, sh: SlideShape, aim: number | null, snap: boolean, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number) {
  const n = lay.bands.length
  if (!n) return
  // (on her left the bands are the mirror, as the leque: the lowest up, the highest down; slideUp)
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI - Math.asin(up))
  const right = aim === null || Math.cos(aim) >= 0
  const lit = aim === null ? -1 : slideBandAt(aim, n)
  const rAt = (x: number) => reachOfSlide(x) * rOut, r0 = rAt(0)
  const font = Math.max(8, Math.min(13, rOut * 0.06))
  const color = (m: number) => DEGREE_COLORS[music.degreeOf(m) % DEGREE_COLORS.length]
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  let playing: number | null = null
  lay.bands.forEach((b, k) => {
    const [lo, hi] = slideBandEdges(k, n), on = k === lit, r1 = rAt(b.reach)
    const keep = new Set(slideTargets(b, music.zone, snap))
    for (const side of [true, false]) {
      const a0 = angle(lo, side), a1 = angle(hi, side), s0 = Math.min(a0, a1), s1 = Math.max(a0, a1)
      ctx.beginPath(); ctx.arc(cx, cy, r1, s0, s1); ctx.arc(cx, cy, r0, s1, s0, true); ctx.closePath()
      ctx.fillStyle = hexA(color(b.open), on ? alphaOn * 0.32 : alpha * 0.08)
      ctx.fill()
      if (lines > 0) { ctx.strokeStyle = hexA(color(b.open), alpha * 0.35 * lines); ctx.lineWidth = 1; ctx.stroke() }
      // the positions: a tick across the band where the note is in tune, a dot where it is not
      const am = angle((lo + hi) / 2, side), half = Math.abs(a1 - a0) * 0.32
      for (const m of b.marks) {
        const r = rAt(m.at), inKey = keep.has(m.midi)
        if (inKey) {
          ctx.strokeStyle = hexA(color(m.midi), (on ? alphaOn : alpha) * (on ? 0.95 : 0.55))
          ctx.lineWidth = on ? 2.4 : 1.6
          ctx.beginPath(); ctx.arc(cx, cy, r, am - half, am + half); ctx.stroke()
        } else {
          ctx.fillStyle = hexA("#ffffff", alpha * 0.18)
          ctx.beginPath(); ctx.arc(cx + Math.cos(am) * r, cy + Math.sin(am) * r, 1.6, 0, Math.PI * 2); ctx.fill()
        }
        if (on && side === right && inKey) {
          const px = cx + Math.cos(am) * r, py = cy + Math.sin(am) * r
          ctx.fillStyle = color(m.midi); ctx.globalAlpha = alphaOn
          ctx.font = `${Math.round(font)}px monospace`
          ctx.fillText(noteName(m.midi), px + Math.cos(am + Math.PI / 2) * font * (side ? 1 : -1) * 0.2, py - font * 0.9)
          ctx.globalAlpha = 1
        }
      }
      // where the slide is now, across the band she aims at
      if (on) {
        const r = rAt(Math.min(b.reach, sh.x))
        ctx.strokeStyle = hexA("#ffffff", alphaOn * 0.9); ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(cx, cy, r, s0, s1); ctx.stroke()
        if (side === right) playing = nearestTarget(snapPitch(slidePitch(b, sh.x, lay.valve), [...keep], sh.snap, 0), [...keep])
      }
    }
  })
  // the same note on the other bands (the alternate positions)
  if (playing !== null && lit >= 0) for (const alt of alternatePositions(lay, playing, lit)) {
    const [lo, hi] = slideBandEdges(alt.band, n), am = angle((lo + hi) / 2, right), r = rAt(alt.at)
    ctx.strokeStyle = hexA(color(playing), alphaOn * 0.8); ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(cx + Math.cos(am) * r, cy + Math.sin(am) * r, Math.max(3, font * 0.4), 0, Math.PI * 2); ctx.stroke()
  }
  ctx.restore()
}

// The Gaita: the ten holes in a leque (the first pointing down, the tenth up), each cut in two by the aim's reach: the
// draw notes near her, the blow notes farther out (a brighter line where the blow starts). Each cell takes its note's
// degree colour, the blow ring a little stronger; the cell she aims at is lit on both sides, and the notes are written
// on the side she aims at (small above each, its degree).
function drawHarmonica(ctx: CanvasRenderingContext2D, chart: HarmonicaScale, lay: HarmonicaLayout, music: Conductor, aim: number | null, reach: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number, unit: number) {
  const n = HARMONICA_HOLES
  const rIn = Math.min(rOut * 0.3, 34 * unit), rMid = Math.max(rIn, Math.min(rOut, chart.blowFrom * rOut))
  const edge = (i: number) => Math.max(-1, Math.min(1, ((i - 0.5) / (n - 1)) * 2 - 1))
  // (on her left the holes are the mirror, as the leque: the lowest up, the highest down; holeAt)
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI - Math.asin(up))
  const right = aim === null || Math.cos(aim) >= 0
  const hole = aim === null ? -1 : chart.holeAt(aim), drawing = chart.drawAt(reach)
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  ctx.save()
  ctx.lineWidth = 1
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let i = 0; i < n; i++) {
    const lo = edge(i), hi = edge(i + 1)
    for (const draw of [true, false]) {
      const m = draw ? lay.holes[i].draw : lay.holes[i].blow, deg = music.degreeOf(m), color = DEGREE_COLORS[deg % DEGREE_COLORS.length]
      const r0 = draw ? rIn : rMid, r1 = draw ? rMid : rOut, on = i === hole && draw === drawing
      if (r1 - r0 < 1) continue
      for (const side of [true, false]) {
        const a0 = angle(lo, side), a1 = angle(hi, side), s0 = Math.min(a0, a1), s1 = Math.max(a0, a1)
        ctx.beginPath()
        ctx.arc(cx, cy, r1, s0, s1)
        ctx.arc(cx, cy, r0, s1, s0, true)
        ctx.closePath()
        ctx.fillStyle = hexA(color, on ? alphaOn * 0.45 : alpha * (draw ? 0.1 : 0.16))
        ctx.fill()
        if (lines > 0) { ctx.strokeStyle = hexA(color, alpha * 0.5 * lines); ctx.stroke() }
      }
      // (the label as big as its cell lets it: the middle holes are the narrowest, and the draw ring is near her)
      const mid = angle((lo + hi) / 2, right), r = r0 + (r1 - r0) * (draw ? 0.6 : 0.5), px = cx + Math.cos(mid) * r, py = cy + Math.sin(mid) * r
      const arc = r * Math.abs(Math.asin(hi) - Math.asin(lo))
      const fs = Math.min(font, (r1 - r0) * 0.42, arc * 0.62)
      if (fs < 5) continue
      const small = fs < 9
      ctx.fillStyle = color
      ctx.globalAlpha = on ? alphaOn : alpha * 0.8
      ctx.font = `${on ? "bold " : ""}${Math.round(fs)}px monospace`
      ctx.fillText(noteName(m), px, small ? py : py + fs * 0.3)
      if (!small) { ctx.font = `${Math.round(fs * 0.7)}px monospace`; ctx.fillText(String(deg + 1), px, py - fs * 0.6) }
      ctx.globalAlpha = 1
    }
  }
  // where the blow starts
  if (lines > 0 && rMid > rIn && rMid < rOut) {
    ctx.lineWidth = 2
    ctx.strokeStyle = hexA("#ffffff", alpha * 0.55 * lines)
    for (const side of [true, false]) { const a0 = angle(-1, side), a1 = angle(1, side); ctx.beginPath(); ctx.arc(cx, cy, rMid, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke() }
  }
  ctx.restore()
}

// The Didgeridoo: the drone in the middle (a disc with its note, the one note the tube has) and two rings round it,
// cut like the leque by how high the aim points: near her the Voz (the notes she sings into the tube), farther out
// the Boca (the drone's harmonics the mouth brings out), a brighter line where the Boca starts. Each cell takes its
// note's degree colour; the cell she aims at is lit on both sides, and the notes are written on the side she aims at.
function drawDidge(ctx: CanvasRenderingContext2D, chart: DidgeScale, lay: DidgeLayout, music: Conductor, aim: number | null, reach: number, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number, unit: number) {
  const rIn = Math.min(rOut * 0.3, 34 * unit), rMid = Math.max(rIn, Math.min(rOut, chart.voiceUntil * rOut))
  const angle = (up: number, side: boolean) => (side ? -Math.asin(up) : Math.PI + Math.asin(up))
  const right = aim === null || Math.cos(aim) >= 0
  const ringOn = aim === null ? null : chart.ringAt(reach)
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  ctx.save()
  ctx.lineWidth = 1
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const ring of ["voice", "mouth"] as const) {
    const notes = ring === "voice" ? lay.voices : lay.harmonics.map(c => c.midi), n = notes.length
    const r0 = ring === "voice" ? rIn : rMid, r1 = ring === "voice" ? rMid : rOut
    if (r1 - r0 < 1 || !n) continue
    const edge = (i: number) => (n < 2 ? (i ? 1 : -1) : Math.max(-1, Math.min(1, ((i - 0.5) / (n - 1)) * 2 - 1)))
    const at = aim !== null && ring === ringOn ? chart.indexAt(aim, n) : -1
    notes.forEach((m, i) => {
      const lo = edge(i), hi = edge(i + 1), deg = music.degreeOf(m), color = DEGREE_COLORS[deg % DEGREE_COLORS.length], on = i === at
      for (const side of [true, false]) {
        const a0 = angle(lo, side), a1 = angle(hi, side), s0 = Math.min(a0, a1), s1 = Math.max(a0, a1)
        ctx.beginPath()
        ctx.arc(cx, cy, r1, s0, s1)
        ctx.arc(cx, cy, r0, s1, s0, true)
        ctx.closePath()
        ctx.fillStyle = hexA(color, on ? alphaOn * 0.45 : alpha * (ring === "voice" ? 0.1 : 0.16))
        ctx.fill()
        if (lines > 0) { ctx.strokeStyle = hexA(color, alpha * 0.5 * lines); ctx.stroke() }
      }
      const mid = angle((lo + hi) / 2, right), r = r0 + (r1 - r0) * 0.5, px = cx + Math.cos(mid) * r, py = cy + Math.sin(mid) * r
      const arc = r * Math.abs(Math.asin(hi) - Math.asin(lo))
      const fs = Math.min(font, (r1 - r0) * 0.42, arc * 0.62)
      if (fs < 5) return
      const small = fs < 9
      ctx.fillStyle = color
      ctx.globalAlpha = on ? alphaOn : alpha * 0.8
      ctx.font = `${on ? "bold " : ""}${Math.round(fs)}px monospace`
      ctx.fillText(noteName(m), px, small ? py : py + fs * 0.3)
      if (!small) { ctx.font = `${Math.round(fs * 0.7)}px monospace`; ctx.fillText(String(deg + 1), px, py - fs * 0.6) }
      ctx.globalAlpha = 1
    })
  }
  // the drone: the one note under everything
  const tonic = DEGREE_COLORS[music.degreeOf(lay.drone) % DEGREE_COLORS.length]
  ctx.beginPath()
  ctx.arc(cx, cy, rIn, 0, Math.PI * 2)
  ctx.fillStyle = hexA(tonic, alpha * 0.22)
  ctx.fill()
  if (lines > 0) { ctx.strokeStyle = hexA(tonic, alpha * 0.5 * lines); ctx.stroke() }
  const fd = Math.min(font, rIn * 0.5)
  if (fd >= 5) {
    ctx.fillStyle = tonic
    ctx.globalAlpha = alpha * 0.9
    ctx.font = `bold ${Math.round(fd)}px monospace`
    ctx.fillText(noteName(lay.drone), cx, cy)
    ctx.globalAlpha = 1
  }
  // where the Boca starts
  if (lines > 0 && rMid > rIn && rMid < rOut) {
    ctx.lineWidth = 2
    ctx.strokeStyle = hexA("#ffffff", alpha * 0.55 * lines)
    for (const side of [true, false]) { const a0 = angle(-1, side), a1 = angle(1, side); ctx.beginPath(); ctx.arc(cx, cy, rMid, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke() }
  }
  ctx.restore()
}

// The Harpejji: its board as the Violão's fans, one per string on each side of her (on her right the lowest pointing
// down, on her left up), the strings drawn as lines going out of her like the harp's, and each fret a ring. Like the
// real instrument the natural notes' cells are white and the accidentals' black, both translucent; with Notas da
// escala ressaltadas the zone's notes are tinted in their degree's colour. Without Notas cromáticas the cells outside
// the zone's scale stay empty and the aimed one shows the note that will sound. The notes show on the side she aims
// at; the chord under the hand is outlined.
function drawHarpejji(ctx: CanvasRenderingContext2D, chart: HarpejjiScale, lay: HarpejjiLayout, lit: number[], aim: number | null, music: Conductor, snap: boolean, marks: boolean, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number) {
  const right = aim === null || Math.cos(aim) >= 0
  const font = Math.max(7, Math.min(13, rOut * 0.055))
  const fan = (string: number, side: boolean): [number, number] => { const [e0, e1] = stringSpan(string, lay.strings), a0 = sideAngle(e0, side), a1 = sideAngle(e1, side); return [Math.min(a0, a1), Math.max(a0, a1)] }
  const sector = (a0: number, a1: number, r0: number, r1: number) => { ctx.beginPath(); ctx.arc(cx, cy, r1, a0, a1); ctx.arc(cx, cy, r0, a1, a0, true); ctx.closePath() }
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const c of lay.cells) {
    const [f0, f1] = chart.ringOf(c.fret), r0 = f0 * rOut, r1 = f1 * rOut, rm = (r0 + r1) / 2
    const on = lit.includes(c.index), aimed = lit[0] === c.index, muted = snap && !c.inScale
    const tint = (snap || marks) && c.inScale ? DEGREE_COLORS[(c.degree - 1) % DEGREE_COLORS.length] : null
    for (const side of [true, false]) {
      const [a0, a1] = fan(c.string, side)
      sector(a0, a1, r0, r1)
      // (the white and black cells, translucent; empty without Notas cromáticas outside the zone's scale)
      ctx.fillStyle = muted ? hexA("#ffffff", alpha * 0.02) : c.natural ? hexA("#ffffff", alpha * 0.12) : hexA("#000000", alpha * 0.32)
      ctx.fill()
      if (tint || on) { ctx.fillStyle = hexA(tint ?? "#ffffff", (on ? alphaOn : alpha) * (aimed ? 0.5 : on ? 0.3 : 0.16)); ctx.fill() }
      if (lines > 0) { ctx.lineWidth = 0.8; ctx.strokeStyle = hexA("#ffffff", alpha * 0.12 * lines); ctx.stroke() }
    }
    const [a0, a1] = fan(c.string, right)
    const fs = aimed ? Math.max(font * 0.9, 8) : Math.min(font, (r1 - r0) * 0.6, rm * (a1 - a0) * 0.6)
    if (fs < 5 || (muted && !aimed)) continue
    const label = muted ? LETTERS[((music.snap(c.midi) % 12) + 12) % 12] : c.name
    ctx.fillStyle = tint ?? (c.natural ? "#ffffff" : "#c8c8c8")
    ctx.globalAlpha = aimed ? alphaOn : on ? alphaOn * 0.8 : alpha * (tint ? 0.85 : 0.5)
    ctx.font = `${aimed ? "bold " : ""}${Math.round(fs)}px monospace`
    ctx.fillText(label, cx + Math.cos((a0 + a1) / 2) * rm, cy + Math.sin((a0 + a1) / 2) * rm)
    ctx.globalAlpha = 1
  }
  // the strings: lines going out of her, from the first fret to the edge
  const [nut] = chart.ringOf(0)
  ctx.lineCap = "round"
  for (let i = 0; i < lay.strings; i++) for (const side of [true, false]) {
    const a = chart.angleOf(i, side)
    ctx.lineWidth = 0.6 + (lay.strings - 1 - i) * 0.06
    ctx.strokeStyle = hexA("#ffffff", alpha * 0.35)
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * nut * rOut, cy + Math.sin(a) * nut * rOut); ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut); ctx.stroke()
  }
  // the hand: the chord's cells outlined, the aimed one the strongest
  lit.forEach((index, k) => {
    const c = lay.cells[index]
    if (!c) return
    const [a0, a1] = fan(c.string, right), [f0, f1] = chart.ringOf(c.fret)
    sector(a0, a1, f0 * rOut, f1 * rOut)
    ctx.lineWidth = k === 0 ? 2 : 1.5
    ctx.strokeStyle = hexA("#ffffff", alphaOn * (k === 0 ? 0.95 : 0.6))
    ctx.stroke()
  })
  ctx.restore()
}

// The Violão: its neck as small fans on each side of her, one per string (on her right the lowest pointing down, on
// her left pointing up), each cut by the frets. On the chromatic neck the zone's notes stand out in their degree's
// colour (Notas da escala ressaltadas; without them every fret is alike); on the scale's neck every fret is in key.
// The notes show on the side she aims at; the chord under the hand is outlined.
function drawGuitar(ctx: CanvasRenderingContext2D, chart: GuitarScale, lay: GuitarLayout, lit: number[], aim: number | null, marks: boolean, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number) {
  const right = aim === null || Math.cos(aim) >= 0
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  const fan = (string: number, side: boolean): [number, number] => { const [e0, e1] = stringSpan(string, lay.strings), a0 = sideAngle(e0, side), a1 = sideAngle(e1, side); return [Math.min(a0, a1), Math.max(a0, a1)] }
  const sector = (a0: number, a1: number, r0: number, r1: number) => { ctx.beginPath(); ctx.arc(cx, cy, r1, a0, a1); ctx.arc(cx, cy, r0, a1, a0, true); ctx.closePath() }
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (const c of lay.cells) {
    const [f0, f1] = chart.ringOf(c.fret), r0 = f0 * rOut, r1 = f1 * rOut, rm = (r0 + r1) / 2
    const on = lit.includes(c.index), aimed = lit[0] === c.index
    // (on the chromatic neck the zone's notes stand out, in their degree's colour, with Notas da escala ressaltadas;
    // without them every fret is alike)
    const strong = lay.chromatic ? marks && c.inScale : true
    const plain = lay.chromatic && !marks
    const color = strong ? DEGREE_COLORS[(c.degree - 1) % DEGREE_COLORS.length] : "#ffffff"
    for (const side of [true, false]) {
      const [a0, a1] = fan(c.string, side)
      sector(a0, a1, r0, r1)
      ctx.fillStyle = aimed
        ? hexA(color, alphaOn * (strong ? 0.54 : 0.34))
        : on
          ? hexA(color, alphaOn * (strong ? 0.32 : 0.18))
          : hexA(color, alpha * (strong ? (c.fret === 0 ? 0.26 : 0.14) : plain ? (c.fret === 0 ? 0.14 : 0.07) : 0.03))
      ctx.fill()
      if (lines > 0) { ctx.lineWidth = 1; ctx.strokeStyle = hexA(color, alpha * (strong || plain ? 0.4 : 0.14) * lines); ctx.stroke() }
    }
    // (the label on her aimed side)
    const [a0, a1] = fan(c.string, right)
    const fs = aimed ? Math.max(font * 0.85, 8) : Math.min(font, (r1 - r0) * 0.55, rm * (a1 - a0) * 0.56)
    if (fs < 5) continue
    ctx.fillStyle = color
    ctx.globalAlpha = aimed ? alphaOn : on ? alphaOn * 0.78 : alpha * (strong || plain ? 0.85 : 0.4)
    ctx.font = `${aimed ? "bold " : ""}${Math.round(fs)}px monospace`
    ctx.fillText(c.name, cx + Math.cos((a0 + a1) / 2) * rm, cy + Math.sin((a0 + a1) / 2) * rm)
    ctx.globalAlpha = 1
  }
  // the strings, the lowest the thickest
  const [nut] = chart.ringOf(0)
  ctx.strokeStyle = hexA("#ffffff", alpha * 0.3)
  for (let i = 0; i < lay.strings; i++) for (const side of [true, false]) {
    const [a0, a1] = fan(i, side), a = (a0 + a1) / 2
    ctx.lineWidth = 0.6 + (lay.strings - 1 - i) * 0.25
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * nut * rOut, cy + Math.sin(a) * nut * rOut); ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut); ctx.stroke()
  }
  // the hand: the chord's frets outlined, the aimed one the strongest
  lit.forEach((index, k) => {
    const c = lay.cells[index]
    if (!c) return
    const [a0, a1] = fan(c.string, right), [f0, f1] = chart.ringOf(c.fret)
    sector(a0, a1, f0 * rOut, f1 * rOut)
    ctx.lineWidth = k === 0 ? 2 : 1.5
    ctx.strokeStyle = hexA("#ffffff", alphaOn * (k === 0 ? 0.95 : 0.6))
    ctx.stroke()
  })
  ctx.restore()
}

// The Violão horizontal: the neck bent round her, a ring per string (the lowest the outermost and the thickest), its
// frets clockwise from the nut (the line straight down). The cells keep the Violão's colours. The cell aimed at is lit
// with the chord's name and the chord's other cells are outlined; a cell whose note sounds flashes and fades.
// What stands still is painted once into an image and only drawn again when something in it changes.
const ringImages = new Map<string, HTMLCanvasElement>()
const RING_IMAGES = 8
function drawGuitarRing(ctx: CanvasRenderingContext2D, chart: GuitarRingScale, lay: GuitarLayout, lit: number[], name: string, flashes: readonly RingFlash[], marks: boolean, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn: number) {
  const strong = (c: GuitarLayout["cells"][number]) => (lay.chromatic ? marks && c.inScale : true)
  const colorOf = (c: GuitarLayout["cells"][number]) => (strong(c) ? DEGREE_COLORS[(c.degree - 1) % DEGREE_COLORS.length] : "#ffffff")
  const font = Math.max(8, Math.min(14, rOut * 0.065))
  const place = (index: number) => {
    const c = lay.cells[index], [a0, a1] = chart.edgesOf(c.fret), [b0, b1] = chart.bandOf(c.string)
    return { c, a0, a1, r0: b0 * rOut, r1: b1 * rOut }
  }
  const sector = (g: CanvasRenderingContext2D, x: number, y: number, p: ReturnType<typeof place>) => { g.beginPath(); g.arc(x, y, p.r1, p.a0, p.a1); g.arc(x, y, p.r0, p.a1, p.a0, true); g.closePath() }
  const label = (g: CanvasRenderingContext2D, x: number, y: number, p: ReturnType<typeof place>, text: string, size: number, bold = false) => {
    const a = (p.a0 + p.a1) / 2, r = (p.r0 + p.r1) / 2
    g.font = `${bold ? "bold " : ""}${Math.round(size)}px monospace`
    g.fillText(text, x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  const still = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
    const plain = lay.chromatic && !marks
    g.textAlign = "center"; g.textBaseline = "middle"
    for (const c of lay.cells) {
      const p = place(c.index), on = strong(c), color = colorOf(c)
      sector(g, x, y, p)
      g.fillStyle = hexA(color, k * (on ? (c.fret === 0 ? 0.26 : 0.14) : plain ? (c.fret === 0 ? 0.14 : 0.07) : 0.03)); g.fill()
      if (lines > 0) { g.lineWidth = 1; g.strokeStyle = hexA(color, k * (on || plain ? 0.4 : 0.14) * lines); g.stroke() }
      const fs = Math.min(font, (p.r1 - p.r0) * 0.6, ((p.r0 + p.r1) / 2) * (p.a1 - p.a0) * 0.5)
      if (fs >= 5) { g.fillStyle = hexA(color, k * (on || plain ? 0.85 : 0.4)); label(g, x, y, p, c.name, fs) }
    }
    // the strings, the lowest the thickest, and the nut
    g.strokeStyle = hexA("#ffffff", k * 0.3)
    for (let i = 0; i < lay.strings; i++) {
      const [b0, b1] = chart.bandOf(i)
      g.lineWidth = 0.6 + (lay.strings - 1 - i) * 0.25
      g.beginPath(); g.arc(x, y, ((b0 + b1) / 2) * rOut, 0, Math.PI * 2); g.stroke()
    }
    g.lineWidth = 2.5; g.strokeStyle = hexA("#ffffff", k * 0.7)
    g.beginPath(); g.moveTo(x, y + RING_HOLE * rOut); g.lineTo(x, y + rOut); g.stroke()
  }
  ctx.save()
  const dpr = typeof document !== "undefined" && ctx.getTransform ? Math.abs(ctx.getTransform().a) || 1 : 0
  if (dpr && alpha > 0) {
    const half = Math.ceil(rOut) + 3, px = Math.max(1, Math.round(half * 2 * dpr))
    const key = [px, rOut.toFixed(2), lines, marks, lay.chromatic, lay.strings, lay.frets, ...lay.cells.map(c => `${c.midi}.${c.degree}`)].join()
    let img = ringImages.get(key)
    if (!img) {
      // (the oldest one goes when there are too many: the zoom asks for a new size each step)
      if (ringImages.size >= RING_IMAGES) ringImages.delete(ringImages.keys().next().value!)
      img = document.createElement("canvas"); img.width = img.height = px
      const g = img.getContext("2d")
      if (g) { g.scale(px / (half * 2), px / (half * 2)); still(g, half, half, 1) }
      ringImages.set(key, img)
    }
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(img, cx - half, cy - half, half * 2, half * 2); ctx.globalAlpha = 1
  } else if (alpha > 0) still(ctx, cx, cy, alpha)
  ctx.textAlign = "center"; ctx.textBaseline = "middle"
  // the hand: the chord's cells outlined, the aimed one filled
  lit.forEach((index, k) => {
    const p = place(index), color = colorOf(p.c)
    sector(ctx, cx, cy, p)
    ctx.fillStyle = hexA(color, alphaOn * (k === 0 ? 0.5 : 0.2)); ctx.fill()
    ctx.lineWidth = k === 0 ? 2 : 1.5; ctx.strokeStyle = hexA("#ffffff", alphaOn * (k === 0 ? 0.95 : 0.6)); ctx.stroke()
  })
  for (const f of flashes) {
    if (f.age < 0 || !lay.cells[f.cell]) continue
    const p = place(f.cell), left = 1 - f.age / RING_FLASH
    sector(ctx, cx, cy, p)
    ctx.fillStyle = hexA(colorOf(p.c), alphaOn * left); ctx.fill()
    ctx.fillStyle = hexA("#ffffff", alphaOn * 0.75 * left * left); ctx.fill()
  }
  if (lit.length) {
    ctx.fillStyle = hexA("#ffffff", alphaOn); ctx.strokeStyle = hexA("#000000", alphaOn * 0.7); ctx.lineWidth = 3; ctx.lineJoin = "round"
    const p = place(lit[0]), a = (p.a0 + p.a1) / 2, r = (p.r0 + p.r1) / 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
    ctx.font = `bold ${Math.round(Math.max(9, font))}px monospace`
    ctx.strokeText(name, x, y); ctx.fillText(name, x, y)
  }
  ctx.restore()
}

// The Cordas soltas: a harp's strings around her, each one a line from where the strings start to where they end.
// The Dó strings are red and the Fá ones blue, like on a real harp; the others are clear. The string she aims at is
// lit, with its note at its tip; a small ring shows where on it the aim is (filled on the harmonic's place, the dot
// in the middle of every string); a string just plucked shakes. lines: the two circles where the strings start and
// end (under the first the touch is the string's flat, past the second its sharp).
const STRING_C = "#ff4d4d", STRING_F = "#3f6dff", STRING_PLAIN = "#ffffff"
function drawStrings(ctx: CanvasRenderingContext2D, strs: HarpString[], hands: StringTouch[], shape: ScaleShape, age: (i: number) => number, marks: boolean, cx: number, cy: number, rOut: number, alpha: number, lines: number, alphaOn = alpha) {
  const r0 = shape.stringStart * rOut, r1 = shape.stringEnd * rOut, mid = (r0 + r1) / 2
  ctx.save()
  ctx.lineCap = "round"
  if (lines > 0) {
    ctx.lineWidth = 1; ctx.strokeStyle = hexA("#ffffff", alpha * 0.16 * lines)
    for (const r of [r0, r1]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke() }
  }
  const n = strs.length
  strs.forEach((s, i) => {
    const on = hands.some(h => h.index === i), dx = Math.cos(s.angle), dy = Math.sin(s.angle)
    const color = s.letter === 0 ? STRING_C : s.letter === 3 ? STRING_F : STRING_PLAIN, plain = color === STRING_PLAIN
    // a plucked string shakes sideways for a moment (lower strings wider and longer)
    const t = age(i), low = 1 - i / Math.max(1, n - 1)
    const shake = t >= 0 && t < 1.2 ? Math.sin(t * (50 + 40 * (1 - low))) * Math.exp(-t * (7 - 3 * low)) * rOut * (0.012 + 0.014 * low) : 0
    ctx.beginPath()
    ctx.moveTo(cx + dx * r0, cy + dy * r0)
    if (shake) ctx.quadraticCurveTo(cx + dx * mid - dy * shake * 2, cy + dy * mid + dx * shake * 2, cx + dx * r1, cy + dy * r1)
    else ctx.lineTo(cx + dx * r1, cy + dy * r1)
    // (Notas da escala ressaltadas: a string whose note is not in the zone's scale steps back)
    const dim = marks && !s.inScale ? 0.35 : 1
    ctx.lineWidth = (on ? 1.6 : 1) * (1 + 1.4 * low)
    ctx.strokeStyle = hexA(color, on ? alphaOn : alpha * dim * (plain ? 0.3 : 0.8))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx + dx * mid - dy * shake, cy + dy * mid + dx * shake, on ? 2 : 1.2, 0, Math.PI * 2)
    ctx.fillStyle = hexA(color, on ? alphaOn : alpha * dim * (plain ? 0.45 : 0.9))
    ctx.fill()
  })
  // each hand on the strings: a ring where it is (filled on the harmonic's place) and the note it would pluck
  hands.forEach(now => {
    const s = strs[now.index]
    if (!s) return
    const dx = Math.cos(s.angle), dy = Math.sin(s.angle), font = Math.max(9, Math.min(15, rOut * 0.075))
    const rr = Math.min(now.r, 1) * rOut
    ctx.beginPath()
    ctx.arc(cx + dx * rr, cy + dy * rr, Math.max(3, rOut * 0.028), 0, Math.PI * 2)
    if (now.zone === "harmonic") { ctx.fillStyle = hexA("#ffffff", alphaOn * 0.9); ctx.fill() }
    ctx.lineWidth = 1.5; ctx.strokeStyle = hexA("#ffffff", alphaOn * 0.9); ctx.stroke()
    ctx.textAlign = "center"; ctx.textBaseline = "middle"
    ctx.font = `bold ${Math.round(font)}px monospace`
    ctx.fillStyle = hexA("#ffffff", alphaOn)
    const lr = Math.min(rOut, r1) + font * 1.1
    ctx.fillText(s.name + (now.zone === "flat" ? "♭" : now.zone === "sharp" ? "♯" : now.zone === "harmonic" ? "°" : ""), cx + dx * lr, cy + dy * lr)
  })
  ctx.restore()
}
