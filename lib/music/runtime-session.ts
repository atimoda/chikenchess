// Own the audio session: scheduler, mixer, gestures, cancellation and monitor lifecycle.
import type { Square } from 'chess.js'
import { ManualReverbCache } from './manual-reverb-cache'
import { SharedLoopReverb } from './shared-reverb'
import { instrumentFor } from './model'
import { MusicTransport } from './transport'
import { beatsPerBar } from './meter'
import { ReactionQueue } from './reaction-queue'
import { applyReactions } from './reactions'
import { soundQuality, subscribeQuality } from '../quality'
import { reportSchedulerLate, watchAudioOutput } from '../quality-monitor'
import { soundProfile } from './sound-profile'
import { DEFAULT_ARRANGEMENT, arrangementPosition, sectionStartCycle, sectionEndCycle } from './arrangement'
import { variationPosition } from './performance'
import { TeamMixer, createTeamMixes } from './team-mixer'
import { sampleRegistration, type SampleSource } from './sample-banks'
import { createMusicMonitor, type TrackFrame, type NoteEvent, type MusicMonitor } from './monitor'
import { voiceSpecs } from './voice-spec'
import { getSimultaneousPulses, subscribeSimultaneousPulses } from './pulse-preference'
import { compileVoice } from './pattern-compiler'
import { loadLibrary, ensureSample, loadedSamples } from './strudel-loader'
import type { Strudel, StrudelPattern, MusicSnapshot, MusicPulse, Preview, VoiceSpec } from './runtime-types'

/** Tries to submit one manual note before giving up on a main thread that never frees. */
const MANUAL_ATTEMPTS = 8
/** How late, in seconds, a manual note may reach its output and still sound whole. */
const MANUAL_LATE = .01

/** One owned scheduler, with shared loop effect buses and isolated temporary auditions. */
export class MusicRuntime {
  private api?: Strudel
  private preloadedApi?: Strudel
  private scheduler: any
  private scheduledLoops: unknown[] | undefined
  private targetBpm = 120
  private sourceState?: MusicSnapshot
  // "Qualidade e efeitos sonoros" (sound-profile.ts): buses, reverb, lite sound design (see voiceSpecs),
  // rule glides that land at once instead of every bar, polyphony and scheduler look-ahead.
  private profile = soundProfile(soundQuality())
  private get lite() { return this.profile.lite }
  private reactionQueue = new ReactionQueue(this.profile.lite)
  private rampBars = 0
  private state?: MusicSnapshot
  private preview: Preview | null = null
  // The requested note until it is really sounding: loading, unlocking audio or being resubmitted.
  private pendingNote: Preview | null = null
  // The piece was let go: its loop is back and the note only has its short tail left.
  private released = false
  private voices = new Map<string, VoiceSpec>()
  private ready?: Promise<void>
  private workletsReady?: Promise<void>
  private disposed = false
  private pageVisible = true
  private generation = 0
  private visualTimers = new Set<ReturnType<typeof setTimeout>>()
  private starting = false
  private pendingSeek?: number
  private queuedSectionId?: string
  private analyser?: AnalyserNode
  private teamMixer?: TeamMixer
  private manualReverbs = new ManualReverbCache()
  private sharedReverb?: SharedLoopReverb
  private sharedReverbOrbits = new WeakSet<object>()
  private preparedManualOrbits = new WeakSet<object>()
  private connectedOrbits = new Set<number>()
  // Sidechain targets: Superdough ducks the bus output gain, so their volume sits on a node after it.
  private duckVolumes = new Map<number, GainNode>()
  private visualInterval = 1 / 15
  private effectBuses: 2 | 4 = 4
  private visualBuckets = new Map<number, { events: Map<string, MusicPulse>; timer: ReturnType<typeof setTimeout> }>()
  private visualCursor = 0
  private compiled = new Map<string, { signature: string; pattern: StrudelPattern }>()
  private compiledBySpec = new WeakMap<VoiceSpec, StrudelPattern>()
  private loading = new Set<string>()
  private sampleErrors = new Set<string>()
  private monitorTimer?: ReturnType<typeof setInterval>
  private displayCache = new Map<string, { pattern: StrudelPattern; cycle: number; events: NoteEvent[]; haps: any[] }>()
  // When the last submitted manual note reached its orbit, if it did (see triggerPreview).
  private manualConnectedAt?: number
  private manualHit?: { voice: VoiceSpec; value: any; start: number; end: number }
  private releaseTimer?: ReturnType<typeof setTimeout>
  private unsubscribePulsePreference = subscribeSimultaneousPulses(() => this.clearVisuals())
  private unsubscribeQuality = subscribeQuality(() => this.applyQuality())

  constructor(private pulse: (events: readonly MusicPulse[]) => void, private error: (error: unknown) => void, readonly monitor: MusicMonitor = createMusicMonitor(), private onResolved?: (state: MusicSnapshot) => void) {}

  // Preload JS only. AudioContext is created/resumed from an interaction.
  preload() { void loadLibrary().then(api => { if (!this.disposed) this.preloadedApi = api }).catch(this.error) }

