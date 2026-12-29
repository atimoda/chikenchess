import { Room } from 'colyseus'
import { authenticate } from './auth.mjs'
import { cleanPatioId, loadPatioMeta } from './patio-meta.mjs'
import { decodeState, encodeSnapshot, MAX_BROWSERS, WORLD } from './protocol.mjs'
import { bucket, canKick, clampChickens, cleanChat, cleanLooks, cleanName, freeColor, freePid, isProtected, ownerOf, uniqueName } from './rules.mjs'

const TICK_MS = 50 // 20 snapshots per second
const LAYOUT_MAX = 400_000 // the database's own limit for a Pátio's layout
// the shared world (the browser's lib/pigchicken/net-world.ts): enemies, hits, spawns and shots are relayed, not simulated
const FOES_MAX = 400, FOES_BYTES = 120_000, HITS_MAX = 64, SHOTS_MAX = 32, WORLD_BYTES = 16_000
// the souls flying free (the browser's lib/pigchicken/net-souls.ts): each browser's own, and the ones asked for and given
const SOULS_MAX = 64, TAKE_BYTES = 200, GIVE_BYTES = 400
// the chicks that follow each browser's first chicken (the browser's lib/chicken/net-chicks.ts)
const CHICKS_MAX = 16, CHICKS_BYTES = 1200
// what this server relays beyond the first version's messages: a browser only sends those to a server that says so
// (a message without a handler closes the connection)
// the Baús opened (the browser's lib/pigchicken/net-chests.ts)
const CHESTS_MAX = 64, CHESTS_BYTES = 4000
// the Gaiolas each browser's chickens carry, as counters (the browser's lib/pigchicken/cages.ts)
const CAGES_MAX = 4, CAGES_BYTES = 400
// the round of the Grade de blocos (the browser's lib/pigchicken/net-mine.ts)
const MINE_BYTES = 120_000
// what lies in the owner's world for everyone (the browser's lib/pigchicken/net-share.ts: the items on the floor,
// the training dummies, the Templo do Gongo, the palco de notas): the owner's goes to everyone else or the browser it
// names; another browser's, to the owner only
const SHARE_BYTES = 60_000
const CAPS = { souls: 1, chicks: 1, chests: 1, cages: 1, mine: 1, houses: 1, defaults: 1, share: 1 }
// the house each of a browser's chickens is inside of (the browser's lib/pigchicken/house-rooms.ts)
const HOUSES_MAX = 4, HOUSES_BYTES = 400
// a browser away from the lobby: its tab hidden for AWAY_GRACE_MS (it says so in "profile") or no state of its chickens
// for SILENT_MS (a tab the browser throttles, a phone asleep). Its world stops, so it hands the ownership to an active
// browser (ownerOf in rules.mjs); checked every AWAY_CHECK_TICKS snapshot ticks
const AWAY_GRACE_MS = 5000, SILENT_MS = 15000, AWAY_CHECK_TICKS = 20
const jsonSize = v => { try { return JSON.stringify(v).length } catch { return Infinity } }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// One online Pátio lobby: up to 13 browsers, each with 1 to 4 chickens. Each browser simulates its own chickens and
// sends their state; the server keeps them inside the world and relays everyone's to everyone 20 times a second.
// Lobby rules (owner, kick, public / private, Edit mode) are decided here, so every browser sees the same thing.
//
// Join options: { patioId?, private?, token?, name, chickens (1..4), looks?, inputLabel?, claimed? }.
// Messages from the browser:
//   "s" bytes  its chickens' state (protocol.mjs)
//   "profile"  { name?, chickens?, looks?, inputLabel?, away? }  (away: its tab is hidden, its world stopped)
//   "chat"     { text }  (always from the browser's primary chicken)
//   "kick"     { pid }            owner only
//   "visibility" { public: bool } owner only
//   "editor"   { pid, on: bool }  owner only
//   "layout"   { layout }  the Pátio's layout after an edit (owner or editor); kept for whoever joins later
//   "saved"    { revision }  the owner saved the layout to the database at this revision
//   "foes"     { fs, l }  owner only: the enemies it simulates (~10/s); relayed to everyone else as they are
//   "hits"     { list }   not the owner: its hits on the owner's enemies; relayed to the owner only
//   "spawn"    { spawn }  not the owner: a horde / training enemy asked of the owner; relayed to the owner only
//   "shots"    { list }   the projectiles it fired; relayed to everyone else
//   "souls"    { l }      the souls its players let out (~10/s); relayed to everyone else
//   "chicks"   { l }      the chicks that follow its first chicken (~10/s while they move); relayed to everyone else
//   "take"     { to, take }  its Passaguá went over a soul the browser `to` flies, a chick of its own, or an undead bird of the owner's; relayed to `to` only
//   "give"     { to, give }  the soul it lets go to the browser `to`, which asked for it; relayed to `to` only
//   "chests"   { l, o? }  the Baús it opened (o: 1) or, the owner, the ones open in its world; relayed to everyone else
//   "cages"    { l }      the Gaiolas each of its chickens carries (model, souls, limit); relayed to everyone else
//   "mine"     { m }      the round of the Grade de blocos: the owner's, relayed to everyone else; from another browser, what its players did, relayed to the owner only
//   "houses"   { l }      the house each of its chickens is inside of ('' outside); relayed to everyone else
//   "share"    { m, to? }  what lies in the owner's world: the owner's goes to `to` (or everyone else); another browser's (its takes and drops) to the owner only
// Messages to the browser:
//   "hello"    { pid, room, caps }  right after joining (caps: the newer messages this server relays)
//   "room"     the room info below, whenever it changes
//   "w" bytes  snapshot (protocol.mjs)
//   "chat"     { pid, text, at }
//   "kicked"   { reason }  right before being removed
//   "denied"   { reason }  an owner action that was refused
//   "layout"   { seq, by, layout }  the live layout (right after "hello" too, when someone edited it)
//   "saved"    { revision }  the database revision the owner saved
//   "foes"     { fs, l }  the owner's enemies
//   "hits"     { pid, list }  (to the owner) another browser's hits
//   "spawn"    { pid, spawn } (to the owner) what another browser asked to spawn
//   "shots"    { pid, list }  another browser's projectiles
//   "souls"    { pid, l }     another browser's souls flying free
//   "chicks"   { pid, l }     another browser's chicks
//   "take"     { pid, take }  another browser asks for a soul this one flies
//   "give"     { pid, give }  the soul another browser gave this one
//   "chests"   { pid, l, o? }  the Baús another browser opened, or the owner's open ones
//   "cages"    { pid, l }     the Gaiolas another browser's chickens carry
//   "mine"     { pid, m }     the owner's round of the Grade de blocos, or (to the owner) what another browser's players did to it
//   "houses"   { pid, l }     the house each of another browser's chickens is inside of
//   "share"    { pid, m }     the owner's world for everyone, or (to the owner) what another browser took or dropped
// the parts of the game's defaults (lib/game-defaults.ts) and Personagem's ('chicken'), and how often a room hears of them
const DEFAULT_PARTS = new Set(['settings', 'layers', 'camera', 'volume', 'mineGrid', 'items', 'scales', 'controls', 'souls', 'aliens', 'classDex', 'bots', 'reactions', 'skills', 'chicken'])
const DEFAULTS_GAP = 2000

