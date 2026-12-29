// The online Pátio's shared world on this browser: decides whether it simulates the enemies (it owns the lobby) or
// mirrors the owner's, and moves enemies, hits, spawns and shots through the game server (lib/chicken/online-room.ts).
// The rules and the data are in lib/pigchicken/net-world.ts. It also sends the souls this browser's players let out,
// shows the other browsers', and passes on what a Passaguá asks of another browser and what that browser gives
// (lib/pigchicken/net-souls.ts), and the Baús opened in each browser (lib/pigchicken/net-chests.ts), and it gives the round of the Grade de blocos its part
// (lib/pigchicken/net-mine-sync.ts). ParquinhoPlay calls frame() once a frame, before the combat's step.
import { getNetState, netCan, onNetWorld, remoteChicken, sendNetCages, sendNetChests, sendNetFoes, sendNetGive, sendNetHits, sendNetHouses, sendNetMine, sendNetShare, sendNetShots, sendNetSouls, sendNetSpawn, sendNetTake, type NetWorldMsg } from '../chicken/online-room'
import { stateName } from '../chicken/net-protocol'
import type { Combat, NetBody, ShotRoom } from './combat'
import { cleanNetHouses } from './house-rooms'
import { clearNetHouseRooms, houseRoomsStore, setNetHouseRooms } from './house-rooms-store'
import { DEFAULT_ITEMS } from './items'
import { cleanHit, cleanShot, cleanSpawn, exportFoes, importFoes, newFoeCache, type NetFormation, type NetHit, type NetShot, type NetSpawn } from './net-world'
import { cleanGive, cleanTake, exportSouls, takeOwner } from './net-souls'
import { applyNetChests, cleanNetChests, exportOpenChests } from './net-chests'
import { cleanNetCages, exportCages, importCages, stepCageMirror, type CageMirror } from './cages'
import { CAGE_IDS } from './items'
import { createNetMineSync } from './net-mine-sync'
import { cleanAct, isActKind, netActStore, type NetAct } from './net-acts'
import { cleanDrops, cleanGives, cleanIds, cleanItems, dropOut, exportItems, ownedIn, ownedOut, type NetOwned } from './net-items'
import { receiveWeatherNet, setWeatherRole, weatherNetOut } from './weather-live'
import { cleanDummies, type NetShareMsg } from './net-share'
import { cleanStageAct, netStageStore, STAGE_ACT_MS, type NetStageAct } from './net-stages'
import { chessNetOut, receiveChessNet, setChessRole } from './chess-table-store'
import { goldNetOut, receiveGoldNet, setGoldRole } from './gold-bird-store'
import { footballNetOut, receiveFootballNet, setFootballRole } from './football-store'
import { fretboardNetOut, receiveFretboardNet, setFretboardRole } from './fretboard-store'
import { lessonNetOut, receiveLessonNet, setLessonRole } from './lesson-store'
import { receiveTractorNet, setTractorRole, tractorNetOut } from './tractor-store'
import { playgroundNetOut, receivePlaygroundNet, setPlaygroundRole } from './playground-store'
import { matchNetOut, receiveMatchNet, setMatchRole } from './soul-match-store'

const FOES_MS = 100 // the owner's enemies: 10 times a second
const FULL_MS = 2000 // and everything about them (also right after someone joins)
const OUT_MS = 50 // shots and hits leave in batches, 20 times a second
const BATCH = 32
// of each batch, at most this many are the players' acts (lib/pigchicken/net-acts.ts: pecks, blows, the violin)
const ACTS_MAX = 16

export type NetRole = 'off' | 'owner' | 'follower'

const NO_CAGES: readonly CageMirror[] = []
const NET_SLOTS = 4