  async prepareSamples(sources: SampleSource[]) {
    const api = await loadLibrary()
    if (this.disposed) return
    this.preloadedApi = api
    const unique = new Map(sources.map(source => [sampleRegistration(source).sound, source]))
    await Promise.all([...unique.values()].map(source => ensureSample(api, source)))
    // Prepare assets only. Build the live graph from unlock(), inside a gesture.
  }

  async unlock(refreshTransport = true) {
    if (this.disposed || !this.pageVisible) return
    // initAudio can be waiting for resume after a prior, non-gesture Play update.
    // Resume now, within this pointer/key event, before waiting for that init.
    const context = (this.api ?? this.preloadedApi)?.getAudioContext()
    const resume = context?.state === 'suspended' ? context.resume() : Promise.resolve()
    if (!this.ready) this.ready = this.initialize().catch(error => { this.ready = undefined; throw error })
    try {
      await Promise.all([this.ready, resume])
      if (this.state && voiceSpecs(this.state, this.preview).some(voice => voice.controls.s === 'supersaw' || voice.instrument.distortion
        || Math.max(voice.instrument.driveRange?.first ?? 0, voice.instrument.driveRange?.second ?? 0) > 0)) {
        await this.workletsReady
      }
      if (this.disposed || !this.pageVisible) return
      const liveContext = this.api!.getAudioContext()
      if (liveContext.state !== 'running') await liveContext.resume()
      if (refreshTransport) this.refresh()
    } catch (error) { this.error(error) }
  }

  setPageVisible(visible: boolean) {
    if (this.pageVisible === visible || this.disposed) return
    this.pageVisible = visible
    if (!visible) {
      this.endAudition()
      this.scheduler?.stop()
      this.clearVisuals()
      if (this.api) {
        const ready = this.ready
        void (async () => {
          if (ready) await ready
          if (this.disposed || this.pageVisible || !this.api) return
          await this.api.getAudioContext().suspend()
          if (this.pageVisible) void this.unlock()
        })().catch(this.error)
      }
    } else if (this.api || this.state?.playing) {
      void this.unlock()
    }
  }

  private async initialize() {
    const s = await loadLibrary()
    if (this.disposed) return
    this.api = s
    const profile = this.profile
    this.visualInterval = 1 / profile.visualRate
    this.effectBuses = profile.effectBuses
    // Dry manual notes can start immediately. Distortion and supersaw need worklets;
    // unlock/output await it instead of creating an undefined processor.
    const workletsReady: Promise<void> = s.initAudio({ maxPolyphony: profile.polyphony })
    this.workletsReady = workletsReady
    void workletsReady.catch(this.error)
    if (this.disposed) return
    const context: AudioContext = s.getAudioContext()
    watchAudioOutput(context, true)
    this.analyser = context.createAnalyser()
    this.analyser.fftSize = 256
    this.teamMixer = new TeamMixer(context, this.analyser)
    // Média: one convolver for every loop bus (see shared-reverb.ts).
    if (profile.sharedReverb) this.sharedReverb = new SharedLoopReverb(context, [this.teamMixer.sides.w.bass, this.teamMixer.sides.b.bass])
    this.scheduler = new MusicTransport({
      onBoundary: (cycle: number) => {
        const transition = this.reactionQueue.advance(cycle)
        if (transition.changed) { this.rampBars = transition.bars; this.resolveState(); this.refresh() }
      },
      // More scheduling headroom on touch devices: a phone main thread can stall
      // for 150–250 ms (layout, GC, analysis) and an attack queued too late is
      // dropped or crackles. Fewer, larger queries also cut Strudel's per-query
      // cost. Manual notes keep their independent 30 ms response and the
      // monitor follows this latency.
      latency: profile.latency,
      interval: profile.interval,
      getTime: () => context.currentTime,
      onError: this.error,
      onLate: reportSchedulerLate,
      onTrigger: (hap: any, deadline: number, duration: number, cps: number, time: number) => {
        this.triggerLoop(hap, deadline, duration, cps, time)
      },
    })
    if (this.pendingSeek !== undefined) {
      this.scheduler.setMeter(beatsPerBar(this.state?.meter))
      this.scheduler.seek(this.pendingSeek)
      this.pendingSeek = undefined
    }
    this.startMonitor()
    // The level may have changed while the library was loading.
    this.applyQuality()
  }

  private startMonitor() {
    if (this.monitorTimer) clearInterval(this.monitorTimer)
    this.monitorTimer = setInterval(() => { if (this.scheduler?.started && this.monitor.hasSubscribers()) this.publishFrame() }, this.profile.monitorInterval)
  }

