// Local screen recording for all game modes (globe, match, online, Creative, Pátio).
// Captures the current browser tab via getDisplayMedia (optional tab audio + optional mic mixed via Web Audio)
// and downloads the recorded video locally when stopped. Preferences live per browser in localStorage.
import { msg } from './i18n'

export type RecordingQuality = 'high' | 'medium' | 'low'
export type RecordingFps = 30 | 60
export type RecordingFormat = 'auto' | 'mp4' | 'webm'

export interface RecordingPreferences {
  quality: RecordingQuality
  fps: RecordingFps
  format: RecordingFormat
  gameAudio: boolean
  mic: boolean
}

export type RecorderPhase = 'idle' | 'starting' | 'recording' | 'stopping'

export interface RecorderSnapshot {
  phase: RecorderPhase
  startedAt: number | null
}

export interface RecordingStartResult {
  ok: boolean
  cancelled?: boolean
  warning?: string
  error?: string
}

export const RECORDING_QUALITY_LEVELS: RecordingQuality[] = ['high', 'medium', 'low']
export const RECORDING_QUALITY_LABELS: Record<RecordingQuality, string> = {
  high: msg('Alta'),
  medium: msg('Média'),
  low: msg('Baixa'),
}

export const RECORDING_FPS_OPTIONS: RecordingFps[] = [30, 60]

export const RECORDING_FORMAT_OPTIONS: RecordingFormat[] = ['auto', 'mp4', 'webm']
export const RECORDING_FORMAT_LABELS: Record<RecordingFormat, string> = {
  auto: msg('Automático'),
  mp4: 'MP4',
  webm: 'WebM',
}

export const DEFAULT_RECORDING_PREFERENCES: RecordingPreferences = {
  quality: 'medium',
  fps: 30,
  format: 'auto',
  gameAudio: true,
  mic: false,
}

const STORAGE_KEY = 'chickenchess:recording-preferences:v1'
const IDLE_SNAPSHOT: RecorderSnapshot = { phase: 'idle', startedAt: null }

const isQuality = (value: unknown): value is RecordingQuality =>
  value === 'high' || value === 'medium' || value === 'low'

const isFps = (value: unknown): value is RecordingFps =>
  value === 30 || value === 60

const isFormat = (value: unknown): value is RecordingFormat =>
  value === 'auto' || value === 'mp4' || value === 'webm'

export function normalizeRecordingPreferences(raw: unknown): RecordingPreferences {
  const record = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  return {
    quality: isQuality(record.quality) ? record.quality : DEFAULT_RECORDING_PREFERENCES.quality,
    fps: isFps(record.fps) ? record.fps : DEFAULT_RECORDING_PREFERENCES.fps,
    format: isFormat(record.format) ? record.format : DEFAULT_RECORDING_PREFERENCES.format,
    gameAudio: typeof record.gameAudio === 'boolean' ? record.gameAudio : DEFAULT_RECORDING_PREFERENCES.gameAudio,
    mic: typeof record.mic === 'boolean' ? record.mic : DEFAULT_RECORDING_PREFERENCES.mic,
  }
}

export function recordingBitrates(quality: RecordingQuality): { videoBitsPerSecond: number; audioBitsPerSecond: number } {
  if (quality === 'high') return { videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 256_000 }
  if (quality === 'low') return { videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 128_000 }
  return { videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 192_000 }
}

export function recordingMimeTypes(
  format: RecordingFormat,
  hasAudio: boolean,
  isSupported?: (mime: string) => boolean,
): string[] {
  const check = isSupported ?? (mime => typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime))
  const opus = hasAudio ? ',opus' : ''
  const aac = hasAudio ? ',mp4a.40.2' : ''
  const webm = [`video/webm;codecs=vp8${opus}`, `video/webm;codecs=vp9${opus}`, 'video/webm']
  // avc3 carries updated H.264 parameters in the video when tab capture changes resolution.
  const mp4 = [`video/mp4;codecs=avc3${aac}`, `video/mp4;codecs=avc1${aac}`, 'video/mp4']
  // Auto favors VP8 for motion on a shared tab. Leave the H.264 profile/level to browsers recording MP4.
  return (format === 'mp4' ? [...mp4, ...webm] : [...webm, ...mp4]).filter(check)
}

export function formatRecordingDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

export function recordingFilename(ext: 'mp4' | 'webm', now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
  return `chickenchess-${stamp}.${ext}`
}

export function isScreenRecordingSupported(): boolean {
  return typeof window !== 'undefined'
    && typeof MediaRecorder !== 'undefined'
    && typeof navigator !== 'undefined'
    && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
}

// --- Preferences store ---

let cachedPrefs: RecordingPreferences | undefined
const prefListeners = new Set<() => void>()