// localPlayers: this browser's players in their slots' order ('p1' first), as the combat knows them
// shotRoom: the room of a house a shot of another browser begins in ('hidden': inside a house closed on this screen)
// stageActs: the fases de notas this browser's players play, as the others draw them (lib/pigchicken/net-stages.ts)
export function createNetWorldSync(combat: Combat, localPlayers: () => string[] = () => ['p1'], opts: { shotRoom?: (pid: number, x: number, y: number) => ShotRoom | 'hidden' | null; stageActs?: () => NetStageAct[] } = {}) {
  let role: NetRole = 'off'
  const inbox: NetWorldMsg[] = []
  const off = onNetWorld(m => { inbox.push(m); if (inbox.length > 300) inbox.shift() })
  let cache = newFoeCache()
  const formations = new Map<number, NetFormation>()
  const hitsOut: NetHit[] = []
  let lastFoes = 0, lastFull = 0, lastOut = 0, othersKey = '', sentEmpty = true
  // the souls this browser flies: the ones the others already know, and when they were last sent (and all of them)
  const soulsTold = new Set<number>()
  let lastSouls = 0, lastSoulsFull = 0, soulsKey = '', soulsEmpty = true
  // the Baús: when the owner last sent the open ones (and to whom), and the ones opened here a moment ago (the owner's
  // list may not have them yet)
  let lastChests = 0, chestsKey = ''
  const openedHere = new Map<string, number>()
  const CHEST_NEWS_MS = 3000
  // the Gaiolas: what the other browsers' chickens carry (by pid and slot), as counters; what this browser last said
  // of its own, and when
  const cageMirrors = new Map<string, CageMirror[]>()
  let cagesKey = '', lastCages = 0, lastFrame = 0
  const CAGES_MS = 250
  // the round of the Grade de blocos: the owner's, mirrored by the others (only through a server that relays it)
  const mine = createNetMineSync({ locals: localPlayers, send: sendNetMine })
  // the houses: the browsers that said one of their players is inside one; what this browser last said of its own
  const housePids = new Set<number>()
  let housesKey = '', lastHouses = 0
  // what lies in the owner's world (lib/pigchicken/net-share.ts): what the owner last said of its items and dummies
  let itemsKey = '', dummiesKey = '', lastShare = 0, lastShareFull = 0, shareOthers = ''
  let lastStages = 0
  // the Mesas de chickenchess (lib/pigchicken/chess-table-store.ts): when they last went out, and to whom
  let lastChess = 0, lastChessFull = 0, chessOthers = ''
  // the Beija-flores-dourados (lib/pigchicken/gold-bird-store.ts): when the owner last said where they are
  let lastGold = 0
  // the horde buttons in a chain: what this browser last said was done, to whom and when
  let chainSaid = 0, chainOthers = '', lastChain = 0, lastChainFull = 0

  function become(next: NetRole) {
    if (next === 'follower') { combat.yieldShared(); combat.setNetFollower(h => { if (hitsOut.length < 256) hitsOut.push(h) }) }
    else { combat.setNetFollower(null); combat.adoptMirrors() }
    combat.setNetOn(next !== 'off')
    role = next
    inbox.length = 0; hitsOut.length = 0; formations.clear()
    cache = newFoeCache(); lastFull = 0; sentEmpty = true
    soulsTold.clear(); lastSoulsFull = 0; soulsEmpty = true
    lastChests = 0; chestsKey = ''; openedHere.clear()
    cageMirrors.clear(); cagesKey = ''; lastCages = 0
    combat.setNetSeated([])
    housePids.clear(); clearNetHouseRooms(); housesKey = ''; lastHouses = 0
    netActStore.clear()
    itemsKey = ''; dummiesKey = ''; lastShareFull = 0; shareOthers = ''
    netStageStore.clear()
    lastChessFull = 0; chessOthers = ''
    chainSaid = 0; chainOthers = ''; lastChainFull = 0
  }

  return {
    get role() { return role },
    get follower() { return role === 'follower' },
    /** asks the owner for a horde or a training enemy (only a follower needs to) */
    requestSpawn(spawn: NetSpawn) { sendNetSpawn(spawn) },
    /** the Gaiolas another browser's chicken carries, as counters (none: it has none, or its browser never said) */
    cagesOf(pid: number, slot: number): readonly CageMirror[] { return cageMirrors.get(`${pid}:${slot}`) ?? NO_CAGES },
    /** once a frame: returns the spawns other browsers asked of this one (only while it owns the lobby) */
    frame(now: number): NetSpawn[] {
      const s = getNetState()
      const online = s.status === 'online' && !!s.info && s.myPid !== null
      const next: NetRole = !online ? 'off' : s.info!.ownerPid === s.myPid ? 'owner' : 'follower'
      if (next !== role) become(next)
      // the Mesas de chickenchess: decided by the owner, only through a server that relays it (else each browser its own)
      setChessRole(role === 'off' || !netCan('share') ? 'local' : role, role === 'off' ? -1 : s.myPid!)
      // the Beija-flores-dourados: flown by the owner, the same way
      setGoldRole(role === 'off' || !netCan('share') ? 'local' : role)
      // the Tratores: moved by the owner (and by the browser whose player drives one), the same way
      setTractorRole(role === 'off' || !netCan('share') ? 'local' : role, role === 'off' ? -1 : s.myPid!)
      // the Bolas de futebol and the Quadras' scores: decided by the owner, the same way
      setFootballRole(role === 'off' || !netCan('share') ? 'local' : role)
      setFretboardRole(role === 'off' || !netCan('share') ? 'local' : role)
      setLessonRole(role === 'off' || !netCan('share') ? 'local' : role)
      // the Parquinho toys (swings and seesaws): simulated by the owner (or seated follower per swing seat)
      setPlaygroundRole(role === 'off' || !netCan('share') ? 'local' : role, role === 'off' ? -1 : s.myPid!)
      // the Pátio's match: decided by the owner, the same way
      setMatchRole(role === 'off' || !netCan('share') ? 'local' : role, role === 'off' ? -1 : s.myPid!)
      // the tests of natural events: the owner keeps them, the same way
      setWeatherRole(role === 'off' || !netCan('share') ? 'local' : role)
      if (role === 'off') { mine.become('off', -1); return [] }
      const others = s.info!.players.filter(p => p.pid !== s.myPid)
      mine.become(netCan('mine') ? role : 'off', s.myPid!)

      // the other browsers' chickens: the zombies go for the nearest one; the ones sitting at a fixed instrument (the
      // Harpa) hold its seat here too (two that sat at the same time: the browser that comes first keeps it)
      const bodies: NetBody[] = [], sitting: { x: number; y: number; first: boolean }[] = []
      for (const p of others) for (let slot = 0; slot < p.chickens; slot++) {
        const c = remoteChicken(p.pid, slot, now)
        if (!c) continue
        // (slot, souls: whose Gaiolas a hunter of this browser's may go for, lib/pigchicken/soul-acts.ts)
        bodies.push({ x: c.x, y: c.y, pid: p.pid, slot, souls: cageMirrors.get(`${p.pid}:${slot}`)?.reduce((n, k) => n + k.n, 0) ?? 0, room: houseRoomsStore.netRoom(p.pid, slot) })
        if (stateName(c.state) === 'seat') sitting.push({ x: c.x, y: c.y, first: p.pid < s.myPid! })
      }
      combat.setNetBodies(bodies)
      combat.setNetSeated(sitting)

      // souls can only be asked of the others through a server that relays it
      combat.setNetAsks(netCan('souls'))
      // the items on the floor and the dummies are the owner's only through a server that relays them
      combat.setShareRole(netCan('share') ? role : 'off')

      // ---------- in ----------
      const spawns: NetSpawn[] = []
      for (const m of inbox.splice(0)) {
        if (m.type === 'foes') {
          // an undead bird this browser just asked the owner for stays out of sight until the answer has had time
          if (role === 'follower' && m.foes && Array.isArray(m.foes.l)) importFoes(combat.targets, { ...m.foes, l: m.foes.l.filter(e => !combat.netFoeTaken(e?.[0])) }, formations, combat.netChange)
        }
        else if (m.type === 'souls') { if (others.some(p => p.pid === m.pid)) combat.importNetSouls(m.pid, m.list) }
        else if (m.type === 'take') {
          // a soul this browser flies, one of its chicks, or (the owner) one of its undead birds: it goes to whoever
          // asked first
          const c = cleanTake(m.take)
          const who = c && (c.k !== 'f' || role === 'owner') && others.some(p => p.pid === m.pid) ? combat.giveNetTake(c, s.myPid!, localPlayers()) : null
          if (c && who) sendNetGive(m.pid, { ...c, soul: who })
        }
        // only from the browser that had it: the one in the soul's or the chick's id, or the lobby's owner for its
        // undead birds
        else if (m.type === 'give') { const c = cleanGive(m.give); if (c && m.pid === (c.k === 'f' ? s.info!.ownerPid : takeOwner(c.id))) combat.applyNetGive(c) }
        else if (m.type === 'hits') { if (role === 'owner') for (const h of m.list.slice(0, 64)) { const c = cleanHit(h); if (c) combat.applyNetHit(c) } }
        else if (m.type === 'spawn') { if (role === 'owner') { const c = cleanSpawn(m.spawn); if (c) spawns.push(c) } }
        else if (m.type === 'chests') {
          const c = cleanNetChests(m.chests)
          if (c && others.some(p => p.pid === m.pid)) applyNetChests(combat, c, m.pid === s.info!.ownerPid, id => now - (openedHere.get(id) ?? -Infinity) < CHEST_NEWS_MS)
        }
        else if (m.type === 'mine') { if (others.some(p => p.pid === m.pid)) mine.receive(m.pid, m.mine, s.info!.ownerPid ?? -1) }
        else if (m.type === 'cages') {
          const c = others.some(p => p.pid === m.pid) ? cleanNetCages(m.list, CAGE_IDS) : null
          if (c) for (let slot = 0; slot < NET_SLOTS; slot++) {
            const key = `${m.pid}:${slot}`, next = c[slot]
            if (next?.length) cageMirrors.set(key, importCages(cageMirrors.get(key), next)); else cageMirrors.delete(key)
          }
        }
        else if (m.type === 'houses') {
          const c = others.some(p => p.pid === m.pid) ? cleanNetHouses(m.list) : null
          if (c) { housePids.add(m.pid); setNetHouseRooms(m.pid, c) }
        }
        else if (m.type === 'share') {
          const sh = m.share as NetShareMsg | null
          if (!sh || typeof sh !== 'object' || !others.some(p => p.pid === m.pid)) continue
          if (sh.bc) combat.chain.join(sh.bc)
          if (sh.ct) receiveChessNet(m.pid, sh.ct, m.pid === s.info!.ownerPid)
          if (sh.gb) receiveGoldNet(sh.gb, m.pid === s.info!.ownerPid)
          if (sh.tr) receiveTractorNet(m.pid, sh.tr, m.pid === s.info!.ownerPid)
          if (sh.fb) receiveFootballNet(sh.fb, m.pid === s.info!.ownerPid)
          if (sh.gt) receiveFretboardNet(sh.gt, m.pid === s.info!.ownerPid)
          if (sh.lg) receiveLessonNet(sh.lg, m.pid === s.info!.ownerPid)
          if (sh.pg) receivePlaygroundNet(m.pid, sh.pg, m.pid === s.info!.ownerPid)
          if (sh.we) receiveWeatherNet(sh.we, m.pid === s.info!.ownerPid)
          if (sh.sm) receiveMatchNet(m.pid, sh.sm, m.pid === s.info!.ownerPid)
          if (role === 'follower' && m.pid === s.info!.ownerPid) {
            // the owner's items and dummies; the items it gave this browser's players, the ones already gone
            if (sh.items?.l) combat.importNetItems(cleanItems(sh.items.l, DEFAULT_ITEMS))
            for (const [id, raw] of cleanGives(sh.items?.g)) { const o = ownedIn(raw, DEFAULT_ITEMS, combat.nextNetId); if (o) combat.takeNetItem(id, o) }
            for (const id of cleanIds(sh.items?.n)) combat.netItemGone(id)
            if (sh.dm) combat.importNetDummies(cleanDummies(sh.dm))
          } else if (role === 'owner') {
            // another browser's players take items (the first to ask gets each), drop others and hit the dummies
            const gives: [number, NetOwned][] = [], gone: number[] = []
            for (const id of cleanIds(sh.items?.t)) { const o = combat.giveNetItem(id); if (o) gives.push([id, ownedOut(o)]); else gone.push(id) }
            if (gives.length || gone.length) sendNetShare({ items: { ...(gives.length ? { g: gives } : {}), ...(gone.length ? { n: gone } : {}) } }, m.pid)
            const drops = cleanDrops(sh.items?.d, DEFAULT_ITEMS, combat.nextNetId)
            if (drops.length) combat.addNetDrops(drops)
            if (sh.dm) combat.addNetDummyDeltas(cleanDummies(sh.dm))
          }
        }
        else if (m.type === 'shots') {
          const pid = m.pid, shotRoom = opts.shotRoom, got = m.list.slice(0, BATCH)
          const list = got.map(x => cleanShot(x, DEFAULT_ITEMS)).filter((x): x is NetShot => !!x)
          if (list.length) combat.addRemoteShots(list, shotRoom && ((x, y) => shotRoom(pid, x, y)), pid)
          // the acts of that browser's chickens travel in the same list (a violin inside a house closed here is not heard)
          const acts = others.some(p => p.pid === pid) ? got.filter(x => isActKind((x as { k?: unknown } | null)?.k)).map(x => cleanAct(x, DEFAULT_ITEMS)).filter((x): x is NetAct => !!x && !(x.k === 'vb' && shotRoom?.(pid, x.x1, x.y1) === 'hidden') && !(x.k === 'hu' && shotRoom?.(pid, x.x, x.y) === 'hidden')) : []
          if (acts.length) { combat.addRemoteActs(acts, pid); netActStore.receive(pid, acts, now) }
          // and the fases de notas they play
          if (others.some(p => p.pid === pid)) for (const x of got) { if ((x as { k?: unknown } | null)?.k !== 'ns') continue; const st = cleanStageAct(x); if (st) netStageStore.receive(pid, st, now) }
        }
      }

      // ---------- out ----------
      if (combat.netShots.length > BATCH * 2) combat.netShots.splice(0, combat.netShots.length - BATCH * 2)
      netActStore.keep(new Set(others.map(p => p.pid)))
      netStageStore.keep(new Set(others.map(p => p.pid)))
      if (combat.netActs.length > ACTS_MAX * 2) combat.netActs.splice(0, combat.netActs.length - ACTS_MAX * 2)
      if (now - lastOut >= OUT_MS) {
        lastOut = now
        // the players' acts first (each with her slot in this browser's list), then the shots
        const ids = localPlayers(), acts: NetAct[] = []
        for (const { who, act } of combat.netActs.splice(0)) { const slot = ids.indexOf(who); if (slot >= 0 && slot < NET_SLOTS) acts.push({ ...act, s: slot }) }
        ids.slice(0, NET_SLOTS).forEach((id, slot) => { for (const act of combat.liveActs(id)) acts.push({ ...act, s: slot }) })
        const out: (NetShot | NetAct | NetStageAct)[] = others.length ? acts.slice(-ACTS_MAX) : []
        // the stages this browser plays, 10 times a second (at most 2 in a batch, kept under the server's size)
        if (others.length && opts.stageActs && now - lastStages >= STAGE_ACT_MS) {
          lastStages = now
          let room = 12000 - JSON.stringify(out).length
          for (const st of opts.stageActs().slice(0, 2)) { const n = JSON.stringify(st).length; if (n < room) { out.push(st); room -= n } }
        }
        if (others.length) {
          const shots = combat.netShots.splice(0, BATCH - out.length)
          let room = 15500 - JSON.stringify(out).length
          for (let i = 0; i < shots.length; i++) {
            const n = JSON.stringify(shots[i]).length + 1
            // (what does not fit goes in the next batch)
            if (n > room) { combat.netShots.unshift(...shots.slice(i)); break }
            out.push(shots[i]); room -= n
          }
        }
        if (out.length) sendNetShots(out)
        else if (!others.length) combat.netShots.length = 0
        if (hitsOut.length) sendNetHits(hitsOut.splice(0, 64))
        for (const t of combat.netTakes.splice(0, 8)) { const to = t.k === 'f' ? s.info!.ownerPid : t.pid; if (to != null && to !== s.myPid) sendNetTake(to, { k: t.k, id: t.id, ...(t.r ? { r: 1 as const } : {}) }) }
        combat.netTakes.length = 0
      }
      // the souls this browser's players let out, as often as the enemies; nobody else in the lobby shows none
      combat.keepNetSouls(new Set(others.map(p => p.pid)))
      if (netCan('souls') && others.length && now - lastSouls >= FOES_MS) {
        lastSouls = now
        const key = others.map(p => p.pid).join(',')
        const full = key !== soulsKey || now - lastSoulsFull >= FULL_MS
        if (full) { soulsKey = key; lastSoulsFull = now }
        const l = exportSouls(combat.freedSouls, s.myPid!, soulsTold, full)
        // none flying: one empty message clears the others' mirrors, then quiet
        if (l.length || !soulsEmpty) { sendNetSouls(l); soulsEmpty = !l.length }
      }
      // the Gaiolas this browser's players carry: when they change (at most 4 times a second) and every 2 s; the
      // others' glows fade, and a browser that left takes its counters with it
      const dtCages = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0
      lastFrame = now
      cageMirrors.forEach((list, key) => { if (!others.some(p => key.startsWith(`${p.pid}:`))) cageMirrors.delete(key); else for (const c of list) stepCageMirror(c, dtCages) })
      if (netCan('cages') && others.length && now - lastCages >= CAGES_MS) {
        const mine = exportCages(localPlayers().map(id => combat.cagesOf(id)), CAGE_IDS)
        const key = `${others.map(p => p.pid).join(',')}|${JSON.stringify(mine)}`
        if (key !== cagesKey || now - lastCages >= FULL_MS) { cagesKey = key; lastCages = now; sendNetCages(mine) }
      }
      // the house each of this browser's players is inside of: when it changes (at most 4 times a second) and every
      // 2 s; a browser that left takes its players out of the houses
      for (const pid of housePids) if (!others.some(p => p.pid === pid)) { housePids.delete(pid); setNetHouseRooms(pid, null) }
      if (netCan('houses') && others.length && now - lastHouses >= CAGES_MS) {
        const mine = localPlayers().map(id => houseRoomsStore.roomOf(id) ?? '')
        const key = `${others.map(p => p.pid).join(',')}|${mine.join(',')}`
        if (key !== housesKey || now - lastHouses >= FULL_MS) { housesKey = key; lastHouses = now; sendNetHouses(mine) }
      }
      // the Baús opened here: everyone opens them too; the owner's list of open ones, every 2 s and when someone joins
      if (combat.chestOpens.length) {
        const ids = combat.chestOpens.splice(0)
        for (const id of ids) openedHere.set(id, now)
        if (others.length) sendNetChests({ l: ids.map(id => [id, 0]), o: 1 })
      }
      if (role === 'owner' && others.length && netCan('chests')) {
        const key = others.map(p => p.pid).join(',')
        if (key !== chestsKey || now - lastChests >= FULL_MS) { chestsKey = key; lastChests = now; sendNetChests({ l: exportOpenChests(combat.chests) }) }
      }
      // the items and the dummies: a follower's takes, drops and hits go to the owner as they happen; the owner says its
      // items and dummies when they change (at most 10 times a second), every 2 s and when someone joins
      if (combat.shareRole === 'follower' && now - lastShare >= OUT_MS) {
        lastShare = now
        const t = combat.itemAsks.splice(0, 16), d = combat.itemDrops.splice(0, 32).map(dropOut)
        const dm = [...combat.dummyDeltas].map(([k, v]) => [k, Math.round(v * 100) / 100] as [string, number]).filter(([, v]) => v !== 0)
        combat.dummyDeltas.clear()
        const items = { ...(t.length ? { t } : {}), ...(d.length ? { d } : {}) }
        if (t.length || d.length || dm.length) sendNetShare({ ...(t.length || d.length ? { items } : {}), ...(dm.length ? { dm } : {}) })
      }
      if (combat.shareRole === 'owner' && others.length && now - lastShare >= FOES_MS) {
        lastShare = now
        const key = others.map(p => p.pid).join(',')
        const full = key !== shareOthers || now - lastShareFull >= FULL_MS
        if (full) { shareOthers = key; lastShareFull = now }
        const l = exportItems(combat.pickups), lk = JSON.stringify(l)
        const dm = combat.exportDummies(), dk = JSON.stringify(dm)
        const msg: NetShareMsg = {}
        if (full || lk !== itemsKey) { msg.items = { l }; itemsKey = lk }
        if (full || dk !== dummiesKey) { msg.dm = dm; dummiesKey = dk }
        if (msg.items || msg.dm) sendNetShare(msg)
      }
      // the Mesas de chickenchess: a follower's requests as they come, the owner's tables when they change, every 2 s
      // and when someone joins
      if (netCan('share') && others.length && now - lastChess >= OUT_MS) {
        lastChess = now
        const key = others.map(p => p.pid).join(',')
        const full = key !== chessOthers || now - lastChessFull >= FULL_MS
        if (full) { chessOthers = key; lastChessFull = now }
        const ct = chessNetOut(full, now)
        if (ct) sendNetShare({ ct })
        // the Pátio's match, with them: a follower's requests, the owner's match when it changes and whole now and then
        const sm = matchNetOut(full)
        if (sm) sendNetShare({ sm })
        const we = weatherNetOut(full)
        if (we) sendNetShare({ we })
      }
      // the Beija-flores-dourados: where the owner's are, ~10 times a second
      // and the Tratores with them: the owner's, or the one a follower's player drives (to the owner)
      if (netCan('share') && others.length && now - lastGold >= FOES_MS) {
        lastGold = now
        const gb = role === 'owner' ? goldNetOut() : null, tr = tractorNetOut(), pg = playgroundNetOut(), fb = footballNetOut(), gt = fretboardNetOut(), lg = lessonNetOut()
        if (gb || tr || pg || fb || gt || lg) sendNetShare({ ...(gb ? { gb } : {}), ...(tr ? { tr } : {}), ...(pg ? { pg } : {}), ...(fb ? { fb } : {}), ...(gt ? { gt } : {}), ...(lg ? { lg } : {}) })
      }
      // the horde buttons in a chain: a follower's go to the owner as they are done, the owner's (everyone's) to all,
      // also every 2 s and when someone joins
      if (netCan('share') && others.length && now - lastChain >= FOES_MS) {
        lastChain = now
        const key = others.map(p => p.pid).join(','), v = combat.chain.version
        const full = role === 'owner' && v > 0 && (key !== chainOthers || now - lastChainFull >= FULL_MS)
        if (full) { chainOthers = key; lastChainFull = now }
        if (v > 0 && (full || v !== chainSaid)) sendNetShare({ bc: combat.chain.export() })
        chainSaid = v
      }
      mine.frame(now, others.map(p => p.pid))
      if (role === 'owner' && others.length && now - lastFoes >= FOES_MS) {
        lastFoes = now
        const key = others.map(p => p.pid).join(',')
        const full = key !== othersKey || now - lastFull >= FULL_MS
        if (full) { othersKey = key; lastFull = now }
        const foes = exportFoes(combat.targets, s.myPid!, cache, full)
        // nothing to show: one empty message clears the others' mirrors, then quiet
        if (foes.l.length || !sentEmpty) { sendNetFoes(foes); sentEmpty = !foes.l.length }
      }
      return spawns
    },
    dispose() { off(); mine.dispose(); if (role !== 'off') become('off'); setChessRole('local', -1); setGoldRole('local'); setTractorRole('local', -1); setFootballRole('local'); setFretboardRole('local'); setLessonRole('local'); setPlaygroundRole('local', -1); setMatchRole('local', -1); setWeatherRole('local') },
  }
}
export type NetWorldSync = ReturnType<typeof createNetWorldSync>
