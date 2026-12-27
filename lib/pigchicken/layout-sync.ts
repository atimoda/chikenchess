// Keeps the game's own things (training dummies, item racks, loose items, horde buttons, Gongos, Jukeboxes, Vitrolas and Baús) in step with
// the Pátio's layout: adds the new ones, moves and resizes the ones that changed, removes the deleted ones. A loose item
// (Item solto) puts its item in the world once; taken, it does not come back until the Pátio opens again (reset). A
// rack deleted in the editor becomes a loose item with the same id, which keeps the item already there (and back). A dummy keeps its life
// and stage while it is moved; a new total life keeps the share it had. Things past a narrow world's end (the Vila's
// last scene) wait out of the world and come back when the world is made wider. A rack, a loose item or a Baú placed
// inside a house (its middle in the house's room, lib/pigchicken/house-rooms.ts) belongs to that room: its items lie
// in there.
import { cageCap } from './cages'
import { entitySource } from './entity'
import type { Chest, Combat, Target } from './combat'
import { isFixedKind, type Seat } from './fixed-instruments'
import { isPiks } from './items'
import { DUMMY_DEFAULTS } from './dummies'
import { elementBounds, isSpawnButton, worldEnd, type LayoutElement } from './layout'
import { elementRoom, houseRooms } from './house-rooms'
import { rackRefillLimit, rackRespawnDelay } from './racks'
import { pressRules, withPressRules } from './button-limit'
import { cleanAlienHorde } from './horde-aliens'
import { switchRules, withSwitchRules } from './horde-switch'
import { buttonNeed } from './button-chain'

type Rack = Combat['racks'][number]
const AWAY = -1e6
// a Gongo, a Jukebox or a Vitrola is a button the game draws: its label says which element it is; the box is where a
// strike counts (the gong's disc and frame, the jukebox's cabinet, the vitrola's case and horn) and y is where the
// art's ground sits above it
const DEVICES = {
  gong: { w: 130, h: 150, lift: 40 },
  jukebox: { w: 112, h: 214, lift: 4 },
  vitrola: { w: 130, h: 180, lift: 4 },
  resetstone: { w: 80, h: 110, lift: 4 },
  miracao: { w: 130, h: 240, lift: 0 },
  firework: { w: 46, h: 64, lift: 0 },
} as const
export type DeviceKind = 'gong' | 'jukebox' | 'vitrola'
export const deviceLabel = (kind: DeviceKind, id: string) => `${kind}:${id}`
export const fireworkLabel = (id: string) => `firework:${id}`
export { isSequencerLabel } from './gong'
// the label of a Gongo, a Jukebox, a Vitrola or a Recomeçar stone: the Gongo do Templo and the stone answer to the
// temple's own labels ("gong", "reset"), the others to their element
const labelOf = (el: LayoutElement) => el.kind === 'firework' ? fireworkLabel(el.id) : el.kind === 'miracao' ? entitySource(el.id) : el.kind === 'resetstone' ? 'reset' : el.kind === 'gong' && el.params.gong?.temple ? 'gong' : deviceLabel(el.kind === 'gong' ? 'gong' : el.kind === 'vitrola' ? 'vitrola' : 'jukebox', el.id)