function readPreferences(): RecordingPreferences {
  if (typeof window === 'undefined') return DEFAULT_RECORDING_PREFERENCES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? normalizeRecordingPreferences(JSON.parse(raw)) : DEFAULT_RECORDING_PREFERENCES
  } catch {
    return DEFAULT_RECORDING_PREFERENCES
  }
}

export const getServerRecordingPreferences = () => DEFAULT_RECORDING_PREFERENCES
export const getRecordingPreferences = () => cachedPrefs ??= readPreferences()

function publishPreferences(next: RecordingPreferences) {
  const prev = getRecordingPreferences()
  if (
    prev.quality === next.quality
    && prev.fps === next.fps
    && prev.format === next.format
    && prev.gameAudio === next.gameAudio
    && prev.mic === next.mic
  ) return
  cachedPrefs = next
  prefListeners.forEach(listener => listener())
}

function savePreferences(next: RecordingPreferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* Session preferences still work. */
  }
  publishPreferences(next)
}

export function setRecordingPreference<K extends keyof RecordingPreferences>(key: K, value: RecordingPreferences[K]) {
  savePreferences(normalizeRecordingPreferences({ ...getRecordingPreferences(), [key]: value }))
}

export function resetRecordingPreferences() {
  savePreferences(DEFAULT_RECORDING_PREFERENCES)
}

export function subscribeRecordingPreferences(listener: () => void) {
  prefListeners.add(listener)
  return () => { prefListeners.delete(listener) }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY || event.key === null) publishPreferences(readPreferences())
  })
}

// --- Active recorder store ---

let snapshot: RecorderSnapshot = IDLE_SNAPSHOT
const stateListeners = new Set<() => void>()
const errorListeners = new Set<(message: string) => void>()

let activeRecorder: MediaRecorder | null = null
let activeDisplayStream: MediaStream | null = null
let activeMicStream: MediaStream | null = null
let activeMixCtx: AudioContext | null = null

export const getServerRecorderSnapshot = () => IDLE_SNAPSHOT
export const getRecorderSnapshot = () => snapshot

export function subscribeRecorderState(listener: () => void) {
  stateListeners.add(listener)
  return () => { stateListeners.delete(listener) }
}

export function subscribeRecorderError(listener: (message: string) => void) {
  errorListeners.add(listener)
  return () => { errorListeners.delete(listener) }
}

function setSnapshot(next: RecorderSnapshot) {
  if (snapshot.phase === next.phase && snapshot.startedAt === next.startedAt) return
  snapshot = next
  stateListeners.forEach(listener => listener())
}

function emitError(message: string) {
  errorListeners.forEach(listener => listener(message))
}

function cleanupResources() {
  activeRecorder = null
  if (activeDisplayStream) {
    activeDisplayStream.getTracks().forEach(track => track.stop())
    activeDisplayStream = null
  }
  if (activeMicStream) {
    activeMicStream.getTracks().forEach(track => track.stop())
    activeMicStream = null
  }
  if (activeMixCtx) {
    const ctx = activeMixCtx
    activeMixCtx = null
    if (ctx.state !== 'closed') void ctx.close().catch(() => {})
  }
}

