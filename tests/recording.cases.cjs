const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const {
  DEFAULT_RECORDING_PREFERENCES,
  normalizeRecordingPreferences,
  recordingBitrates,
  pickRecordingMime,
  formatRecordingDuration,
  recordingFilename,
  getRecordingPreferences,
  setRecordingPreference,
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

test('pickRecordingMime respects preferred format and falls back cleanly', () => {
  const onlyWebm = mime => mime === 'video/webm;codecs=vp9,opus'
  const both = mime => mime === 'video/mp4;codecs=h264,aac' || mime === 'video/webm;codecs=vp9,opus'
  const none = () => false

  assert.deepEqual(pickRecordingMime('auto', both), { mimeType: 'video/mp4;codecs=h264,aac', ext: 'mp4' })
  assert.deepEqual(pickRecordingMime('webm', both), { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' })
  assert.deepEqual(pickRecordingMime('mp4', onlyWebm), { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' })
  assert.deepEqual(pickRecordingMime('auto', onlyWebm), { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' })
  assert.deepEqual(pickRecordingMime('auto', none), { ext: 'webm' })
  assert.deepEqual(pickRecordingMime('mp4', none), { ext: 'mp4' })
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
  } finally {
    unsub()
    setRecordingPreference('fps', DEFAULT_RECORDING_PREFERENCES.fps)
    setRecordingPreference('mic', DEFAULT_RECORDING_PREFERENCES.mic)
  }
})