export class PatioRoom extends Room {
  maxClients = MAX_BROWSERS
  players = new Map() // sessionId -> player
  editors = new Set() // pids allowed to edit besides the owner
  ownerPid = null
  ownerName = undefined // the owner's name as the lobby list last heard it
  isPublic = true
  meta = { name: null, creatorId: null, godparentId: null }
  patioId = 'default'
  tick = 0
  joinSeq = 0
  // the layout as edited live in this room (null: nobody edited it since the room opened)
  layout = null
  layoutSeq = 0

  async onCreate(options) {
    this.patioId = cleanPatioId(options?.patioId)
    this.meta = await loadPatioMeta(this.patioId, options?.claimed)
    this.isPublic = options?.private !== true
    if (!this.isPublic) await this.setPrivate(true)
    await this.setMetadata({ patioId: this.patioId, name: this.meta.name, owner: null })
    this.onMessageBytes('s', (client, bytes) => this.onState(client, bytes))
    this.onMessage('profile', (client, msg) => this.onProfile(client, msg))
    this.onMessage('chat', (client, msg) => this.onChat(client, msg))
    this.onMessage('kick', (client, msg) => this.onKick(client, msg))
    this.onMessage('visibility', (client, msg) => this.onVisibility(client, msg))
    this.onMessage('editor', (client, msg) => this.onEditor(client, msg))
    this.onMessage('layout', (client, msg) => this.onLayout(client, msg))
    this.onMessage('saved', (client, msg) => this.onSaved(client, msg))
    this.onMessage('defaults', (client, msg) => this.onDefaults(client, msg))
    this.onMessage('foes', (client, msg) => this.onFoes(client, msg))
    this.onMessage('hits', (client, msg) => this.onHits(client, msg))
    this.onMessage('spawn', (client, msg) => this.onSpawn(client, msg))
    this.onMessage('shots', (client, msg) => this.onShots(client, msg))
    this.onMessage('souls', (client, msg) => this.onSouls(client, msg))
    this.onMessage('chicks', (client, msg) => this.onChicks(client, msg))
    this.onMessage('take', (client, msg) => this.onDirect(client, msg, 'take', TAKE_BYTES))
    this.onMessage('give', (client, msg) => this.onDirect(client, msg, 'give', GIVE_BYTES))
    this.onMessage('chests', (client, msg) => this.onChests(client, msg))
    this.onMessage('cages', (client, msg) => this.onCages(client, msg))
    this.onMessage('mine', (client, msg) => this.onMine(client, msg))
    this.onMessage('houses', (client, msg) => this.onHouses(client, msg))
    this.onMessage('share', (client, msg) => this.onShare(client, msg))
    this.setSimulationInterval(() => this.broadcastSnapshot(), TICK_MS)
  }

