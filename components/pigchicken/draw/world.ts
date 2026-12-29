// The world pass: everything drawn in world coordinates each frame, and the per-frame state it reads.
// Split out of parquinho.tsx; the component there owns the loop and calls these each frame.
import { chickenBindName, padStyleAt, type ChickenAction, type ChickenControls } from "@/lib/chicken/controls"
import { isEntityLabel } from "@/lib/pigchicken/entity"
import { type InputDeviceId } from "@/lib/chicken/input-devices"
import { type Combat, type Pickup } from "@/lib/pigchicken/combat"
import { type Catalog } from "@/lib/pigchicken/alien-catalog"
import { nearestPoint } from "@/lib/pigchicken/eyes"
import { lookSpecies } from "@/lib/pigchicken/enemies"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { RACK_ITEM_START, rackCountdown } from "@/lib/pigchicken/racks"
import { hasPlace } from "@/lib/pigchicken/enemy-doors"
import { boxOverlapsDomes, pointOverlapsDomes, type DomeRect } from "@/lib/pigchicken/dome"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { type Temple } from "@/lib/pigchicken/temple"
import { t as tr } from "@/lib/i18n"
import type { NoteStages } from "@/lib/pigchicken/note-stages"
import { drawJukebox, drawVitrola } from "@/components/pigchicken/note-stage-draw"
import { coverCanvas } from "@/components/pigchicken/song-cover-draw"
import { CAMPAIGN, pickOf, type Library } from "@/lib/pigchicken/song-library"
import { drawGong, drawGongTotem, drawResetStone, drawTempleAlien, type GongLook } from "@/components/pigchicken/temple-draw"
import { drawFeathers, drawPieces, drawSpray, drawStains } from "./enemy-effects"
import { drawHeadgear } from "./headgear"
import { drawRemains, lookTargets, drawBird, drawUndead, drawPerson, drawButton, drawAlien, drawZombie, drawDummy, drawDummyTip } from "./creatures"
import { drawHoldTrail, drawNote, drawPuff } from "./effects"
import { drawForceField, fieldMiddle, fieldReach, glForceField } from "./force-field"
import { drawItem, type Ctx } from "./shared"
import { drawFootball, footballInView, glFootball } from "./football"
import { drawFretboards, fretboardsInView, glFretboards } from "./fretboard"
import { drawLessons, glLessons, lessonsInView } from "./lessons"
import { drawStickTaps } from "./stick-taps"
import { glAlien, glFloor, glFlying, glPerson, glZombie } from "./gl/figures"
import { glLayer, type DirectView, type GlLayer } from "./gl/layer"
import { addTextTag } from "@/lib/pigchicken/use-tags"
import { chestMarks, drawChest } from "./chests"
import { drawHarp, seatMarks } from "./harp"
import { drawDrumKit } from "./drumkit"
import { drawGrandPiano } from "./grandpiano"
import { drawClavemusicum } from "./clavemusicum"
import { CAGE_WORLD_SCALE, drawCageOnFloor } from "./cages"
import { drawPikFlying, drawPikPile, pikPileHeight } from "./piks"
import { isPiks } from "@/lib/pigchicken/items"
import { cageArt } from "@/lib/pigchicken/cage-art"
import { drawBolts, drawFlights, drawShocked, drawSkyFlash, drawXray } from "./shock"
import { drawCards } from "./cards"
import { drawItemBeam, drawItemOutline } from "./item-glow"
import { itemGlowAt, itemGlowColor, itemGlowLook, ITEM_GLOW_OFF, type ItemGlow } from "@/lib/pigchicken/item-glow"
import { drawHooks } from "./hook"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"

// the temple drawn with the world: its state and which aliens are about to drop a bomb (set every frame)
// gongs: how each Gongo of the layout looks now (by its button's label); jukeLast: the sequencer struck last (its
// ring); refused: the seconds since each sequencer (by its label) had a song refused, its zone busy
export const templeDraw: { temple: Temple | null; stages: NoteStages | null; charges: Map<number, number>; library: Library | null; catalog: Catalog | null; jukeRing: number; jukeLast: string; gongs: Map<string, GongLook>; refused: Map<string, number> } = { temple: null, stages: null, charges: new Map(), library: null, catalog: null, jukeRing: 9, jukeLast: "jukebox", gongs: new Map(), refused: new Map() }

