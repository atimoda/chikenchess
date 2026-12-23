const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const {
  DEFAULT_RECORDING_PREFERENCES,
  normalizeRecordingPreferences,
  recordingBitrates,
  recordingMimeTypes,
  formatRecordingDuration,
  recordingFilename,
  getRecordingPreferences,
  getRecorderSnapshot,
  resetRecordingPreferences,
  setRecordingPreference,
  startRecording,
  stopRecording,
  subscribeRecorderError,
  subscribeRecordingPreferences,
} = loadTs('lib/screen-recorder.ts')

test('normalizeRecordingPreferences falls back to defaults on invalid or missing fields', () => {
  assert.deepEqual(normalizeRecordingPreferences(null), DEFAULT_RECORDING_PREFERENCES)
  assert.deepEqual(normalizeRecordingPreferences({ quality: 'ultra', fps: 120, format: 'avi', gameAudio: 'yes', mic: 1 }), DEFAULT_RECORDING_PREFERENCES)
  assert.deepEqual(
    normalizeRecordingPreferences({ quality: 'high', fps: 60, format: 'mp4', gameAudio: false, mic: true }),
    { quality: 'high', fps: 60, format: 'mp4', gameAudio: false, mic: true },
  )
})

test('recordingBitrates returns ascending bitrates across low, medium and high quality', () => {
  const low = recordingBitrates('low')
  const medium = recordingBitrates('medium')
  const high = recordingBitrates('high')
  assert.ok(low.videoBitsPerSecond < medium.videoBitsPerSecond)
  assert.ok(medium.videoBitsPerSecond < high.videoBitsPerSecond)
  assert.ok(low.audioBitsPerSecond < medium.audioBitsPerSecond)
  assert.ok(medium.audioBitsPerSecond < high.audioBitsPerSecond)
})

test('recording tries VP8 first in Auto, keeps explicit MP4 first, and skips unsupported types', () => {
  const vp8 = 'video/webm;codecs=vp8,opus'
  const avc3 = 'video/mp4;codecs=avc3,mp4a.40.2'
  const avc1 = 'video/mp4;codecs=avc1,mp4a.40.2'
  const supported = mime => mime === vp8 || mime === avc3 || mime === avc1
  assert.deepEqual(recordingMimeTypes('auto', true, supported), [vp8, avc3, avc1])
  assert.deepEqual(recordingMimeTypes('webm', true, supported), [vp8, avc3, avc1])
  assert.deepEqual(recordingMimeTypes('mp4', true, supported), [avc3, avc1, vp8])
  assert.deepEqual(recordingMimeTypes('auto', false, mime => mime === 'video/mp4;codecs=avc1'), ['video/mp4;codecs=avc1'])
  assert.deepEqual(recordingMimeTypes('auto', true, () => false), [])
})

test('formatRecordingDuration formats mm:ss and h:mm:ss', () => {
  assert.equal(formatRecordingDuration(-500), '00:00')
  assert.equal(formatRecordingDuration(0), '00:00')
  assert.equal(formatRecordingDuration(9_400), '00:09')
  assert.equal(formatRecordingDuration(65_000), '01:05')
  assert.equal(formatRecordingDuration(3_661_000), '1:01:01')
})

test('recordingFilename builds a timestamped filename with extension', () => {
  const date = new Date(2026, 11, 16, 18, 5, 9)
  assert.equal(recordingFilename('mp4', date), 'chickenchess-2026-12-16-18-05-09.mp4')
  assert.equal(recordingFilename('webm', date), 'chickenchess-2026-12-16-18-05-09.webm')
})

test('setRecordingPreference updates state and notifies subscribers', () => {
  let calls = 0
  const unsub = subscribeRecordingPreferences(() => { calls++ })
  try {
    setRecordingPreference('fps', 60)
    assert.equal(getRecordingPreferences().fps, 60)
    assert.equal(calls, 1)
    setRecordingPreference('fps', 60)
    assert.equal(calls, 1)
    setRecordingPreference('mic', true)
    assert.equal(getRecordingPreferences().mic, true)
    assert.equal(calls, 2)
    resetRecordingPreferences()
    assert.deepEqual(getRecordingPreferences(), DEFAULT_RECORDING_PREFERENCES)
    assert.equal(calls, 3)
    resetRecordingPreferences()
    assert.equal(calls, 3)
  } finally {
    unsub()
    resetRecordingPreferences()
  }
})