export function createLayoutSync(combat: Combat) {
  const targets = new Map<string, Target>()
  const racks = new Map<string, Rack>()
  const lastParams = new Map<string, string>()
  // the Baús: an open one stays open while it is moved or its params change (its new loot comes the next time)
  const chests = new Map<string, Chest>()
  // the fixed instruments (the Harpa): whoever sits at one stays there while it is moved
  const seats = new Map<string, Seat>()
  // each loose item's pickup in the world (undefined once taken) and where it was put
  const looses = new Map<string, { pickupId?: number; x: number; y: number; item: string; room?: string }>()
  const activePickup = (id: number | undefined) => (id === undefined ? undefined : combat.pickups.find(p => p.id === id))
  // a Gaiola waiting in the world takes the limit its place gives it (none: its model's); the souls in it stay
  const setCageLimit = (p: ReturnType<typeof activePickup>, limit: number | undefined) => { const c = p?.owned.cage; if (p && c) c.cap = cageCap(limit, combat.item(p.owned.item).cageSouls) }
  // what its place gives the item: a Gaiola its limit of souls, a bolo de Piks its value
  const capOf = (el: LayoutElement) => isPiks(el.params.item!) ? el.params.piks : el.params.cageSouls
  // a bolo de Piks waiting in the world takes the value its place gives it when that value changes (what fell on it and
  // joined it stays otherwise)
  const piksGiven = new Map<string, number>()
  const setPiks = (p: ReturnType<typeof activePickup>, el: LayoutElement) => {
    if (!isPiks(el.params.item!) || !el.params.piks || piksGiven.get(el.id) === el.params.piks) return
    piksGiven.set(el.id, el.params.piks)
    if (p && isPiks(p.owned.item)) p.owned.ammo = el.params.piks
  }
  const dropPickup = (id: number | undefined) => { const p = activePickup(id); if (p) combat.pickups.splice(combat.pickups.indexOf(p), 1) }

  function sync(elements: LayoutElement[], screens: number) {
    const end = worldEnd(screens)
    const seen = new Set<string>()
    const rooms = houseRooms(elements.filter(el => el.depth || el.x + el.w / 2 < end))
    for (const el of elements) {
      if (el.kind !== 'dummy' && el.kind !== 'rack' && el.kind !== 'loose' && el.kind !== 'button' && el.kind !== 'gong' && el.kind !== 'jukebox' && el.kind !== 'vitrola' && el.kind !== 'resetstone' && el.kind !== 'miracao' && el.kind !== 'firework' && el.kind !== 'chest' && !isFixedKind(el.kind)) continue
      seen.add(el.id)
      // a turned Alvo de treino stands in the box around it: that box is what its hits meet
      const turned = el.kind === 'dummy' && el.rot ? elementBounds(el) : null
      const cx = el.x + el.w / 2, bottom = turned ? turned.y + turned.h : el.y + el.h
      const inside = cx < end
      const room = elementRoom(rooms, el) ?? undefined
      if (isFixedKind(el.kind)) {
        const face = el.params.flip ? -1 : 1
        let s = seats.get(el.id)
        if (!s) { s = combat.addSeat(el.id, el.kind, inside ? cx : AWAY, bottom, face); seats.set(el.id, s) }
        s.x = inside ? cx : AWAY; s.y = bottom; s.face = face
        continue
      }
      if (el.kind === 'chest') {
        const params = el.params.chest!
        let c = chests.get(el.id)
        if (!c) { c = combat.addChest(el.id, inside ? cx : AWAY, bottom, params); chests.set(el.id, c) }
        c.x = inside ? cx : AWAY; c.y = bottom; c.params = params; c.room = room; c.need = buttonNeed(el, elements)
        continue
      }
      if (el.kind === 'loose') {
        const item = el.params.item!
        const x = inside ? cx : AWAY, y = bottom - el.h / 2
        let l = looses.get(el.id)
        // the rack it was: its item stays (a rack with the same id and item)
        const was = racks.get(el.id)
        if (!l && was) {
          const kept = was.item === item ? activePickup(was.pickupId) : undefined
          combat.racks.splice(combat.racks.indexOf(was), 1); racks.delete(el.id)
          if (kept) { l = { pickupId: kept.id, x, y, item, room: kept.room }; looses.set(el.id, l) }
        }
        if (!l || l.item !== item) {
          if (l) dropPickup(l.pickupId)
          l = { pickupId: combat.addPickup(x, item, y, capOf(el), room), x, y, item, room }
          looses.set(el.id, l)
        } else if (l.x !== x || l.y !== y || l.room !== room) {
          const p = activePickup(l.pickupId)
          if (p) { p.x = x; p.y = y; p.vy = 0; p.resting = false; if (room) p.room = room; else delete p.room }
          l.x = x; l.y = y; l.room = room
        }
        setCageLimit(activePickup(l.pickupId), el.params.cageSouls); setPiks(activePickup(l.pickupId), el)
        continue
      }
      if (el.kind === 'rack') {
        let r = racks.get(el.id)
        const item = el.params.item!
        if (!r || r.item !== item) {
          if (r) combat.racks.splice(combat.racks.indexOf(r), 1)
          combat.addRack(cx, item, bottom, el.params.respawnDelay, capOf(el), el.params.refillLimit, el.params.showTable)
          r = combat.racks[combat.racks.length - 1]
          racks.set(el.id, r)
          // the loose item it was (undone delete): it holds that item again
          const was = looses.get(el.id)
          if (was) {
            const kept = was.item === item ? activePickup(was.pickupId) : undefined
            if (kept) { r.pickupId = kept.id; r.given = 1; r.spawnX = cx; r.spawnY = bottom } else dropPickup(was.pickupId)
            looses.delete(el.id)
          }
        }
        r.x = inside ? cx : AWAY; r.y = bottom; r.room = room
        r.respawnDelay = rackRespawnDelay(item, el.params.respawnDelay)
        r.refillLimit = rackRefillLimit(el.params.refillLimit)
        r.showTable = !!el.params.showTable; r.hideName = el.params.hideName
        // a Gaiola's limit here: the next ones come with it, and the one waiting takes it now
        r.cageSouls = capOf(el); setCageLimit(activePickup(r.pickupId), el.params.cageSouls); setPiks(activePickup(r.pickupId), el)
        continue
      }
      let t = targets.get(el.id)
      if (el.kind === 'gong' || el.kind === 'jukebox' || el.kind === 'vitrola' || el.kind === 'resetstone' || el.kind === 'miracao' || el.kind === 'firework') {
        const dev = DEVICES[el.kind]
        if (!t) { combat.addButton(cx, bottom - dev.lift, labelOf(el), dev.w, dev.h); t = combat.targets[combat.targets.length - 1]; targets.set(el.id, t) }
        t.w = dev.w; t.h = dev.h; t.y = bottom - dev.lift; t.label = labelOf(el)
        t.room = room
        const x = inside ? cx : AWAY
        if (t.home !== x) { t.x = t.home = x; t.vx = 0 }
        continue
      }
      if (el.kind === 'button') {
        if (!t) { combat.addButton(cx, bottom, el.params.action!, el.w, el.h); t = combat.targets[combat.targets.length - 1]; targets.set(el.id, t) }
        t.label = el.params.action
        t.key = el.id
        // locked until its mission with another button is done
        t.need = buttonNeed(el, elements)
        // the Aliens button's limit (the others press as before)
        // in Modo switch (Aliens and Zumbis): on or off by a melee hit, no limit of presses
        const sw = !!el.params.hordeSwitch && isSpawnButton(el.params.action)
        t.hordeSwitch = sw ? withSwitchRules(t.hordeSwitch, switchRules(el.params)) : undefined
        t.press = el.params.action === 'aliens' && !sw ? withPressRules(t.press, pressRules(el.params)) : undefined
        t.hordeAliens = el.params.action === 'aliens' ? cleanAlienHorde(el.params.alienHorde) : undefined
      } else {
        const params = { message: el.params.message ?? '', maxHp: el.params.maxHp ?? DUMMY_DEFAULTS.maxHp }
        const key = JSON.stringify(params)
        if (!t) {
          const id = combat.addTarget(cx, bottom, params)
          t = combat.targets.find(g => g.id === id)!
          targets.set(el.id, t)
        } else if (lastParams.get(el.id) !== key) combat.setDummyParams(t.id, params)
        lastParams.set(el.id, key)
        // (the same in every browser of an online lobby)
        if (t.dummy) t.dummy.key = el.id
      }
      t.w = turned ? turned.w : el.w; t.h = turned ? turned.h : el.h; t.y = bottom
      t.room = room
      t.tilt = turned ? { rot: el.rot, w: el.w, h: el.h } : undefined
      const x = inside ? cx : AWAY
      // moved (or the world changed): it goes there now
      if (t.home !== x) { t.x = t.home = x; t.vx = 0 }
    }
    for (const [id, t] of targets) if (!seen.has(id)) { const i = combat.targets.indexOf(t); if (i >= 0) combat.targets.splice(i, 1); targets.delete(id); lastParams.delete(id) }
    for (const [id, r] of racks) if (!seen.has(id)) { const i = combat.racks.indexOf(r); if (i >= 0) combat.racks.splice(i, 1); racks.delete(id) }
    for (const [id, l] of looses) if (!seen.has(id)) { dropPickup(l.pickupId); looses.delete(id) }
    for (const [id, c] of chests) if (!seen.has(id)) { const i = combat.chests.indexOf(c); if (i >= 0) combat.chests.splice(i, 1); chests.delete(id) }
    for (const [id, s] of seats) if (!seen.has(id)) { const i = combat.seats.indexOf(s); if (i >= 0) combat.seats.splice(i, 1); seats.delete(id) }
  }

  // another Pátio opened: everything of the last one leaves (its dummies, racks, buttons, Baús and every item lying in the
  // world, its racks' and the ones dropped there), so the next sync builds the new one from its layout alone
  function reset() {
    for (const t of targets.values()) { const i = combat.targets.indexOf(t); if (i >= 0) combat.targets.splice(i, 1) }
    for (const r of racks.values()) { const i = combat.racks.indexOf(r); if (i >= 0) combat.racks.splice(i, 1) }
    for (const c of chests.values()) { const i = combat.chests.indexOf(c); if (i >= 0) combat.chests.splice(i, 1) }
    for (const s of seats.values()) { const i = combat.seats.indexOf(s); if (i >= 0) combat.seats.splice(i, 1) }
    targets.clear(); racks.clear(); looses.clear(); chests.clear(); seats.clear(); lastParams.clear()
    combat.pickups.length = 0
    combat.chain.reset()
  }

  return { sync, reset, owns: (o: object) => [...targets.values()].includes(o as Target) || [...racks.values()].includes(o as Rack) }
}