// the hint over the items the local players can grab (set every frame): the first player to stand on one shows theirs
export const pickupMarks = new Map<Pickup, { c: string; t: string; by: string }>()
const MARK_GREY = "#9aa0a8"
export function markHover(combat: Combat, key: string, by: string) {
  const at = (p: Pickup | null, c: string, t: string) => { if (p && !pickupMarks.has(p)) pickupMarks.set(p, { c, t: key ? `${key}: ${t}` : t, by }) }
  // blue: a new item, taken; grey: something of hers changes places (swapped out with no room, or hers equipped)
  at(combat.hover, combat.hoverSwaps ? MARK_GREY : "#4cc9f0", combat.hoverSwaps ? tr("trocar") : tr("pegar"))
  at(combat.hoverOwned, MARK_GREY, tr("equipar"))
  const near = combat.chestNear
  if (near && !chestMarks.has(near.chest)) chestMarks.set(near.chest, { key, block: near.block, souls: combat.soulsWorth, by })
  const seat = combat.seatNear
  if (seat && !seatMarks.has(seat)) seatMarks.set(seat, { key, by })
}
// the grab bind a player sees: from the keyboard they hold (primary first), else from their gamepad
// the name of an action's first bind on a player's inputs: their keyboard's, else their gamepad's ("" when unbound)
export function bindLabel(c: ChickenControls, devices: readonly InputDeviceId[] | null, action: ChickenAction) {
  const pick = (slots: (string | null)[]) => slots.find(Boolean) ?? null
  const kb = !devices || devices.includes("kb1") ? pick(c.keys[action]) : devices.includes("kb2") ? pick(c.keys2[action]) : null
  const pad = devices?.find(d => d.startsWith("pad"))
  const tok = kb ?? (!devices || pad ? pick(c.pad[action]) : null)
  // a gamepad bind is named after this player's own gamepad (a PlayStation pad shows ✕ ○ □ △ L1 ...)
  return tok ? chickenBindName(tok, tok.startsWith("Pad:") ? padStyleAt(pad ? Number(pad.slice(3)) : undefined) : undefined) : ""
}
export const grabLabel = (c: ChickenControls, devices: readonly InputDeviceId[] | null) => bindLabel(c, devices, "grab")
export const meleeLabel = (c: ChickenControls, devices: readonly InputDeviceId[] | null) => bindLabel(c, devices, "melee")
// the keys shown left of each inventory group on the big bar: Próximo instrumento, Próxima arma, Próximo utilitário
export const groupBindLabels = (c: ChickenControls, devices: readonly InputDeviceId[] | null) =>
  (["nextInstrument", "nextWeapon", "nextUtility"] as const).map(a => bindLabel(c, devices, a).toUpperCase() || null)
// whether a shot, or the Campo de força it carries, is over one of the closed domes
const noteOverlapsDomes = (b: Combat["bullets"][number], domes: readonly DomeRect[]) =>
  pointOverlapsDomes(b.x, b.y, domes, Math.max(48, b.size + 36)) || (!!b.field && pointOverlapsDomes(fieldMiddle(b).x, fieldMiddle(b).y, domes, fieldReach(b)))
