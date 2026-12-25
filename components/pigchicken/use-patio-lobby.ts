"use client"

// The Pátio (lobby) open on the page and its saving: a copy in this browser a moment after each change
// (lib/pigchicken/patio-store.ts) and the database copy (lib/pigchicken/patio-online.ts) on "Salvar agora" and
// every minute while there are changes. Saving over a version someone else saved meanwhile stops with a conflict
// the player resolves (open the saved one, or keep mine). Without a server (offline, not configured, migration not
// applied) everything keeps working in this browser.
import { useCallback, useEffect, useRef, useState } from "react"
import { t as tr } from "@/lib/i18n"
import type { PatioLayout } from "@/lib/pigchicken/layout"
import { visitPatioLobby } from "@/lib/pigchicken/patio-visits"
import { isPlaygroundPatio } from "@/lib/campaign-playgrounds"
import { keepPatio, loadPatio, newPatio, newPatioId, setLobbyInUrl, type NewPatioKind, type PatioRecord } from "@/lib/pigchicken/patio-store"
import {
  favoritePatioLobby, fetchDefaultPatio, fetchPatioLobby, isPatioConflict, isPatioEditForbidden, isPatioOffline, isPatioServerMissing, patioErrorMessage,
  patioOnlineAvailable, playedPatioLobby, renamePatioLobby, savePatioLobby, setDefaultPatioLobby, type PatioLobby,
} from "@/lib/pigchicken/patio-online"

export const AUTOSAVE_MS = 60_000
// how long an opening Pátio waits for the database before this browser's copy shows (Carregando meanwhile)
const HOLD_MS = 6000

export type PatioSaveState =
  | { kind: "idle" | "saving" | "saved" | "local" | "error"; text: string }
  | { kind: "conflict"; text: string; remote: PatioLobby | null }

const time = (iso: string | null) => (iso ? new Date(iso) : new Date()).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

