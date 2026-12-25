const { loadTs } = require('./music.cjs')

// Run the real input, physics and pose loop of a chicken on a flat floor with a manual frame clock. width, height: the
// window's; the rest are the engine's own options.
function jumpEngine(t, { width = 1800, height = 1000, ...options } = {}) {
  const { createChickenEngine } = loadTs('lib/chicken/engine.ts')
  const frames = loadTs('lib/game-frame.ts')
  let frame
  t.mock.method(frames, 'requestGameFrame', cb => { frame = cb; return 1 })
  t.mock.method(frames, 'cancelGameFrame', () => {})
  const transforms = {}
  const node = { style: {}, getCTM: () => null, transform: { baseVal: { consolidate: () => null } }, querySelector(s) {
    const part = s.match(/^\[data-part="(.*)"\]$/)?.[1]
    if (!part) return null
    return { ...node, setAttribute(k, v) { if (k === 'transform') transforms[part] = v },
      removeAttribute(k) { if (k === 'transform') delete transforms[part] } }
  }, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {}, insertAdjacentHTML() {}, setAttribute() {}, removeAttribute() {}, prepend() {}, remove() {} }
  globalThis.window = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height })
  globalThis.document = { createElementNS: () => node, querySelectorAll: () => [] }
  const engine = createChickenEngine({ appendChild() {} }, { groundHeight: 30, fixedScale: true, ...options })
  t.after(() => { engine.destroy(); delete globalThis.document; delete globalThis.window })
  let now = performance.now() // start after the engine has recorded its own initial timestamp
  function tick(count = 1) {
    for (let i = 0; i < count; i++) frame(now += 1000 / 60)
    return engine.getMotionState()
  }
  tick()
  return { engine, tick, key: engine.setVirtual, transforms }
}

module.exports = { jumpEngine }