  /** A new sound level applies while playing. Buses and reverb routing are rebuilt, which cuts the
   * tails sounding at that moment once; notes, phase, tempo and the transport carry on. */
  private applyQuality() {
    const next = soundProfile(soundQuality()), previous = this.profile
    if (next === previous || this.disposed) return
    this.profile = next
    this.reactionQueue.instant = next.lite
    if (!this.api || !this.scheduler) return
    this.visualInterval = 1 / next.visualRate
    this.api.setMaxPolyphony?.(next.polyphony)
    this.scheduler.setTiming?.(next.latency, next.interval)
    if (this.monitorTimer) this.startMonitor()
    if (previous.effectBuses !== next.effectBuses || previous.sharedReverb !== next.sharedReverb) {
      for (const orbit of new Set([...this.voices.values()].filter(voice => !voice.manual).map(voice => voice.orbit))) this.removeOrbit(orbit)
      this.effectBuses = next.effectBuses
      this.sharedReverb?.dispose()
      this.sharedReverb = next.sharedReverb && this.teamMixer
        ? new SharedLoopReverb(this.api.getAudioContext(), [this.teamMixer.sides.w.bass, this.teamMixer.sides.b.bass]) : undefined
      this.sharedReverbOrbits = new WeakSet()
    }
    this.refresh()
  }

  private triggerLoop(hap: any, deadline: number, duration: number, cps: number, time: number) {
    const voice = this.voices.get(hap.value.ccVoice)
    if (!voice || voice.manual || (this.preview?.mode === 'manual' && !this.released && this.preview.id === voice.piece.id)) return
    // Baixa: loops go out dry, so no reverb send or convolver is built for them.
    const out = this.profile.reverb || !(Number(hap.value.room) > 0) ? hap : hap.withValue((value: any) => ({ ...value, room: 0 }))
    void this.output(out, deadline, duration, cps, time).catch(this.error)
    this.scheduleVisual(voice, time, duration)
  }

  private async output(hap: any, deadline: number, duration: number, cps: number, time: number, valid = () => true) {
    const generation = this.generation
    if (hap.value.distort !== undefined || hap.value.s === 'supersaw') {
      await this.workletsReady
      if (generation !== this.generation || this.disposed || !this.pageVisible || !valid()) return
    }
    if (!valid()) return
    // A bar query or processor setup can consume the lead. Superdough checks
    // the clock again after an async step even when the sample is cached.
    const now = this.api!.getAudioContext().currentTime
    if (now >= time + duration || now - time > .1) return
    const start = Math.max(time, now + .015)
    await this.api!.webaudioOutput(hap, deadline + (start - time), duration, cps, start)
    return start
  }

  update(state: MusicSnapshot) {
    const arrangementChanged = this.sourceState?.arrangement !== state.arrangement
    if (this.sourceState && (this.sourceState.playing && !state.playing || this.sourceState.title !== state.title || this.sourceState.meter !== state.meter)) {
      this.queuedSectionId = undefined
      this.scheduler?.cancelQueuedSeek?.()
    }
    if (this.sourceState && (this.sourceState.playing && !state.playing || this.sourceState.title !== state.title)) this.pendingSeek = undefined
    if (this.sourceState && (this.sourceState.title !== state.title || (this.sourceState.meter ?? '4/4') !== (state.meter ?? '4/4'))) {
      this.scheduler?.stop()
      this.clearVisuals()
      this.pendingSeek = undefined
    }
    this.sourceState = state
    const input=state.reactionInput
    this.targetBpm=input?.lockedBpm ?? (input?applyReactions(state,input.config,input.context).snapshot.bpm:state.bpm)
    this.rampBars=input ? this.reactionQueue.update(input.config,input.context,!!this.scheduler?.started&&state.playing,this.scheduler?.lastEnd??0,input.scope) : 0
    this.resolveState()
    this.refresh()
    if (arrangementChanged && this.queuedSectionId) {
      const id = this.queuedSectionId
      if (!state.arrangement?.sections.some(section => section.id === id)) {
        this.queuedSectionId = undefined
        this.scheduler?.cancelQueuedSeek?.()
        this.publishFrame()
      } else if (this.scheduler?.queuedSeekCycle !== undefined || !state.playing) this.queueSection(id)
    }
  }
  private resolveState() {
    if(!this.sourceState)return
    const input=this.sourceState.reactionInput
    const resolved=input?applyReactions(this.sourceState,input.config,input.context,this.reactionQueue.entries,this.reactionQueue.rampStates()):undefined
    this.state=resolved?{...resolved.snapshot,reactionDescriptions:resolved.descriptions}:this.sourceState
    if(input?.lockedBpm!==undefined){this.state={...this.state,bpm:input.lockedBpm};this.rampBars=0}
    const soloIds = this.sourceState.soloIds?.length ? this.sourceState.soloIds : this.sourceState.soloId ? [this.sourceState.soloId] : []
    if (soloIds.length) {
      const instruments = this.state.instruments ? { ...this.state.instruments } : undefined
      for (const id of soloIds) {
        const instrument = instruments?.[id]
        if (instrument) instruments![id] = { ...instrument, loopEnabled: true }
      }
      this.state = {
        ...this.state,
        soloId: soloIds.length === 1 ? soloIds[0] : null,
        soloIds,
        instruments,
        pieces: this.state.pieces.map(piece => ({ ...piece, active: soloIds.includes(piece.id) })),
      }
    }
    this.onResolved?.(this.state)
  }
  private transportFrame(cycle=this.scheduler?.cycle??this.pendingSeek??0) {
    if (this.state?.playing && this.scheduler?.pendingSeekTarget === undefined) this.queuedSectionId = undefined
    const position = arrangementPosition(this.state?.arrangement ?? DEFAULT_ARRANGEMENT,cycle,beatsPerBar(this.state?.meter))
    const sequence = this.state?.harmony === 'kit' ? position.section.harmony : undefined
    const localBar = Math.floor(position.progress * position.section.beats / beatsPerBar(this.state?.meter))
    return { bpm:this.scheduler?.started ? this.scheduler?.tempo?.bpmAt(cycle)??this.state?.bpm??120 : this.state?.bpm??120,
      targetBpm:this.targetBpm, meter:this.state?.meter??'4/4', scale:this.state?.scale??[], harmony:this.state?.harmony??'static',
      harmonicRoot: sequence?.[localBar % sequence.length], authoredHarmony: !!sequence, sectionLabel:position.section.label, nextSectionId:this.queuedSectionId,
      ramp:this.scheduler?.started?this.scheduler?.tempo?.transition(cycle):undefined,
      pending:[...this.reactionQueue.pending].map(([id,p])=>({id,cycle:p.cycle,trigger:p.entry.rule.trigger})) }
  }