function triggerDownload(blob: Blob, ext: 'mp4' | 'webm') {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = recordingFilename(ext)
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function startRecording(): Promise<RecordingStartResult> {
  if (!isScreenRecordingSupported()) {
    return { ok: false, error: msg('Este navegador não suporta gravação de tela.') }
  }
  if (snapshot.phase !== 'idle') return { ok: false }

  const prefs = getRecordingPreferences()
  setSnapshot({ phase: 'starting', startedAt: null })

  const size = prefs.quality === 'low' ? { width: 1280, height: 720 }
    : prefs.quality === 'medium' ? { width: 1920, height: 1080 }
    : undefined
  let displayStream: MediaStream
  try {
    const options: DisplayMediaStreamOptions & Record<string, unknown> = {
      video: {
        frameRate: { ideal: prefs.fps, max: prefs.fps },
        ...(size && { width: { max: size.width }, height: { max: size.height } }),
        displaySurface: 'browser',
      },
      audio: prefs.gameAudio
        ? ({
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            suppressLocalAudioPlayback: false,
          } as MediaTrackConstraints)
        : false,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'include',
      systemAudio: 'include',
    }
    displayStream = await navigator.mediaDevices.getDisplayMedia(options)
  } catch (err) {
    setSnapshot(IDLE_SNAPSHOT)
    const name = err instanceof Error ? err.name : ''
    if (name === 'AbortError' || name === 'NotAllowedError') {
      return { ok: false, cancelled: true }
    }
    return { ok: false, error: msg('Não foi possível iniciar a gravação.') }
  }

  const [videoTrack] = displayStream.getVideoTracks()
  if (!videoTrack) {
    displayStream.getTracks().forEach(track => track.stop())
    setSnapshot(IDLE_SNAPSHOT)
    return { ok: false, error: msg('Não foi possível iniciar a gravação.') }
  }

  let micStream: MediaStream | null = null
  let warning: string | undefined
  if (prefs.mic) {
    try {
      if (typeof navigator.mediaDevices.getUserMedia === 'function') {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
      } else {
        warning = msg('Microfone indisponível; gravando sem microfone.')
      }
    } catch {
      warning = msg('Microfone indisponível; gravando sem microfone.')
    }
  }

  const displayAudioTracks = prefs.gameAudio ? displayStream.getAudioTracks() : []
  const micAudioTracks = micStream ? micStream.getAudioTracks() : []
  let finalAudioTracks: MediaStreamTrack[] = []
  let mixCtx: AudioContext | null = null

  if (displayAudioTracks.length > 0 && micAudioTracks.length > 0) {
    try {
      mixCtx = new AudioContext()
      if (mixCtx.state === 'suspended') {
        await mixCtx.resume().catch(() => {})
      }
      const dest = mixCtx.createMediaStreamDestination()
      mixCtx.createMediaStreamSource(new MediaStream(displayAudioTracks)).connect(dest)
      mixCtx.createMediaStreamSource(new MediaStream(micAudioTracks)).connect(dest)
      finalAudioTracks = dest.stream.getAudioTracks()
    } catch {
      if (mixCtx && mixCtx.state !== 'closed') void mixCtx.close().catch(() => {})
      mixCtx = null
      finalAudioTracks = displayAudioTracks
    }
  } else {
    finalAudioTracks = [...displayAudioTracks, ...micAudioTracks]
  }

  activeDisplayStream = displayStream
  activeMicStream = micStream
  activeMixCtx = mixCtx
  if (videoTrack.readyState === 'ended') {
    cleanupResources()
    setSnapshot(IDLE_SNAPSHOT)
    return { ok: false, cancelled: true }
  }

  const combined = new MediaStream([videoTrack, ...finalAudioTracks])
  const hasAudio = finalAudioTracks.length > 0
  const bitrates = recordingBitrates(prefs.quality)
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: bitrates.videoBitsPerSecond,
    ...(hasAudio ? { audioBitsPerSecond: bitrates.audioBitsPerSecond } : {}),
  }

  let started: { recorder: MediaRecorder; mimeType?: string } | undefined
  for (const mimeType of [...recordingMimeTypes(prefs.format, hasAudio), undefined]) {
    try {
      const recorder = new MediaRecorder(combined, { ...recorderOptions, mimeType })
      recorder.start(1000)
      started = { recorder, mimeType }
      break
    } catch {
      // A MIME can be supported in general but fail for the selected tracks or encoder.
    }
  }
  if (!started) {
    cleanupResources()
    setSnapshot(IDLE_SNAPSHOT)
    return { ok: false, error: msg('Não foi possível iniciar a gravação.') }
  }

  const { recorder, mimeType } = started
  activeRecorder = recorder
  const chunks: Blob[] = []
  let recordedMime = ''

  recorder.ondataavailable = event => {
    if (activeRecorder !== recorder || !event.data.size) return
    recordedMime ||= event.data.type
    chunks.push(event.data)
  }

  const save = () => {
    const mime = recordedMime || recorder.mimeType || mimeType || 'video/webm'
    const blob = new Blob(chunks, { type: mime })
    if (!blob.size) return false
    triggerDownload(blob, mime.startsWith('video/mp4') ? 'mp4' : 'webm')
    return true
  }
  const finish = (interrupted: boolean) => {
    if (activeRecorder !== recorder) return
    cleanupResources()
    setSnapshot(IDLE_SNAPSHOT)
    let saved = false
    try { saved = save() } catch { /* reported below */ }
    if (!saved) emitError(msg('Não foi possível salvar a gravação.'))
    else if (interrupted) emitError(msg('A gravação foi interrompida. O trecho gravado até aqui foi salvo.'))
  }

  // The encoder can fail mid-recording: what was already recorded is still saved.
  recorder.onerror = () => finish(true)
  recorder.onstop = () => finish(false)

  // If the user stops sharing from the browser's own floating bar, finalize and download cleanly.
  videoTrack.addEventListener('ended', () => {
    if (activeRecorder === recorder) stopRecording()
  }, { once: true })

  setSnapshot({ phase: 'recording', startedAt: Date.now() })
  return { ok: true, warning }
}

export function stopRecording() {
  const recorder = activeRecorder
  if (!recorder || snapshot.phase === 'stopping') return
  setSnapshot({ phase: 'stopping', startedAt: snapshot.startedAt })
  // An inactive recorder can still be delivering its final data and stop events.
  if (recorder.state === 'inactive') return
  try {
    recorder.stop()
  } catch {
    cleanupResources()
    setSnapshot(IDLE_SNAPSHOT)
    emitError(msg('Não foi possível salvar a gravação.'))
  }
}