test('recorder retries a rejected start and saves the actual format when sharing ends', async t => {
  const attempts = []
  const downloads = []
  let recorder
  const video = new EventTarget()
  video.readyState = 'live'
  video.kind = 'video'
  video.stop = () => { video.readyState = 'ended' }
  class Stream {
    constructor(tracks) { this.tracks = tracks }
    getTracks() { return this.tracks }
    getVideoTracks() { return this.tracks.filter(track => track.kind === 'video') }
    getAudioTracks() { return this.tracks.filter(track => track.kind === 'audio') }
  }
  class Recorder {
    static isTypeSupported = mime => mime === 'video/mp4;codecs=avc1'
    constructor(stream, options) {
      assert.deepEqual(stream.getTracks(), [video])
      this.mimeType = options.mimeType ?? ''
      this.state = 'inactive'
      attempts.push(options)
    }
    start() {
      if (this.mimeType) throw new DOMException('Encoder unavailable', 'NotSupportedError')
      this.state = 'recording'
      recorder = this
    }
  }
  const stored = new Map()
  const globals = {
    window: { localStorage: { setItem: (key, value) => stored.set(key, value) }, setTimeout: callback => callback() },
    navigator: {
      mediaDevices: {
        async getDisplayMedia({ video: constraints }) {
          assert.deepEqual(constraints, {
            frameRate: { ideal: 30, max: 30 },
            width: { max: 1280 },
            height: { max: 720 },
            displaySurface: 'browser',
          })
          return new Stream([video])
        },
      },
    },
    MediaStream: Stream,
    MediaRecorder: Recorder,
    document: {
      body: { appendChild() {} },
      createElement: () => ({ style: {}, click() { downloads.push(this.download) }, remove() {} }),
    },
  }
  const previous = new Map(Object.keys(globals).map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  t.after(() => {
    resetRecordingPreferences()
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
  })

  setRecordingPreference('format', 'mp4')
  setRecordingPreference('quality', 'low')
  assert.equal((await startRecording()).ok, true)
  assert.deepEqual(attempts, [
    { mimeType: 'video/mp4;codecs=avc1', videoBitsPerSecond: 2_500_000 },
    { mimeType: undefined, videoBitsPerSecond: 2_500_000 },
  ])

  recorder.state = 'inactive' // The browser queued the final data before the track's ended event.
  video.dispatchEvent(new Event('ended'))
  stopRecording()
  assert.equal(getRecorderSnapshot().phase, 'stopping')
  recorder.ondataavailable({ data: new Blob(['clip'], { type: 'video/webm' }) })
  recorder.onstop()
  assert.equal(getRecorderSnapshot().phase, 'idle')
  assert.equal(video.readyState, 'ended')
  assert.equal(downloads.length, 1)
  assert.match(downloads[0], /\.webm$/)

  // The encoder fails in the middle: what was recorded is saved once, and the person is told it was cut short.
  const errors = []
  t.after(subscribeRecorderError(message => errors.push(message)))
  video.readyState = 'live'
  assert.equal((await startRecording()).ok, true)
  recorder.ondataavailable({ data: new Blob(['partial'], { type: 'video/webm' }) })
  recorder.onerror()
  recorder.onstop()
  assert.equal(getRecorderSnapshot().phase, 'idle')
  assert.equal(downloads.length, 2)
  assert.deepEqual(errors, ['A gravação foi interrompida. O trecho gravado até aqui foi salvo.'])
  // With nothing recorded there is no file, only the error.
  video.readyState = 'live'
  assert.equal((await startRecording()).ok, true)
  recorder.onerror()
  assert.equal(downloads.length, 2)
  assert.equal(errors[1], 'Não foi possível salvar a gravação.')
  resetRecordingPreferences()
  assert.deepEqual(JSON.parse(stored.get('chickenchess:recording-preferences:v1')), DEFAULT_RECORDING_PREFERENCES)
})