  /** Jump the shared clock, cancel old attacks/tails and keep Play/Pause intact. */
  seekSection(id: string) {
    if (!this.state || this.disposed) return false
    const cycle = sectionStartCycle(this.state.arrangement ?? DEFAULT_ARRANGEMENT,id,beatsPerBar(this.state.meter))
    if (cycle === undefined) return false
    this.queuedSectionId = undefined
    this.endAudition()
    this.clearVisuals()
    this.displayCache.clear()
    for (const orbit of new Set([...this.voices.values()].filter(voice => !voice.manual).map(voice => voice.orbit))) this.removeOrbit(orbit)
    this.reactionQueue.rebase(cycle)
    if (!this.scheduler) this.pendingSeek = cycle
    // Reconnect the replacement buses before seek schedules its first attack.
    this.refresh()
    this.scheduler?.seek(cycle)
    this.publishFrame()
    return true
  }

  /** Queue one destination at the current section's unscheduled end. */
  queueSection(id: string) {
    if (!this.state || this.disposed || !this.pageVisible) return false
    const plan = this.state.arrangement ?? DEFAULT_ARRANGEMENT, pulses = beatsPerBar(this.state.meter)
    const target = sectionStartCycle(plan, id, pulses)
    if (target === undefined) return false
    if (!this.state.playing || !this.scheduler?.started) {
      const selected = this.seekSection(id)
      if (selected) { this.queuedSectionId = id; this.refresh() }
      return selected
    }
    // Never rewrite attacks already handed to Web Audio. A click arriving after
    // the scheduling cutoff targets the end of the next schedulable section.
    const end = sectionEndCycle(plan, Math.max(this.scheduler.schedulingCycle, this.scheduler.lastEnd), pulses)
    const queued = this.scheduler.queueSeek(end, target, () => {
      this.reactionQueue.rebase(target)
      this.displayCache.clear()
    })
    if (queued) { this.queuedSectionId = id; this.publishFrame() }
    return queued
  }

  audition(id: string, square: Square, mode: Preview['mode'] = 'manual') {
    if (this.released) this.endAudition()
    if (mode === 'manual' && this.preview && this.preview.mode !== 'manual') this.endAudition()
    if (this.preview?.id === id && this.preview.square === square && this.preview.mode === mode) return
    const crossing = mode === 'manual' && this.preview?.mode === 'manual' && this.preview.id === id && !!this.api && !!this.scheduler
    const requested = { id, square, mode }
    // Keep the dedicated manual orbit connected while crossing squares. Rebuilding
    // its reverb/output graph for every cell caused a hitch and could drop attacks.
    if (this.preview?.mode === 'manual' && !crossing) this.stopManualHit()
    this.preview = requested
    // Manual notes never rebuild patterns or touch the musical clock. Suppress
    // the held piece's future loop attacks at output, preserving everyone else's phase.
    if (mode !== 'manual') this.refresh()
    // A short immediate note gives tactile feedback even before the next onset.
    // Only the latest square waits for audio/sample loading. Letting go keeps it
    // waiting, so a first click always sounds, even late; an explicit cancel or a
    // new gesture discards it.
    this.pendingNote = requested
    const source = this.state?.instruments?.[id]?.source
    const sampleLoaded = source?.kind !== 'sample' || loadedSamples.has(sampleRegistration(source).sound)
    if (this.api?.getAudioContext().state === 'running' && sampleLoaded) {
      void this.triggerPreview(requested).catch(this.error).finally(() => this.settleNote(requested))
      return
    }
    const ready = this.api?.getAudioContext().state === 'running' ? Promise.resolve() : this.unlock(mode !== 'manual')
    void ready.then(async () => {
      const source = this.state?.instruments?.[id]?.source
      if (source?.kind === 'sample' && this.api && !loadedSamples.has(sampleRegistration(source).sound)) await ensureSample(this.api, source)
      if (this.pendingNote === requested) await this.triggerPreview(requested)
    }).catch(this.error).finally(() => this.settleNote(requested))
  }