  onAuth(_client, options) {
    return authenticate(options)
  }

  onUncaughtException(err, methodName) {
    console.error(`patio ${methodName}:`, err)
  }

  onJoin(client, options, auth) {
    const a = auth ?? client.auth
    const list = [...this.players.values()]
    const p = {
      pid: freePid(list), sessionId: client.sessionId, client,
      userId: a.userId, guest: a.guest, admin: a.admin === true, name: uniqueName(a.name, list),
      // away: computed by awayNow(); hiddenAt: when its tab went hidden; heardAt: its chickens' latest state
      away: false, hiddenAt: null, heardAt: Date.now(),
      // the server's clock decides who arrived first; the counter breaks ties within the same millisecond
      joinedAt: Date.now() + (this.joinSeq++) / 1000,
      color: freeColor(list),
      chickens: clampChickens(options?.chickens),
      looks: cleanLooks(options?.looks),
      inputLabel: cleanName(options?.inputLabel),
      state: new Map(), // slot -> latest chicken state
      sendOk: bucket(30, 40), chatOk: bucket(2, 4), profileOk: bucket(4, 8), layoutOk: bucket(4, 8),
      foesOk: bucket(15, 20), hitsOk: bucket(30, 60), spawnOk: bucket(2, 4), shotsOk: bucket(30, 40),
      soulsOk: bucket(15, 20), takeOk: bucket(8, 16), giveOk: bucket(8, 16), chicksOk: bucket(15, 20), chestsOk: bucket(4, 8), cagesOk: bucket(6, 10), mineOk: bucket(25, 40), housesOk: bucket(6, 10), shareOk: bucket(30, 60),
    }
    this.players.set(client.sessionId, p)
    this.settleOwner()
    client.send('hello', { pid: p.pid, room: this.info(), caps: CAPS })
    if (this.layout) client.send('layout', { seq: this.layoutSeq, by: 0, layout: this.layout })
    this.broadcastInfo(client)
  }

  onDispose() { clearTimeout(this.defaultsTimer) }

  onLeave(client) {
    if (!this.players.delete(client.sessionId)) return
    this.settleOwner()
    this.broadcastInfo()
  }

  // the owner follows ownerOf(); when it changes, only the new owner edits again. True when the owner changed.
  settleOwner() {
    const now = Date.now()
    for (const p of this.players.values()) p.away = (p.hiddenAt !== null && now - p.hiddenAt >= AWAY_GRACE_MS) || now - p.heardAt >= SILENT_MS
    const owner = ownerOf([...this.players.values()], this.meta.creatorId, this.ownerPid, this.patioId === 'default')
    const changed = owner !== this.ownerPid
    if (changed) { this.ownerPid = owner; this.editors.clear() }
    const present = new Set([...this.players.values()].map(p => p.pid))
    for (const pid of this.editors) if (!present.has(pid)) this.editors.delete(pid)
    const name = this.byPid(owner)?.name ?? null
    if (name !== this.ownerName) { this.ownerName = name; void this.setMetadata({ patioId: this.patioId, name: this.meta.name, owner: name }) }
    return changed
  }