// saver: this browser writes the Pátio to the database (always offline; online only the lobby owner's browser does,
// so the browsers editing together never save over each other); onSaved: a save went through, at this revision
export function usePatioLobby({ userId, isAccount, isAdmin, canEdit, saver = true, onSaved }: { userId: string | null; isAccount: boolean; isAdmin: boolean; canEdit: boolean; saver?: boolean; onSaved?: (revision: number) => void }) {
  const [patio, setPatio] = useState<PatioRecord | null>(null)
  const [remote, setRemote] = useState<PatioLobby | null>(null)
  const [save, setSave] = useState<PatioSaveState>({ kind: "idle", text: "" })
  const cur = useRef<PatioRecord | null>(null)
  // the layout as the database last had it (JSON), so a change undone by hand is not saved again
  const savedJson = useRef<string | null>(null)
  const markSaved = (layout: PatioLayout | null | undefined) => { savedJson.current = layout ? JSON.stringify(layout) : null }
  const put = (next: PatioRecord) => { cur.current = next; setPatio(next) }
  const ctx = useRef({ userId, isAccount, isAdmin, canEdit, saver, onSaved })
  ctx.current = { userId, isAccount, isAdmin, canEdit, saver, onSaved }
  const saveKind = useRef(save.kind)
  saveKind.current = save.kind

  // ---------- this browser's copy, a moment after each change ----------
  const keepTimer = useRef<number | null>(null)
  const pendingKeep = useRef(false)
  const flushKeep = useCallback(() => {
    if (keepTimer.current) window.clearTimeout(keepTimer.current)
    keepTimer.current = null
    if (pendingKeep.current && cur.current) { pendingKeep.current = false; keepPatio(cur.current) }
  }, [])
  const changeLayout = useCallback((layout: PatioLayout) => {
    const p = cur.current
    if (!p) return
    put({ ...p, layout, edited: true, dirty: true })
    pendingKeep.current = true
    if (keepTimer.current) window.clearTimeout(keepTimer.current)
    keepTimer.current = window.setTimeout(flushKeep, 600)
    if (saveKind.current === "saved") setSave({ kind: "idle", text: "" })
  }, [flushKeep])
  // Edit mode live: another browser in the online lobby changed the layout. The saver's copy becomes dirty (its
  // autosave takes it to the database); the others keep it in this browser only.
  const applyLiveLayout = useCallback((layout: PatioLayout) => {
    const p = cur.current
    if (!p) return
    put({ ...p, layout, edited: true, dirty: ctx.current.saver ? true : p.dirty })
    pendingKeep.current = true
    if (keepTimer.current) window.clearTimeout(keepTimer.current)
    keepTimer.current = window.setTimeout(flushKeep, 600)
  }, [flushKeep])
  // the owner saved it: this copy now builds on that revision, and what it holds is saved
  const adoptRevision = useCallback((revision: number) => {
    const p = cur.current
    if (!p || revision <= p.revision) return
    put(keepPatio({ ...p, revision, dirty: false }))
    markSaved(p.layout)
  }, [])
  useEffect(() => {
    window.addEventListener("pagehide", flushKeep)
    return () => { window.removeEventListener("pagehide", flushKeep); flushKeep() }
  }, [flushKeep])

  // ---------- opening a lobby: the database's copy, or this browser's when it does not answer ----------
  // With a server, the Pátio waits for the database (patio null meanwhile: the page shows Carregando) instead of
  // showing this browser's copy first, which may be older (saved on another device) and was swapped a moment later.
  // Offline, not in the database, or after HOLD_MS without an answer, this browser's copy stands.
  const loadSeq = useRef(0)
  const played = useRef(new Set<string>())
  const load = useCallback(async (id: string | null) => {
    const seq = ++loadSeq.current
    let local = loadPatio(id)
    // a campaign playground this browser does not know starts as the code's own layout, so it opens (and can be worked
    // on) before the migration puts it in the database; the database's copy still comes over it below
    if (id && isPlaygroundPatio(id) && !local.edited) {
      cur.current = null; setPatio(null)
      const seed = (await import("@/lib/pigchicken/example-seed")).EXAMPLE_PATIOS.find(e => e.id === id.toLowerCase())
      if (seq !== loadSeq.current) return
      if (seed) local = { ...local, layout: seed.layout(), name: seed.name }
    }
    const hold = patioOnlineAvailable()
    const showLocal = () => { if (seq === loadSeq.current && !cur.current) put(local) }
    if (hold) { cur.current = null; setPatio(null); window.setTimeout(showLocal, HOLD_MS) } else put(local)
    savedJson.current = null
    if (!local.dirty && local.revision > 0) markSaved(local.layout)
    setRemote(null)
    setSave({ kind: "idle", text: "" })
    if (!patioOnlineAvailable()) return
    try {
      // the layout comes only when the server's revision differs from this browser's copy (otherwise it is the same)
      const row = id
        ? await fetchPatioLobby(id, local.dbId === id ? local.revision : null)
        : await fetchDefaultPatio({ id: local.dbId, revision: local.revision })
      if (seq !== loadSeq.current) return
      // the admin's default is kept in this browser too, so a new Pátio copies it (opening it keeps it below)
      const keptDefault = id ? loadPatio(null) : null
      if (keptDefault) void fetchDefaultPatio({ id: keptDefault.dbId, revision: keptDefault.revision }).then(def => {
        if (!def?.layout) return
        const d = loadPatio(null)
        if (d.dbId === def.id && d.revision === def.revision) return
        if (d.dirty && ctx.current.isAdmin) return // the admin's unsaved changes to it stay
        keepPatio({ ...d, layout: def.layout, name: def.name, creatorId: def.creatorId, godparentId: def.godparentId, revision: def.revision, dbId: def.id, dirty: false })
      }).catch(() => {})
      if (!row) { showLocal(); return } // not in the database yet: this browser's copy stands
      const base = cur.current ?? local
      const mine = base.edited && base.dirty
      const stale = mine && base.revision !== row.revision
      const next: PatioRecord = {
        ...base,
        layout: mine ? base.layout : row.layout ?? base.layout,
        creatorId: row.creatorId, name: row.name, godparentId: row.godparentId, dbId: row.id,
        revision: stale ? base.revision : row.revision, dirty: mine,
      }
      put(keepPatio(next))
      if (!mine) markSaved(next.layout)
      setRemote(row)
      if (stale) setSave({ kind: "conflict", text: tr("Este Pátio foi salvo em outro lugar depois das suas mudanças neste navegador."), remote: row })
      void visitPatioLobby(row.id).then(n => { if (n) setRemote(r => r && r.id === row.id ? { ...r, ...n } : r) })
      if (ctx.current.isAccount && !played.current.has(row.id)) { played.current.add(row.id); playedPatioLobby(row.id).then(() => fetchPatioLobby(row.id, row.revision)).then(r => { if (r && cur.current?.dbId === r.id) setRemote(r) }).catch(() => {}) }
    } catch (e) {
      showLocal()
      if (seq === loadSeq.current && !isPatioServerMissing(e)) setSave({ kind: "local", text: patioErrorMessage(e) })
    }
  }, [])

  const refreshRemote = useCallback(async () => {
    const p = cur.current
    if (!p?.dbId || !patioOnlineAvailable()) return
    // only the panels' data (people, favourites, plays) is needed here: the layout at p.revision is ours already
    try { const row = await fetchPatioLobby(p.dbId, p.revision); if (row && cur.current?.dbId === row.id) setRemote(row) } catch { /* keep what we have */ }
  }, [])

  // ---------- saving to the database ----------
  const saving = useRef(false)
  const saveNow = useCallback(async ({ silent = false, force = false, revision }: { silent?: boolean; force?: boolean; revision?: number } = {}) => {
    flushKeep()
    const p = cur.current
    if (!p || saving.current) return false
    if (!p.dirty && !(force && p.revision === 0)) { if (!silent) setSave({ kind: "saved", text: tr("Tudo salvo.") }); return true }
    // changed and changed back: the database already has exactly this
    if (p.dirty && p.revision > 0 && !force && revision === undefined && savedJson.current === JSON.stringify(p.layout)) {
      put(keepPatio({ ...p, dirty: false }))
      if (!silent) setSave({ kind: "saved", text: tr("Tudo salvo.") })
      return true
    }
    if (!ctx.current.canEdit || !ctx.current.saver) return false
    // a playground only its migration may create: until then its edits stay in this browser
    if (p.id && p.revision === 0 && isPlaygroundPatio(p.id)) { setSave({ kind: "local", text: tr("Sem servidor: ficou salvo neste navegador.") }); return false }
    if (!patioOnlineAvailable() || !ctx.current.userId) {
      setSave({ kind: "local", text: patioOnlineAvailable() ? tr("Entre para salvar no servidor. Ficou salvo neste navegador.") : tr("Sem servidor: ficou salvo neste navegador.") })
      return false
    }
    saving.current = true
    setSave({ kind: "saving", text: tr("Salvando…") })
    try {
      // the admin's first save of the default Pátio makes its database row
      const firstDefault = p.id === null && !p.dbId
      const dbId = firstDefault ? newPatioId() : p.dbId!
      const res = await savePatioLobby(dbId, p.layout, firstDefault ? 0 : revision ?? p.revision)
      if (firstDefault) await setDefaultPatioLobby(dbId)
      const latest = cur.current ?? p
      if (latest.id !== p.id) return true // switched away meanwhile
      const next = keepPatio({
        ...latest, revision: res.revision, dbId, dirty: latest.layout !== p.layout,
        creatorId: p.revision === 0 && p.id ? ctx.current.userId : latest.creatorId,
      })
      put(next)
      markSaved(p.layout)
      setSave({ kind: "saved", text: tr("Salvo às {time}.", { time: time(res.updatedAt) }) })
      ctx.current.onSaved?.(res.revision)
      // the panels' data (who edited) is read again after a save by hand; the minute's autosave skips that read
      if (!silent) void refreshRemote()
      return true
    } catch (e) {
      if (isPatioConflict(e)) {
        const row = p.dbId ? await fetchPatioLobby(p.dbId).catch(() => null) : null
        setSave({ kind: "conflict", text: patioErrorMessage(e), remote: row })
      } else if (isPatioEditForbidden(e) && !ctx.current.isAdmin) {
        // online, the lobby owner may edit a Pátio it cannot save (not its creator): the changes stay in the lobby
        setSave({ kind: "local", text: tr("As mudanças valem neste lobby e ficam neste navegador. Só quem criou o Pátio (ou quem ele liberou) salva no servidor.") })
      } else setSave({ kind: isPatioServerMissing(e) || isPatioOffline(e) ? "local" : "error", text: patioErrorMessage(e) })
      return false
    } finally {
      saving.current = false
    }
  }, [flushKeep, refreshRemote])

  // every minute while there are changes (not while a conflict waits for the player)
  useEffect(() => {
    const t = window.setInterval(() => {
      if (cur.current?.dirty && ctx.current.saver && saveKind.current !== "conflict" && saveKind.current !== "saving") void saveNow({ silent: true })
    }, AUTOSAVE_MS)
    return () => window.clearInterval(t)
  }, [saveNow])

  // a conflict: open the saved version (mine is dropped) or save mine over it
  const resolveConflict = useCallback(async (choice: "saved" | "mine") => {
    if (save.kind !== "conflict") return
    const p = cur.current
    if (!p) return
    const row = save.remote ?? (p.dbId ? await fetchPatioLobby(p.dbId).catch(() => null) : null)
    if (choice === "saved") {
      if (row?.layout) { put(keepPatio({ ...p, layout: row.layout, revision: row.revision, dirty: false, name: row.name, godparentId: row.godparentId })); markSaved(row.layout) }
      if (row) setRemote(row)
      setSave({ kind: "saved", text: tr("Abri a versão salva.") })
      return
    }
    setSave({ kind: "idle", text: "" })
    await saveNow({ revision: row?.revision ?? p.revision })
  }, [save, saveNow])

  // the first name makes it a saved lobby (kept for good); a Pátio not in the database yet is saved first
  const rename = useCallback(async (name: string) => {
    let p = cur.current
    if (!p) return false
    if (p.revision === 0 || !p.dbId) {
      const ok = await saveNow({ force: true })
      p = cur.current
      if (!ok || !p?.dbId || p.revision === 0) return false
    }
    try {
      const row = await renamePatioLobby(p.dbId!, name)
      const latest = cur.current
      if (latest?.dbId === row.id) put(keepPatio({ ...latest, name: row.name, godparentId: row.godparentId }))
      setRemote(prev => (prev && prev.id === row.id ? { ...prev, ...row } : prev))
      void refreshRemote()
      setSave({ kind: "saved", text: tr("Salvo como “{name}”.", { name: row.name ?? "" }) })
      return true
    } catch (e) {
      setSave({ kind: "error", text: patioErrorMessage(e) })
      return false
    }
  }, [saveNow, refreshRemote])

  const favorite = useCallback(async (on: boolean) => {
    const id = cur.current?.dbId
    if (!id) return
    setRemote(prev => (prev && prev.id === id ? { ...prev, favorite: on } : prev))
    try { await favoritePatioLobby(id, on) } catch (e) {
      setRemote(prev => (prev && prev.id === id ? { ...prev, favorite: !on } : prev))
      setSave({ kind: "error", text: patioErrorMessage(e) })
    }
  }, [])

  // leaving for another lobby: what is pending is saved first
  const switchTo = useCallback(async (id: string | null, savePending = true) => {
    flushKeep()
    if (savePending && cur.current?.dirty && ctx.current.canEdit && ctx.current.saver) await saveNow({ silent: true })
    setLobbyInUrl(id)
    await load(id)
  }, [flushKeep, saveNow, load])

  // a new Pátio of mine: a copy of the default one, or a generated one (kept here at once, so it reopens as made)
  const startNew = useCallback(async (creatorId: string, kind: NewPatioKind = 'default') => {
    flushKeep()
    if (cur.current?.dirty && ctx.current.canEdit && ctx.current.saver) await saveNow({ silent: true })
    loadSeq.current++
    const fresh = newPatio(creatorId, kind)
    const next = kind !== 'default' ? keepPatio({ ...fresh, dirty: true }) : fresh
    setLobbyInUrl(next.id)
    put(next)
    setRemote(null)
    setSave({ kind: "idle", text: "" })
    return next.id
  }, [flushKeep, saveNow])

  return { patio, remote, save, load, changeLayout, applyLiveLayout, adoptRevision, saveNow, resolveConflict, rename, favorite, switchTo, startNew, refreshRemote }
}