// glow: Configurações do Pátio → Brilho dos itens, over every item lying on the floor (in its group's color), from
// its maximum with a boneco of `glowFrom` (world points) on the item to its minimum at the glow's distance
// begun: the layer that what is behind it all was drawn in (drawFactories), to go on with instead of one more
export function drawWorld(ctx: Ctx, combat: Combat, camX: number, view: ViewRect, glow: ItemGlow = ITEM_GLOW_OFF, roomVisible?: typeof houseRoomsStore.shows, glowFrom: readonly { x: number; y: number }[] = [], closedDomes?: readonly DomeRect[], direct?: DirectView, foeVisible?: (room: string | null | undefined) => boolean, begun?: GlLayer | null): Ctx {
  const domes = closedDomes?.length ? closedDomes : null
  const bulletOverDome = (b: Combat["bullets"][number]) => !!domes && !b.room && (!!b.hold || noteOverlapsDomes(b, domes))
  const hasField = (b: Combat["bullets"][number]) => !!b.field && !bulletOverDome(b) && (!roomVisible || roomVisible(b.room?.id)) && visible(fieldMiddle(b).x, fieldMiddle(b).y + fieldReach(b), fieldReach(b) * 2, fieldReach(b) * 2)
  const thrownOverDome = (o: Combat["thrown"][number]) => !!domes && !o.room && pointOverlapsDomes(o.x, o.y, domes, 48)
  const flightOverDome = (f: Combat["flights"][number]) => !!domes && pointOverlapsDomes(f.x, f.y, domes, 64)
  const tracerOverDome = (tr: Combat["tracers"][number]) => !!domes && boxOverlapsDomes(tr.x1, tr.y1, tr.x2, tr.y2, domes, 8)
  const boomOverDome = (b: Combat["booms"][number]) => !!domes && boxOverlapsDomes(b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r, domes, 4)
  const boltOverDome = (b: Combat["bolts"][number]) => !!domes && boxOverlapsDomes(b.x1, b.y1, b.x2, b.y2, domes, 16)
  const puffOverDome = (p: Combat["puffs"][number]) => !!domes && pointOverlapsDomes(p.x, p.y, domes, 36)
  const sparkOverDome = (s: Combat["sparks"][number]) => !!domes && pointOverlapsDomes(s.x, s.y, domes, 24)
  const visible = (x: number, y: number, w = 160, h = 240) => intersectsView({ x: x - w / 2, y: y - h, w, h }, view, 32)
  const X = (x: number) => x - camX
  const t = performance.now() / 1000
  const floorY = combat.targets.find(t => t.kind === "dummy")?.y ?? WORLD_GROUND_Y
  // what lies inside a house shows only while that house is open on this screen (or in the Modo editor)
  const shows = roomVisible ?? houseRoomsStore.shows
  // the horde, its blood and its feathers in WebGL, in the same order; with none, on this canvas
  const fx = combat.enemyEffects, layer = begun === undefined ? glLayer(ctx, direct) : begun
  // the Braços do violão stand behind everybody
  const necks = fretboardsInView(view, layer?.at.z ?? ctx.getTransform().a)
  if (layer) {
    if (necks.length) glFretboards(layer.open(), necks, camX, layer.at)
    // (and the Jogos musicais)
    const lessons = lessonsInView(view, layer.at.z)
    if (lessons.length) glLessons(layer.open(), lessons, camX, layer.at)
    if (fx.stains.length || fx.pieces.length || fx.bodies.length) glFloor(layer.open(), fx, camX, layer.at, visible, foeVisible)
    // (with nothing lying about to go over it, it waits: each batch laid on the canvas costs)
    const near = (o: { x: number; y: number }) => visible(o.x, o.y + 80, 320, 640)
    if (combat.headgear.pieces.length || combat.racks.some(r => near({ x: r.x, y: r.y ?? floorY })) || combat.chests.some(near) || combat.seats.some(near) || combat.pickups.some(near) || combat.thrown.some(near)) layer.paint()
  } else {
    drawFretboards(ctx, necks, camX)
    drawLessons(ctx, lessonsInView(view, ctx.getTransform().a), camX)
    drawStains(ctx, fx, camX, visible)
    drawPieces(ctx, fx, camX, visible)
    drawRemains(ctx, fx, camX, visible, foeVisible)
  }
  drawHeadgear(ctx, combat.headgear, camX, visible)
  combat.racks.forEach(r => {
    const x = X(r.x), groundY = r.y ?? floorY
    if (!visible(r.x, groundY) || !shows(r.room)) return
    if (r.showTable) {
      ctx.fillStyle = "#5b4630"; ctx.fillRect(x - 34, groundY - 52, 6, 52); ctx.fillRect(x + 28, groundY - 52, 6, 52)
      ctx.fillStyle = "#7a5f40"; ctx.fillRect(x - 38, groundY - 56, 76, 7)
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = "10px ui-monospace, monospace"; ctx.textAlign = "center"
    if (!r.hideName) ctx.fillText(tr(combat.item(r.item).name).toUpperCase(), x, groundY - 62)
    // waiting to put its item back: the time left, where the item appears (online, a follower shows no count: the
    // owner's browser puts the items back, and they arrive from it)
    const left = combat.shareRole === "follower" ? null : rackCountdown(r)
    if (left) { ctx.textBaseline = "top"; ctx.fillText(left, x, groundY - RACK_ITEM_START); ctx.textBaseline = "alphabetic" }
  })
  combat.chests.forEach(c => { if (visible(c.x, c.y + 40, 320, 520) && shows(c.room)) drawChest(ctx, c, X(c.x), t) })
  combat.seats.forEach(s => { if (!visible(s.x, s.y + 40, 320, 520)) return; if (s.kind === 'drumkit') drawDrumKit(ctx, s, X(s.x), p => combat.seatPulse(s, p)); else if (s.kind === 'grandpiano') drawGrandPiano(ctx, s, X(s.x)); else if (s.kind === 'clavemusicum') drawClavemusicum(ctx, s, X(s.x)); else drawHarp(ctx, s, X(s.x)) })
  const topLook = itemGlowLook(glow.amount)
  combat.pickups.forEach(p => {
    if (!visible(p.x, p.y + 40, 160, topLook ? topLook.beamH + 40 : 240) || !shows(p.room)) return
    const x = X(p.x), y = p.y - 14 - Math.sin(t * 3 + p.id) * 3
    // its glow by the nearest boneco
    let near: number | null = null
    if (topLook && glow.min < glow.amount) for (const b of glowFrom) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (near === null || d < near) near = d }
    const glowAmount = topLook ? itemGlowAt(glow, near) : 0, glowLook = itemGlowLook(glowAmount)
    // its column of light (behind it), breathing a little
    if (glowLook && !p.fly) drawItemBeam(ctx, x, p.y, glowLook, itemGlowColor(glow, p.owned.item), 0.92 + 0.08 * Math.sin(t * 2.2 + p.id * 1.7))
    // Piks: a bill fluttering in the air, or a pile lying still, thicker the more it is worth (./piks.ts)
    if (isPiks(p.owned.item)) {
      const mark = pickupMarks.get(p)
      ctx.save()
      if (mark) ctx.filter = `drop-shadow(2px 0 0 ${mark.c}) drop-shadow(-2px 0 0 ${mark.c}) drop-shadow(0 2px 0 ${mark.c}) drop-shadow(0 -2px 0 ${mark.c})`
      if (p.fly) drawPikFlying(ctx, p.fly, x, p.y - 12); else drawPikPile(ctx, p.owned.ammo, x, p.y)
      ctx.filter = "none"
      if (mark) { ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillStyle = mark.c; const ty = p.y - (p.fly ? 34 : pikPileHeight(p.owned.ammo) + 7); ctx.fillText(mark.t, x, ty); addTextTag(ctx, mark.by, mark.t, x + camX, ty) }
      ctx.restore()
      return
    }
    // a Gaiola stands on the floor with whoever is in it (its own image: ./cages.ts)
    const cage = p.owned.cage
    if (cage) {
      const mark = pickupMarks.get(p), top = p.y - (cageArt(p.owned.item).h - cageArt(p.owned.item).hang[1]) * CAGE_WORLD_SCALE
      ctx.save()
      if (mark) ctx.filter = `drop-shadow(2px 0 0 ${mark.c}) drop-shadow(-2px 0 0 ${mark.c}) drop-shadow(0 2px 0 ${mark.c}) drop-shadow(0 -2px 0 ${mark.c})`
      drawCageOnFloor(ctx, p.owned.item, cage, x, p.y)
      ctx.filter = "none"
      ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"
      if (mark) { ctx.fillStyle = mark.c; ctx.fillText(mark.t, x, top - 18); addTextTag(ctx, mark.by, mark.t, x + camX, top - 18) }
      ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillText(`${cage.souls.length}/${cage.cap}`, x, top - 5)
      ctx.restore()
      return
    }
    ctx.fillStyle = "rgba(123,223,242,0.18)"; ctx.beginPath(); ctx.ellipse(x, p.y - 2, 22, 5, 0, 0, Math.PI * 2); ctx.fill()
    ctx.save(); ctx.translate(x, y - 8)
    // the item grab would take: a blue outline and the key to press
    // blue: grab takes it; grey: grab swaps it in (no room for it) or, when she already carries one, equips hers
    const mark = pickupMarks.get(p)
    if (glowLook) drawItemOutline(ctx, p.owned.item, 64, 34, itemGlowColor(glow, p.owned.item), glowAmount)
    if (mark) {
      ctx.filter = `drop-shadow(2px 0 0 ${mark.c}) drop-shadow(-2px 0 0 ${mark.c}) drop-shadow(0 2px 0 ${mark.c}) drop-shadow(0 -2px 0 ${mark.c})`
      drawItem(ctx, p.owned.item, 64, 34); ctx.filter = "none"
      ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillStyle = mark.c; ctx.fillText(mark.t, 0, 30); addTextTag(ctx, mark.by, mark.t, x + camX, y + 22)
    } else drawItem(ctx, p.owned.item, 64, 34)
    ctx.restore()
  })
  combat.thrown.forEach(o => {
    if (thrownOverDome(o)) return
    if (!visible(o.x, o.y + 80) || (roomVisible && !roomVisible(o.room?.id))) return
    ctx.save(); ctx.translate(X(o.x), o.y); ctx.rotate(o.angle); drawItem(ctx, o.owned.item, 64, 34); ctx.restore()
  })
  combat.critters.forEach(c => {
    if (!visible(c.x, c.y + 60)) return
    if (layer && c.kind !== "bird") { glPerson(layer.open(), c, X(c.x), layer.at); return }
    layer?.under(X(c.x) - 80, c.y - 180, 160, 240)
    if (c.kind === "bird") drawBird(ctx, c, X(c.x)); else drawPerson(ctx, c, X(c.x))
  })
  if (combat.flights.length || combat.hooks.length || combat.cards.length) layer?.paint()
  drawFlights(ctx, combat, camX, view, domes ? f => !flightOverDome(f) : undefined)
  drawHooks(ctx, combat, camX, view)
  drawCards(ctx, combat, camX, view)
  const drawTarget = (ctx: Ctx, g: Combat["targets"][number], x: number) => {
    if (g.kind === "undead") { drawUndead(ctx, g, x, combat.music.beatPhase, combat.music.beat); return }
    if (g.kind === "alien" && lookSpecies(g.data)) { drawTempleAlien(ctx, g, x, combat.music.beatPhase, templeDraw.charges.get(g.id) ?? 0, combat.music.beat, nearestPoint({ x: g.x, y: g.y - g.h / 2 }, lookTargets)); return }
    if (g.kind === "alien") { drawAlien(ctx, g, x); return }
    if (g.kind === "button" && g.label === "gong") { if (templeDraw.temple) drawGong(ctx, g, x, templeDraw.temple); return }
    if (g.kind === "button" && (isEntityLabel(g.label) || g.label?.startsWith("firework:") || g.struck)) return
    if (g.kind === "button" && g.label === "reset") { if (templeDraw.temple) drawResetStone(ctx, g, x, templeDraw.temple); return }
    if (g.kind === "button" && g.label?.startsWith("gong:")) { const look = templeDraw.gongs.get(g.label); if (look) drawGongTotem(ctx, g, x, look); return }
    if (g.kind === "button" && (g.label === "jukebox" || g.label?.startsWith("jukebox:") || g.label?.startsWith("vitrola:"))) {
      // its song while it plays (on its own zone's beat), else its pick
      const st = templeDraw.stages?.playing.find(s => s.request?.device === g.label) ?? null, lib = templeDraw.library
      const picked = lib?.songs.find(x => x.id === (st ? st.song.id : pickOf(lib, g.label))) ?? null
      const clock = st?.clock ?? combat.music, ring = g.label === templeDraw.jukeLast ? templeDraw.jukeRing : 9, err = templeDraw.refused.get(g.label!)
      const color = st?.song.music.zone.color ?? picked?.music.zone.color ?? CAMPAIGN.color
      if (g.label!.startsWith("vitrola:")) drawVitrola(ctx, g, x, { playing: !!st, beatPhase: clock.beatPhase, beat: clock.beat, ring, err, color })
      else drawJukebox(ctx, g, x, { cover: coverCanvas(picked, 96, templeDraw.catalog ?? undefined), playing: !!st, color, beatPhase: clock.beatPhase, ring, err })
      return
    }
    if (g.kind === "zombie") { drawZombie(ctx, g, x); return }
    if (g.kind === "button") { drawButton(ctx, g, x, combat.buttonLocked(g)); return }
    drawDummy(ctx, g, x, t)
  }
  combat.targets.forEach(g => {
    if (foeVisible && hasPlace(g) && !foeVisible(g.room)) return
    if (!visible(g.x, g.y + 60, Math.max(320, g.w + 160), g.h + 240)) return
    if (g.struck || g.state === "converted" || (g.kind === "undead" && g.deadT > 0 && g.state !== "bird")) return
    const odd = g.kind !== "button" && (!!g.shock || combat.zoneEffectsAt(g.x, g.y - g.h / 2).xray)
    if (layer && !odd && g.kind === "zombie" && !g.flat) { glZombie(layer.open(), g, X(g.x), layer.at); return }
    if (layer && !odd && g.kind === "alien" && !lookSpecies(g.data)) { glAlien(layer.open(), g, X(g.x), layer.at); return }
    layer?.under(X(g.x) - Math.max(160, g.w / 2 + 80), g.y - g.h - 180, Math.max(320, g.w + 160), g.h + 240)
    // shocked by a lightning weapon: it shakes and blinks in x-ray
    if (g.shock && g.kind !== "button") drawShocked(ctx, g, X(g.x), t, (c, x) => drawTarget(c, g, x))
    // standing in a Zona with x-ray: always in x-ray
    else if (odd) drawXray(ctx, g, X(g.x), (c, x) => drawTarget(c, g, x))
    else drawTarget(ctx, g, X(g.x))
  })
  const football = footballInView(view)
  if (layer) {
    if (football.length) glFootball(layer.open(), football, camX, layer.at)
    if (fx.drops.length || fx.feathers.length) glFlying(layer.open(), fx, camX, layer.at, visible)
    // the Campo de força of the bass's notes (the ones over a dome are drawn with it, in front)
    for (const b of combat.bullets) if (hasField(b)) glForceField(layer.open(), b, X(fieldMiddle(b).x), layer.at, t)
    drawStickTaps(ctx, layer, combat.stickTaps, camX, view)
    // (from here on nothing opens the layer: its canvas may be the one on the page, and a new batch would wipe it)
    ctx = layer.finish()
  } else {
    drawFootball(ctx, football, camX)
    drawSpray(ctx, fx, camX, visible)
    drawFeathers(ctx, fx, camX, visible)
    drawStickTaps(ctx, null, combat.stickTaps, camX, view)
  }
  const pulse = Math.pow(1 - combat.music.beatPhase, 3)
  if (!layer) for (const b of combat.bullets) if (hasField(b)) drawForceField(ctx, b, X(fieldMiddle(b).x), t)
  combat.bullets.forEach(b => {
    if (bulletOverDome(b)) return
    if (roomVisible && !roomVisible(b.room?.id)) return
    if (b.hold) drawHoldTrail(ctx, b, X, t)
    if (!visible(b.x, b.y + 100, Math.max(200, b.size * 2 + 64))) return
    drawBulletSprite(ctx, b, X(b.x), pulse)
  })
  combat.tracers.forEach(tr => {
    if (tracerOverDome(tr)) return
    if (!intersectsView({ x: Math.min(tr.x1, tr.x2), y: Math.min(tr.y1, tr.y2), w: Math.abs(tr.x2 - tr.x1), h: Math.abs(tr.y2 - tr.y1) }, view, 8)) return
    ctx.strokeStyle = `rgba(255,245,200,${Math.min(1, tr.life * 10)})`; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(X(tr.x1), tr.y1); ctx.lineTo(X(tr.x2), tr.y2); ctx.stroke()
  })
  combat.booms.forEach(b => {
    if (boomOverDome(b)) return
    if (!intersectsView({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, view, 8)) return
    drawBoomSprite(ctx, b, X(b.x))
  })
  drawBolts(ctx, combat, camX, view, t, domes ? b => !boltOverDome(b) : undefined)
  combat.puffs.forEach(p => { if (!puffOverDome(p) && visible(p.x, p.y + 30, 60, 60)) drawPuff(ctx, X(p.x), p.y, p) })
  combat.sparks.forEach(s => { if (sparkOverDome(s) || !visible(s.x, s.y + s.size, s.size * 2, s.size * 2)) return; ctx.globalAlpha = Math.max(0, s.life / s.max); ctx.fillStyle = s.color; ctx.fillRect(X(s.x) - s.size / 2, s.y - s.size / 2, s.size, s.size) })
  ctx.globalAlpha = 1
  ctx.font = "bold 13px ui-monospace, monospace"; ctx.textAlign = "center"
  combat.texts.forEach(tx => {
    if (!visible(tx.x, tx.y + 40, tx.text.length * (tx.size ?? 13) + 32, 100)) return
    ctx.font = tx.size ? `bold ${tx.size}px ui-sans-serif, system-ui, sans-serif` : "bold 13px ui-monospace, monospace"
    ctx.globalAlpha = Math.min(1, tx.life * 2); ctx.fillStyle = "#000"; ctx.fillText(tx.text, X(tx.x) + 1, tx.y + 1); ctx.fillStyle = tx.color; ctx.fillText(tx.text, X(tx.x), tx.y)
  })
  ctx.globalAlpha = 1
  drawSkyFlash(ctx, combat, camX, view)
  // the tips of destroyed dummies, above everything
  combat.targets.forEach(g => { if (g.dummy && (g.dummy.tipT > 0 || visible(g.x, g.y, 400, g.h + 300))) drawDummyTip(ctx, g, X(g.x), t) })
  return ctx
}

function drawBulletSprite(ctx: Ctx, b: Combat["bullets"][number], x: number, pulse: number) {
  const len = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / len, uy = b.vy / len
  ctx.lineCap = "round"
  if (b.note) drawNote(ctx, b, x, pulse)
  else if (b.item === "grenade") {
    ctx.fillStyle = "#4b5320"; ctx.beginPath(); ctx.arc(x, b.y, b.size, 0, Math.PI * 2); ctx.fill()
    if (Math.sin(b.t * (6 + b.t * 10)) > 0) { ctx.fillStyle = "#ff6b5b"; ctx.beginPath(); ctx.arc(x, b.y - b.size, 2.5, 0, Math.PI * 2); ctx.fill() }
  } else if (b.item === "launcher") {
    ctx.strokeStyle = "rgba(255,170,80,0.8)"; ctx.lineWidth = b.size
    ctx.beginPath(); ctx.moveTo(x - ux * 30, b.y - uy * 30); ctx.lineTo(x - ux * 8, b.y - uy * 8); ctx.stroke()
    ctx.strokeStyle = "#d6453d"; ctx.lineWidth = b.size + 2
    ctx.beginPath(); ctx.moveTo(x - ux * 10, b.y - uy * 10); ctx.lineTo(x, b.y); ctx.stroke()
  } else if (b.item === "bow") {
    ctx.strokeStyle = "#c9a46a"; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x - ux * 30, b.y - uy * 30); ctx.lineTo(x, b.y); ctx.stroke()
    ctx.fillStyle = "#c9ced6"; ctx.beginPath(); ctx.moveTo(x + ux * 4, b.y + uy * 4); ctx.lineTo(x - ux * 4 - uy * 4, b.y - uy * 4 + ux * 4); ctx.lineTo(x - ux * 4 + uy * 4, b.y - uy * 4 - ux * 4); ctx.fill()
  } else {
    ctx.strokeStyle = "rgba(255,230,140,0.9)"; ctx.lineWidth = b.size
    ctx.beginPath(); ctx.moveTo(x - ux * 14, b.y - uy * 14); ctx.lineTo(x, b.y); ctx.stroke()
  }
}