  byPid(pid) { for (const p of this.players.values()) if (p.pid === pid) return p; return null }

  info() {
    return {
      roomId: this.roomId, patioId: this.patioId, name: this.meta.name, public: this.isPublic,
      ownerPid: this.ownerPid, editors: [...this.editors],
      players: [...this.players.values()].sort((a, b) => a.joinedAt - b.joinedAt).map(p => ({
        pid: p.pid, name: p.name, guest: p.guest, userId: p.userId, color: p.color, chickens: p.chickens, looks: p.looks,
        inputLabel: p.inputLabel, joinedAt: Math.floor(p.joinedAt), protected: isProtected(p, this.meta),
      })),
    }
  }
  broadcastInfo(except) {
    const info = this.info()
    for (const c of this.clients) if (c !== except) c.send('room', info)
  }

  onState(client, bytes) {
    const p = this.players.get(client.sessionId)
    if (!p) return
    p.heardAt = Date.now()
    if (!p.sendOk()) return
    const s = decodeState(bytes)
    if (!s) return
    for (const c of s.chickens) {
      if (c.slot >= p.chickens) continue
      p.state.set(c.slot, {
        x: clamp(c.x, WORLD.minX, WORLD.maxX), y: clamp(c.y, WORLD.minY, WORLD.maxY),
        vx: clamp(c.vx, -WORLD.maxSpeed, WORLD.maxSpeed), vy: clamp(c.vy, -WORLD.maxSpeed, WORLD.maxSpeed),
        face: c.face, state: c.state, item: c.item, aim: c.aim, rot: c.rot,
      })
    }
  }