  /** The note is sounding (or failed): a piece already let go starts its tail only now. */
  private settleNote(requested: Preview) {
    if (this.pendingNote !== requested) return
    this.pendingNote = null
    if (this.released) this.startTail()
  }

  private startTail() {
    this.releaseTimer = setTimeout(() => this.endAudition(), 500)
  }

  endAudition() {
    if (this.releaseTimer) clearTimeout(this.releaseTimer)
    this.releaseTimer = undefined
    this.released = false
    const wasPattern = this.preview && this.preview.mode !== 'manual'
    this.pendingNote = null
    this.stopManualHit()
    this.preview = null
    if (wasPattern) this.refresh()
    else this.publishFrame()
  }

  releaseAudition() {
    if (this.preview?.mode !== 'manual' || this.released) return
    // A tap can end before its attack was submitted. Keep the last manual note
    // alive briefly, counting from when it sounds; a new gesture or an explicit
    // cancel ends it immediately.
    this.released = true
    if (!this.pendingNote) this.startTail()
    this.publishFrame()
  }

  private stopManualHit() {
    if (this.manualHit) this.removeOrbit(this.manualHit.voice.orbit)
    this.manualHit = undefined
  }

  private async triggerPreview(requested: Preview) {
    if (!this.api || !this.state || this.disposed || !this.pageVisible) return
    // Build from the requested square as the pointer may already be up by the
    // time the browser grants audio access on the first interaction.
    const voice = voiceSpecs({ ...this.state, pieces: this.state.pieces.filter(p => p.id === requested.id) }, requested, this.effectBuses, this.lite)[0]
    if (!voice) return
    const pattern = voice.manual ? compileVoice(this.api, voice) : this.patternFor(voice)
    const hap = pattern.queryArc(0, voice.manual ? 1 : 4).find((h: any) => h.hasOnset())
    if (!hap) return
    const duration = voice.manual ? Math.max(.16, voice.instrument.attack + .2) : .12
    const cps = this.state.bpm / (60 * beatsPerBar(this.state.meter))
    if (!voice.manual) {
      const time = this.api.getAudioContext().currentTime + 0.03
      this.scheduleVisual(voice, time, duration)
      await this.output(hap, 0, duration, cps, time)
      return
    }
    // Superdough awaits between receiving a note and starting it, and drops the attack
    // when its start time passed meanwhile. The first click on a piece also selects it,
    // and that render can hold the main thread longer than the lead: submit it again
    // until it is in time, with more lead at each try.
    for (let attempt = 0; attempt < MANUAL_ATTEMPTS; attempt++) {
      // A previous manual note's orbit was detached when entering this square.
      // Reattach the new note to the current mix before submitting its attack, and
      // only then read the clock.
      this.connectVoice(voice)
      const time = this.api.getAudioContext().currentTime + Math.min(.2, .03 * 2 ** attempt)
      const hit = { voice, value: hap.value, start: time, end: time + duration }
      this.manualHit = hit
      this.manualConnectedAt = undefined
      const submitted = this.output(hap, 0, duration, cps, time, () => this.manualHit === hit)
      // Panels re-render synchronously on a monitor change; letting them run before
      // Superdough resumes from its awaits pushed the attack past its start time.
      this.publishFrame(true)
      const start = await submitted
      if (this.manualHit !== hit || this.disposed) return
      const connectedAt: number | undefined = this.manualConnectedAt
      if (connectedAt !== undefined && start !== undefined) {
        // Connected well after its start, the envelope of a short hit (a hi-hat) is already over.
        if (connectedAt - start <= MANUAL_LATE || attempt === MANUAL_ATTEMPTS - 1) {
          this.scheduleVisual(voice, start, duration)
          return
        }
        // Cut what is left of it, so the next try never doubles the note.
        this.stopManualHit()
      }
    }
  }

  private patternFor(voice: VoiceSpec) {
    const sameSpec = this.compiledBySpec.get(voice)
    if (sameSpec) return sameSpec
    const signature = JSON.stringify(voice)
    const cached = this.compiled.get(voice.key)
    if (cached?.signature === signature) { this.compiledBySpec.set(voice, cached.pattern); return cached.pattern }
    const pattern = compileVoice(this.api!, voice)
    this.compiled.set(voice.key, { signature, pattern })
    this.compiledBySpec.set(voice, pattern)
    return pattern
  }

  private sampleReady(voice: VoiceSpec) {
    const source = voice.instrument.source
    if (source?.kind !== 'sample') return true
    const key = sampleRegistration(source).sound
    if (loadedSamples.has(key)) return true
    if (!this.loading.has(key) && !this.sampleErrors.has(key)) {
      this.loading.add(key)
      void ensureSample(this.api!, source).then(() => {
        this.loading.delete(key)
        if (!this.disposed) this.refresh()
      }).catch(error => {
        this.loading.delete(key); this.sampleErrors.add(key)
        this.error(new Error(`Falha ao carregar ${source.asset}: ${String(error)}`))
      })
    }
    return false
  }