function drawBoomSprite(ctx: Ctx, b: Combat["booms"][number], x: number) {
  if (b.color) {
    const k = 1 - b.life / 0.5
    ctx.lineWidth = 3
    ;[1, 0.7, 0.4].forEach((f, i) => { ctx.strokeStyle = b.color!; ctx.globalAlpha = (1 - k) * (0.9 - i * 0.25); ctx.beginPath(); ctx.arc(x, b.y, b.r * f * (0.2 + 0.8 * k), 0, Math.PI * 2); ctx.stroke() })
    ctx.globalAlpha = 1
    return
  }
  const k = 1 - b.life / 0.35
  ctx.fillStyle = `rgba(255,170,70,${0.45 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, b.y, b.r * (0.3 + 0.7 * k), 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = `rgba(255,240,200,${0.8 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, b.y, b.r * k, 0, Math.PI * 2); ctx.stroke()
}

/** Whether any outside projectile or combat effect currently overlaps a closed dome's front shell in this view. */
export function hasFrontProjectiles(combat: Combat, view: ViewRect, closedDomes: readonly DomeRect[]): boolean {
  if (!closedDomes.length) return false
  const visible = (x: number, y: number, w = 160, h = 240) => intersectsView({ x: x - w / 2, y: y - h, w, h }, view, 32)
  if (combat.bullets.some(b => !b.room && (!!b.hold || noteOverlapsDomes(b, closedDomes)))) return true
  if (combat.thrown.some(o => !o.room && pointOverlapsDomes(o.x, o.y, closedDomes, 48) && visible(o.x, o.y + 80))) return true
  if (combat.flights.some(f => pointOverlapsDomes(f.x, f.y, closedDomes, 64) && intersectsView({ x: f.x - 60, y: f.y - 60, w: 120, h: 120 }, view, 40))) return true
  if (combat.tracers.some(tr => boxOverlapsDomes(tr.x1, tr.y1, tr.x2, tr.y2, closedDomes, 8))) return true
  if (combat.booms.some(b => boxOverlapsDomes(b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r, closedDomes, 4))) return true
  if (combat.bolts.some(b => b.t >= 0 && boxOverlapsDomes(b.x1, b.y1, b.x2, b.y2, closedDomes, 16))) return true
  if (combat.puffs.some(p => pointOverlapsDomes(p.x, p.y, closedDomes, 36) && visible(p.x, p.y + 30, 60, 60))) return true
  if (combat.sparks.some(s => pointOverlapsDomes(s.x, s.y, closedDomes, 24) && visible(s.x, s.y + s.size, s.size * 2, s.size * 2))) return true
  return false
}

/** Draws outside projectiles & effects overlapping a closed dome on the front canvas so `DomeFronts` never hides them. */
export function drawFrontProjectiles(
  ctx: Ctx,
  combat: Combat,
  camX: number,
  view: ViewRect,
  closedDomes: readonly DomeRect[],
  roomVisible?: typeof houseRoomsStore.shows,
) {
  if (!closedDomes.length) return
  const visible = (x: number, y: number, w = 160, h = 240) => intersectsView({ x: x - w / 2, y: y - h, w, h }, view, 32)
  const X = (x: number) => x - camX
  const t = performance.now() / 1000
  const pulse = Math.pow(1 - combat.music.beatPhase, 3)

  combat.thrown.forEach(o => {
    if (o.room || !pointOverlapsDomes(o.x, o.y, closedDomes, 48)) return
    if (!visible(o.x, o.y + 80) || (roomVisible && !roomVisible(undefined))) return
    ctx.save(); ctx.translate(X(o.x), o.y); ctx.rotate(o.angle); drawItem(ctx, o.owned.item, 64, 34); ctx.restore()
  })
  drawFlights(ctx, combat, camX, view, f => pointOverlapsDomes(f.x, f.y, closedDomes, 64))
  combat.bullets.forEach(b => {
    if (b.room || (!b.hold && !noteOverlapsDomes(b, closedDomes))) return
    if (roomVisible && !roomVisible(undefined)) return
    if (b.field) drawForceField(ctx, b, X(fieldMiddle(b).x), t)
    if (b.hold) drawHoldTrail(ctx, b, X, t)
    if (!visible(b.x, b.y + 100, Math.max(200, b.size * 2 + 64))) return
    drawBulletSprite(ctx, b, X(b.x), pulse)
  })
  combat.tracers.forEach(tr => {
    if (!boxOverlapsDomes(tr.x1, tr.y1, tr.x2, tr.y2, closedDomes, 8)) return
    if (!intersectsView({ x: Math.min(tr.x1, tr.x2), y: Math.min(tr.y1, tr.y2), w: Math.abs(tr.x2 - tr.x1), h: Math.abs(tr.y2 - tr.y1) }, view, 8)) return
    ctx.strokeStyle = `rgba(255,245,200,${Math.min(1, tr.life * 10)})`; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(X(tr.x1), tr.y1); ctx.lineTo(X(tr.x2), tr.y2); ctx.stroke()
  })
  combat.booms.forEach(b => {
    if (!boxOverlapsDomes(b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r, closedDomes, 4)) return
    if (!intersectsView({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, view, 8)) return
    drawBoomSprite(ctx, b, X(b.x))
  })
  drawBolts(ctx, combat, camX, view, t, b => boxOverlapsDomes(b.x1, b.y1, b.x2, b.y2, closedDomes, 16))
  combat.puffs.forEach(p => { if (pointOverlapsDomes(p.x, p.y, closedDomes, 36) && visible(p.x, p.y + 30, 60, 60)) drawPuff(ctx, X(p.x), p.y, p) })
  combat.sparks.forEach(s => { if (!pointOverlapsDomes(s.x, s.y, closedDomes, 24) || !visible(s.x, s.y + s.size, s.size * 2, s.size * 2)) return; ctx.globalAlpha = Math.max(0, s.life / s.max); ctx.fillStyle = s.color; ctx.fillRect(X(s.x) - s.size / 2, s.y - s.size / 2, s.size, s.size) })
  ctx.globalAlpha = 1
}