  onProfile(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !msg || typeof msg !== 'object') return
    // its tab hidden or shown: taken even past the bucket (a lost one would leave it away), told only when it moves the owner
    if (typeof msg.away === 'boolean') {
      const hiddenAt = msg.away ? p.hiddenAt ?? Date.now() : null
      if (hiddenAt !== p.hiddenAt) { p.hiddenAt = hiddenAt; if (!msg.away) p.heardAt = Date.now(); if (this.settleOwner()) this.broadcastInfo() }
      if (Object.keys(msg).length === 1) return
    }
    if (!p.profileOk()) return
    if (typeof msg.name === 'string' && cleanName(msg.name)) p.name = uniqueName(cleanName(msg.name), [...this.players.values()], p)
    if (msg.chickens !== undefined) {
      p.chickens = clampChickens(msg.chickens)
      for (const slot of [...p.state.keys()]) if (slot >= p.chickens) p.state.delete(slot)
    }
    if (msg.looks !== undefined) p.looks = cleanLooks(msg.looks)
    if (typeof msg.inputLabel === 'string') p.inputLabel = cleanName(msg.inputLabel)
    this.settleOwner()
    this.broadcastInfo()
  }

  onChat(client, msg) {
    const p = this.players.get(client.sessionId)
    const text = cleanChat(msg?.text)
    if (!p || !text || !p.chatOk()) return
    this.broadcast('chat', { pid: p.pid, text, at: Date.now() })
  }

  owner(client) {
    const p = this.players.get(client.sessionId)
    if (p && p.pid === this.ownerPid) return p
    client.send('denied', { reason: 'Só o dono do lobby pode fazer isso.' })
    return null
  }

  onKick(client, msg) {
    const actor = this.players.get(client.sessionId), target = this.byPid(Number(msg?.pid))
    const reason = canKick(actor, target, this.ownerPid, this.meta)
    if (reason) { client.send('denied', { reason }); return }
    target.client.send('kicked', { reason: 'O dono do lobby removeu você.' })
    target.client.leave(4001)
  }

  async onVisibility(client, msg) {
    if (!this.owner(client)) return
    this.isPublic = msg?.public !== false
    await this.setPrivate(!this.isPublic)
    this.broadcastInfo()
  }

  onEditor(client, msg) {
    if (!this.owner(client)) return
    const pid = Number(msg?.pid)
    if (pid === this.ownerPid || !this.byPid(pid)) return
    if (msg?.on) this.editors.add(pid); else this.editors.delete(pid)
    this.broadcastInfo()
  }

  // the owner, whoever it allowed, and an admin account (the site lets the admin edit every Pátio)
  canEdit(p) { return !!p && (p.pid === this.ownerPid || this.editors.has(p.pid) || p.admin) }

  onLayout(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!this.canEdit(p)) { client.send('denied', { reason: 'O dono do lobby não liberou a edição para você.' }); return }
    if (!p.layoutOk()) return
    const layout = msg?.layout
    if (!layout || typeof layout !== 'object' || !Array.isArray(layout.elements) || JSON.stringify(layout).length > LAYOUT_MAX) return
    this.layout = layout
    this.layoutSeq++
    this.broadcast('layout', { seq: this.layoutSeq, by: p.pid, layout }, { except: client })
  }

  onSaved(client, msg) {
    const p = this.players.get(client.sessionId)
    const revision = Number(msg?.revision)
    if (!p || p.pid !== this.ownerPid || !Number.isInteger(revision) || revision < 1) return
    this.broadcast('saved', { revision }, { except: client })
  }

  // An admin saved a game default ("Salvar no game", lib/game-defaults.ts): everyone here reads the defaults again,
  // and only what changed comes back from the database. Anyone may say it (a reader learns nothing it could not read
  // anyway), so it goes out at most once every DEFAULTS_GAP ms per room, with every part named meanwhile.
  onDefaults(client, msg) {
    const part = typeof msg?.part === 'string' ? msg.part : ''
    if (!this.players.get(client.sessionId) || !DEFAULT_PARTS.has(part)) return
    this.defaultsParts ??= new Set()
    this.defaultsParts.add(part)
    if (this.defaultsTimer) return
    const wait = Math.max(0, (this.defaultsAt ?? 0) + DEFAULTS_GAP - Date.now())
    this.defaultsTimer = setTimeout(() => {
      this.defaultsTimer = null
      this.defaultsAt = Date.now()
      const parts = [...this.defaultsParts]
      this.defaultsParts.clear()
      this.broadcast('defaults', { parts })
    }, wait)
  }

  // ---------- the shared world: the owner simulates the enemies; the server only checks the shape and relays ----------
  onFoes(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || p.pid !== this.ownerPid || !p.foesOk() || !msg || typeof msg !== 'object' || !Array.isArray(msg.l) || msg.l.length > FOES_MAX) return
    const fs = msg.fs && typeof msg.fs === 'object' && !Array.isArray(msg.fs) ? msg.fs : {}
    const out = { fs, l: msg.l }
    if (jsonSize(out) > FOES_BYTES) return
    this.broadcast('foes', out, { except: client })
  }

  onHits(client, msg) {
    const p = this.players.get(client.sessionId), owner = this.byPid(this.ownerPid)
    if (!p || !owner || owner === p || !p.hitsOk() || !Array.isArray(msg?.list) || !msg.list.length || msg.list.length > HITS_MAX || jsonSize(msg.list) > WORLD_BYTES) return
    owner.client.send('hits', { pid: p.pid, list: msg.list })
  }

  onSpawn(client, msg) {
    const p = this.players.get(client.sessionId), owner = this.byPid(this.ownerPid)
    const spawn = msg?.spawn
    if (!p || !owner || owner === p || !p.spawnOk() || !spawn || typeof spawn !== 'object' || jsonSize(spawn) > 400) return
    owner.client.send('spawn', { pid: p.pid, spawn })
  }

  onShots(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.shotsOk() || !Array.isArray(msg?.list) || !msg.list.length || msg.list.length > SHOTS_MAX || jsonSize(msg.list) > WORLD_BYTES) return
    this.broadcast('shots', { pid: p.pid, list: msg.list }, { except: client })
  }

  // the souls a browser's players let out: to everyone else, as they are
  onSouls(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.soulsOk() || !Array.isArray(msg?.l) || msg.l.length > SOULS_MAX || jsonSize(msg.l) > WORLD_BYTES) return
    this.broadcast('souls', { pid: p.pid, l: msg.l }, { except: client })
  }

  // the chicks that follow a browser's first chicken: to everyone else, as they are
  onChicks(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.chicksOk() || !Array.isArray(msg?.l) || msg.l.length > CHICKS_MAX || jsonSize(msg.l) > CHICKS_BYTES) return
    this.broadcast('chicks', { pid: p.pid, l: msg.l }, { except: client })
  }

  // the Baús a browser opened (o: 1) or, from the owner, the ones open in its world: to everyone else, as they are
  onChests(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.chestsOk() || !Array.isArray(msg?.l) || msg.l.length > CHESTS_MAX || jsonSize(msg.l) > CHESTS_BYTES) return
    if (msg.o !== 1 && p.pid !== this.ownerPid) return
    this.broadcast('chests', msg.o === 1 ? { pid: p.pid, l: msg.l, o: 1 } : { pid: p.pid, l: msg.l }, { except: client })
  }

  // the Gaiolas a browser's chickens carry: to everyone else, as they are
  onCages(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.cagesOk() || !Array.isArray(msg?.l) || msg.l.length > CAGES_MAX || jsonSize(msg.l) > CAGES_BYTES) return
    this.broadcast('cages', { pid: p.pid, l: msg.l }, { except: client })
  }

  // the round of the Grade de blocos: the owner's goes to everyone else; what another browser's players did, to the
  // owner only. As it is: the browsers check what is in it.
  onMine(client, msg) {
    const p = this.players.get(client.sessionId), m = msg?.m
    if (!p || !p.mineOk() || !m || typeof m !== 'object' || Array.isArray(m) || jsonSize(m) > MINE_BYTES) return
    if (p.pid === this.ownerPid) { this.broadcast('mine', { pid: p.pid, m }, { except: client }); return }
    this.byPid(this.ownerPid)?.client.send('mine', { pid: p.pid, m })
  }

  // the house each of a browser's chickens is inside of: to everyone else, as it is
  onHouses(client, msg) {
    const p = this.players.get(client.sessionId)
    if (!p || !p.housesOk() || !Array.isArray(msg?.l) || msg.l.length > HOUSES_MAX || jsonSize(msg.l) > HOUSES_BYTES) return
    this.broadcast('houses', { pid: p.pid, l: msg.l }, { except: client })
  }

  // what lies in the owner's world: the owner's to the browser it names, or to everyone else; another browser's to
  // the owner only. As it is: the browsers check what is in it.
  onShare(client, msg) {
    const p = this.players.get(client.sessionId), m = msg?.m
    if (!p || !p.shareOk() || !m || typeof m !== 'object' || Array.isArray(m) || jsonSize(m) > SHARE_BYTES) return
    if (p.pid !== this.ownerPid) { const owner = this.byPid(this.ownerPid); if (owner && owner !== p) owner.client.send('share', { pid: p.pid, m }); return }
    if (msg.to === undefined) { this.broadcast('share', { pid: p.pid, m }, { except: client }); return }
    const to = this.byPid(Number(msg.to))
    if (to && to !== p) to.client.send('share', { pid: p.pid, m })
  }

  // a soul or a chick asked of one browser ("take") and its answer ("give"): only to the browser it names
  onDirect(client, msg, type, max) {
    const p = this.players.get(client.sessionId), to = this.byPid(Number(msg?.to))
    const body = msg?.[type]
    if (!p || !to || to === p || !p[`${type}Ok`]() || !body || typeof body !== 'object' || jsonSize(body) > max) return
    to.client.send(type, { pid: p.pid, [type]: body })
  }

  // everyone's chickens to everyone: with 13 browsers × 4 chickens that is ~1.1 kB per tick; the same bytes go to
  // every browser, which skips its own pid
  broadcastSnapshot() {
    if (this.players.size < 2) return
    this.tick++
    // a browser that went away (or came back) moves the ownership
    if (this.tick % AWAY_CHECK_TICKS === 0 && this.settleOwner()) this.broadcastInfo()
    const entries = []
    for (const p of this.players.values()) for (const [slot, c] of p.state) entries.push({ pid: p.pid, slot, ...c })
    if (!entries.length) return
    const bytes = encodeSnapshot(entries, this.tick)
    for (const c of this.clients) c.sendBytes('w', bytes)
  }
}