  private publishFrame(later = false) {
    if (!this.api || !this.scheduler || !this.state || this.disposed) return
    try {
      // Cyclist's lastBegin/lastTick describe the queued interval; subtract its
      // output latency so the display follows audible time, including BPM edits.
      const cycle = this.scheduler.started ? Math.max(0, this.scheduler.lastBegin + (this.api.getAudioContext().currentTime - this.scheduler.lastTick - this.scheduler.latency) * this.scheduler.cps) : this.scheduler.cycle
      const cycleIndex = Math.floor(cycle)
      const section = arrangementPosition(this.state.arrangement ?? DEFAULT_ARRANGEMENT,cycle,beatsPerBar(this.state.meter)).index
      const tracks: Record<string, TrackFrame> = {}
      const soloIds = this.state.soloIds?.length ? this.state.soloIds : this.state.soloId ? [this.state.soloId] : []
      for (const piece of this.state.pieces) {
        const manual = this.preview?.mode === 'manual' && !this.released && this.preview.id === piece.id
        const voice = manual ? this.manualHit?.voice : this.voices.get(`${piece.id}:preview`) ?? this.voices.get(`${piece.id}:loop`)
        const instrument = this.state.instruments?.[piece.id] ?? instrumentFor(piece)
        const source = instrument.source
        const sampleKey = source?.kind === 'sample' ? sampleRegistration(source).sound : ''
        const empty = { notes: [], events: [], values: {} }
        if (!manual && !(this.preview?.id === piece.id && this.preview.mode !== 'manual')) {
          if (soloIds.length && !soloIds.includes(piece.id)) { tracks[piece.id] = { ...empty, status: 'solo-muted' }; continue }
          if (!piece.active || instrument.loopEnabled === false) { tracks[piece.id] = { ...empty, status: 'inactive' }; continue }
          if (!this.state.playing) { tracks[piece.id] = { ...empty, status: 'paused' }; continue }
          if (!variationPosition(instrument,section,cycle,beatsPerBar(this.state.meter),this.state.sectionOverrides?.[piece.id],this.state.arrangement).present) { tracks[piece.id] = {...empty,status:'masked'};continue }
        }
        if (this.sampleErrors.has(sampleKey)) { tracks[piece.id] = { ...empty, status: 'error' }; continue }
        if (this.loading.has(sampleKey)) { tracks[piece.id] = { ...empty, status: 'loading' }; continue }
        if (!voice) { tracks[piece.id] = { ...empty, manual, status: 'rest' }; continue }
        if (voice.manual) {
          const hit = this.manualHit
          const now = this.api.getAudioContext().currentTime
          const sounding = hit?.voice.key === voice.key && now >= hit.start && now < hit.end
          const note = voice.unpitched ? null : Number(hit?.value.note)
          const start = hit ? cycle + (hit.start - now) * this.scheduler.cps : 0
          const end = hit ? cycle + (hit.end - now) * this.scheduler.cps : 0
          tracks[piece.id] = { ...empty, manual: true, status: sounding ? 'note' : 'rest', notes: sounding ? [note] : [],
            events: hit && end > cycleIndex && start < cycleIndex + 1 ? [{ start: Math.max(cycleIndex, start), end: Math.min(cycleIndex + 1, end), note, gain: Number(hit.value.gain) }] : [] }
          continue
        }
        const pattern = this.patternFor(voice)
        let cached = this.displayCache.get(voice.key)
        if (!cached || cached.pattern !== pattern || cached.cycle !== cycleIndex) {
          // The same bar the transport queried to schedule the notes, when it still holds it.
          const cps = this.state.bpm / (60 * beatsPerBar(this.state.meter))
          const haps: any[] = this.scheduler.barHaps?.(pattern, cycleIndex, cps) ?? pattern.queryArc(cycleIndex, cycleIndex + 1, { _cps: cps })
          const events: NoteEvent[] = haps.slice(0, 128).map((hap: any) => ({
            start: Math.max(cycleIndex, Number(hap.whole?.begin ?? hap.part.begin)),
            end: Math.min(cycleIndex + 1, Number(hap.whole?.end ?? hap.part.end)),
            note: voice.unpitched ? null : Number(hap.value.note),
            gain: Number(hap.value.gain ?? 1) * Number(hap.value.velocity ?? 1),
          }))
          cached = { pattern, cycle: cycleIndex, events, haps }
          this.displayCache.set(voice.key, cached)
        }
        if (!cached) continue
        const sounding = cached.haps.filter((hap: any) => Number(hap.whole?.begin ?? hap.part.begin) <= cycle && Number(hap.whole?.end ?? hap.part.end) > cycle && Number(hap.value.gain ?? 1) * Number(hap.value.velocity ?? 1) > 0)
        const last = sounding[0]?.value
        tracks[piece.id] = {
          status: sounding.length ? 'note' : 'rest',
          notes: sounding.map((hap: any) => voice.unpitched ? null : Number(hap.value.note)), events: cached.events,
          values: last ? { gain: Number(last.gain) * Number(last.velocity ?? 1), lpf: Number(last.cutoff ?? last.lpf), pan: Number(last.pan), room: Number(last.room), delay: Number(last.delay) } : {},
        }
      }
      this.monitor.publish({ running: this.scheduler.started, cycle, beat: Math.floor((cycle % 1) * beatsPerBar(this.state.meter)) + 1, section, tracks, transport: this.transportFrame(cycle) }, later)
    } catch (error) { this.error(error) }
  }

