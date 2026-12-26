// "Modo de desenho": how the Pátio's figures are drawn in this browser, WebGL or the classic way (Canvas 2D and SVG).
// The choice is kept; what is said to be in use is what really is: a device with no WebGL worth using, or that lost
// it, draws the classic way whatever was chosen.
export type DrawingMode = 'webgl' | 'classic'
const KEY = 'chickenchess:drawing-mode:v1'
const listeners = new Set<() => void>()
const lost = new Set<string>()
let wanted: DrawingMode | undefined, works: boolean | undefined
const tell = () => listeners.forEach(l => l())

function read(): DrawingMode {
  // (?webgl=0 or 1 in the address: for this visit, over what is kept)
  const asked = new URLSearchParams(window.location.search).get('webgl')
  if (asked === '0' || asked === '1') return asked === '0' ? 'classic' : 'webgl'
  return saved()
}
function saved(): DrawingMode { try { return window.localStorage.getItem(KEY) === 'classic' ? 'classic' : 'webgl' } catch { return 'webgl' } }
/** What the player chose. */
export const wantedDrawing = (): DrawingMode => typeof window === 'undefined' ? 'webgl' : wanted ??= read()
export function setDrawing(mode: DrawingMode) {
  wanted = mode
  try { window.localStorage.setItem(KEY, mode) } catch { /* it lasts for this visit */ }
  tell()
}
/** Whether this device can do it, tried once: a WebGL done by the processor does not count. */
export function webglWorks(): boolean {
  if (works === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
      works = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch { works = false }
  }
  return works && !lost.size
}
/** Something that draws in WebGL lost it, or has it again. */
export function webglLost(who: string, is: boolean) { if (lost.has(who) !== is) { if (is) lost.add(who); else lost.delete(who); tell() } }
/** What is in use now. */
export const drawingNow = (): DrawingMode => wantedDrawing() === 'webgl' && webglWorks() ? 'webgl' : 'classic'
export const serverDrawing = (): DrawingMode => 'webgl'
export function subscribeDrawing(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } }

if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY || e.key === null) { wanted = saved(); tell() } })