  private scheduleVisual(voice: VoiceSpec, time: number, duration: number) {
    const generation = this.generation
    const event = { id: voice.piece.id, square: voice.square, preview: voice.preview, duration }
    // Group simultaneous attacks at their scheduled time. The single-flash
    // mode retains the coarser visual cadence and rotates its chosen voice.
    if (!voice.preview) {
      const simultaneous = getSimultaneousPulses()
      const bucketId = simultaneous ? time : Math.floor(time / this.visualInterval)
      const pending = this.visualBuckets.get(bucketId)
      if (pending) {
        pending.events.set(voice.key, event)
        return
      }
      const events = new Map([[voice.key, event]])
      const timer = setTimeout(() => {
        this.visualTimers.delete(timer)
        this.visualBuckets.delete(bucketId)
        if (this.disposed || generation !== this.generation) return
        const candidates = [...events.entries()].filter(([key, pulse]) => this.voices.get(key)?.square === pulse.square).map(([, value]) => value)
        if (!candidates.length) return
        this.pulse(simultaneous ? candidates : [candidates[this.visualCursor++ % candidates.length]])
      }, Math.max(0, (time - this.api!.getAudioContext().currentTime) * 1000))
      this.visualBuckets.set(bucketId, { events, timer })
      this.visualTimers.add(timer)
      return
    }
    const timer = setTimeout(() => {
      this.visualTimers.delete(timer)
      const current = voice.manual ? this.manualHit?.voice : this.voices.get(voice.key)
      if (this.disposed || generation !== this.generation || !current || current.manual !== voice.manual || current.square !== voice.square) return
      this.pulse([event])
    }, Math.max(0, (time - this.api!.getAudioContext().currentTime) * 1000))
    this.visualTimers.add(timer)
  }

  private removeOrbit(orbit: number) {
    const controller = this.api?.getSuperdoughAudioController()
    // Manual previews own an orbit. Loop buses are removed only after their last
    // voice leaves, so one capture never disconnects a surviving peer.
    controller?.nodes[orbit]?.disconnect()
    if (controller) delete controller.nodes[orbit]
    this.duckVolumes.get(orbit)?.disconnect()
    this.duckVolumes.delete(orbit)
    this.connectedOrbits.delete(orbit)
  }

  private connectVoice(voice: VoiceSpec, loopCount = [...this.voices.values()].filter(v => !v.preview).length) {
    if (!this.api || !this.state) return
    const orbit = this.api.getSuperdoughAudioController().getOrbit(voice.orbit, [0, 1])
    if (!voice.manual && this.sharedReverb && orbit.getReverb && !this.sharedReverbOrbits.has(orbit)) {
      this.sharedReverb.attach(orbit)
      this.sharedReverbOrbits.add(orbit)
    }
    if (voice.manual && !this.preparedManualOrbits.has(orbit)) {
      if (orbit.getReverb) this.manualReverbs.attach(orbit, this.api.getAudioContext())
      // Superdough reaches the output only for a note it did not drop.
      const connectToOutput = orbit.connectToOutput.bind(orbit)
      orbit.connectToOutput = (node: AudioNode) => { this.manualConnectedAt = this.api!.getAudioContext().currentTime; connectToOutput(node) }
      this.preparedManualOrbits.add(orbit)
    }
    if (!this.connectedOrbits.has(voice.orbit) && this.analyser) {
      let output: AudioNode = orbit.output
      if (voice.ownBus) {
        // Superdough connects every new orbit directly to destination; disconnect it
        // first so private/sidechain buses cannot bypass TeamMixer and master volume.
        orbit.output.disconnect()
        const volume = this.api.getAudioContext().createGain()
        orbit.output.connect(volume)
        this.duckVolumes.set(voice.orbit, volume)
        output = volume
      }
      if (this.teamMixer) this.teamMixer.connect(output, voice.piece.color)
      else output.connect(this.analyser)
      this.connectedOrbits.add(voice.orbit)
    }
    const attenuation = Math.min(1, Math.sqrt(10 / Math.max(1, loopCount)))
    const volume = this.duckVolumes.get(voice.orbit)?.gain ?? orbit.output.gain
    // Apply master volume on TeamMixer (post-duck) so sidechain duck ramps cannot override it.
    const level = this.teamMixer ? attenuation : this.state.volume * attenuation
    volume.setTargetAtTime(level, this.api.getAudioContext().currentTime, .015)
    if (!voice.manual) this.sharedReverb?.setLevel(level)
  }

  private refresh() {
    if (!this.state || this.disposed) return
    if (!this.api || !this.scheduler) {
      const cycle = this.pendingSeek ?? 0
      const soloIds = this.state.soloIds?.length ? this.state.soloIds : this.state.soloId ? [this.state.soloId] : []
      this.monitor.publish({ running: false, cycle, beat: Math.floor((cycle % 1) * beatsPerBar(this.state.meter)) + 1, section: arrangementPosition(this.state.arrangement ?? DEFAULT_ARRANGEMENT,cycle,beatsPerBar(this.state.meter)).index, transport: this.transportFrame(cycle), tracks: Object.fromEntries(this.state.pieces.map(piece => [piece.id, {
        status: soloIds.length && !soloIds.includes(piece.id) ? 'solo-muted' : piece.active && this.state!.instruments?.[piece.id]?.loopEnabled !== false ? 'paused' : 'inactive', notes: [], events: [], values: {},
      }])) })
      return
    }
    try {
      const loopPreview = this.preview?.mode === 'manual' ? null : this.preview
      const specs = voiceSpecs(this.pageVisible ? this.state : { ...this.state, playing: false }, this.pageVisible ? loopPreview : null, this.effectBuses, this.lite)
        .filter(voice => (voice.preview || voice.instrument.loopEnabled !== false) && this.sampleReady(voice))
      // Compile first: invalid edits must not tear down the last valid voices.
      const loops = specs.filter(voice => !voice.manual)
      const compiledLoops = loops.map(v => this.patternFor(v))
      const changed = !this.scheduledLoops || compiledLoops.length !== this.scheduledLoops.length || compiledLoops.some((p, i) => p !== this.scheduledLoops![i])
      const next = new Map(specs.map(v => [v.key, v]))
      const nextOrbits = new Set([...next.values()].map(voice => voice.orbit))
      const previousOrbits = new Set([...this.voices.values()].map(voice => voice.orbit))
      for (const orbit of previousOrbits) if (!nextOrbits.has(orbit)) this.removeOrbit(orbit)
      this.voices = next
      for (const key of this.compiled.keys()) if (!next.has(key)) { this.compiled.delete(key); this.displayCache.delete(key) }
      this.teamMixer?.update(this.state.teamMixes ?? createTeamMixes(), this.state.volume)
      const loopCount = specs.filter(v => !v.preview).length
      for (const voice of specs) this.connectVoice(voice, loopCount)
      this.scheduler.setMeter?.(beatsPerBar(this.state.meter))
      this.scheduler.setCps(this.state.bpm / (60 * beatsPerBar(this.state.meter)), this.rampBars)
      this.rampBars = 0
      if (changed) {
        // The transport keeps each voice's queried bars, so only the voices that changed are asked again.
        if (this.scheduler.setPatterns) this.scheduler.setPatterns(compiledLoops)
        else void this.scheduler.setPattern(compiledLoops.length ? this.api.stack(...compiledLoops) : this.api.silence)
        this.scheduledLoops = compiledLoops
      }
      const shouldRun = this.pageVisible && (this.state.playing || specs.length > 0)
      if (shouldRun && !this.scheduler.started && !this.starting) {
        this.starting = true
        void this.scheduler.start().then(() => {
          this.starting = false
          if (this.disposed || (!this.state?.playing && !this.voices.size)) {
            this.scheduler.stop()
            this.clearVisuals()
          }
          this.publishFrame()
        }).catch((error: unknown) => { this.starting = false; this.error(error) })
      } else if (!shouldRun && this.scheduler.started) {
        this.scheduler.stop()
        this.clearVisuals()
      }
      this.publishFrame()
    } catch (error) { this.error(error) }
  }

  getFrequencyData(data: Uint8Array<ArrayBuffer>) {
    if (this.analyser) this.analyser.getByteFrequencyData(data)
    else data.fill(0)
  }

  getTeamFrequencyData(color: 'w' | 'b', data: Uint8Array<ArrayBuffer>) {
    if (this.teamMixer) this.teamMixer.getTeamFrequencyData(color, data)
    else if (this.analyser) this.analyser.getByteFrequencyData(data)
    else data.fill(0)
  }

  private clearVisuals() {
    this.generation++
    this.visualTimers.forEach(clearTimeout)
    this.visualTimers.clear()
    this.visualBuckets.clear()
    this.pulse([])
  }
  dispose() {
    this.disposed = true
    this.unsubscribePulsePreference()
    this.unsubscribeQuality()
    if (this.releaseTimer) clearTimeout(this.releaseTimer)
    this.releaseTimer = undefined
    this.pendingNote = null
    this.stopManualHit()
    this.scheduler?.stop()
    if (this.monitorTimer) clearInterval(this.monitorTimer)
    this.clearVisuals()
    for (const orbit of new Set([...this.voices.values()].map(voice => voice.orbit))) this.removeOrbit(orbit)
    this.voices.clear()
    this.manualReverbs.clear()
    this.sharedReverb?.dispose()
    this.sharedReverb = undefined
    this.compiled.clear()
    this.displayCache.clear()
    this.analyser?.disconnect()
    this.teamMixer?.dispose()
  }
}
