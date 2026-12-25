// 3. The road into Dortmund: in the dark the tractor's lights find the yellow sign, the tractor goes by it toward the
// city, and Chi looks back at the last thing of the way home. Nobody on the road.
import { clamp01, lerp, ramp, smooth, type Ctx } from '../../timeline'
import { drawing, lit, paint } from '../../drawing'
import { blinks } from '../../cast/rig'
import { chi, type ChiPose } from '../../cast/chi'
import { henBadge } from '../../cast/people'
import { bars, beam, camera, drips, glow, held, lay, lightning, mirror, rain, rect, shade, shots, smoke, splashes, veil, vignette, type View } from '../../stagecraft'
import { townSign } from '../lettering'
import { FAR, crow, fromBehind, onRoad, type Town } from '../town'
import { LONG, TOWN as T } from '../beats'
import { hen } from './common'

const SIGN = { x: 1192, y: 366, s: .8 }
const view = (t: number): View => shots(t, [[0, { x: 856, y: 462, zoom: 1.12 }], [LONG.town, { x: 790, y: 438, zoom: 1.24 }, LONG.town]])
/** How far ahead of the camera the tractor is: it comes from behind it. */
const farAt = (t: number) => .3 + Math.max(0, t - 1.35) * .62 + Math.max(0, t - 1.35) ** 2 * .06

export function town(g: Ctx, t: number, { town: art }: { town: Town }) {
  const sky = lightning(t, [T.flash]), v = held(view(t), t, 1.1, 2.2 * Math.exp(-Math.abs(t - T.passes) * 3)), z = farAt(t), here = t > 1.35
  // the lights come from behind, find the sign, and leave it when the tractor is past it
  const found = ramp(t, T.lights, 1.35) * (1 - ramp(t, T.passes + .15, T.dark)), red = ramp(t, T.passes + .2, T.dark) * (1 - ramp(t, 3, 4.6)), gust = t > T.passes - .1 ? Math.exp(-(t - T.passes + .1) * 1.7) * Math.sin((t - T.passes) * 13) * 2 : Math.sin(t * 2.1) * .25
  camera(g, v, g => { lay(g, art.sky); if (sky) { g.save(); g.globalAlpha = sky * .75; g.fillStyle = '#9db2ee'; g.fillRect(-100, -60, 1800, 560); g.restore() } }, .4, [800, 450])
  camera(g, v, g => {
    glow(g, 1424, 440, 300, '#ff6a34', .16 + .1 * Math.sin(t * 1.9), .55); lay(g, art.city)
    for (const [i, x] of [1360, 1392, 1424, 1456, 1578].entries()) smoke(g, t, x, 340 - (i % 3) * 16, { every: .5, life: 5, rise: 13, wind: 20, size: 5, grow: 34, color: '#4a4560', alpha: .4 })
    if (Math.sin(t * 5) > 0) glow(g, 962, 146, 26, '#ff3a2a', .9); g.fillStyle = '#ff5a44'; if (Math.sin(t * 5) > 0) g.fillRect(960, 143, 4, 4)
  }, .8, [800, 450])
  camera(g, v, g => {
    lay(g, art.fields)
    // the light on the road, ahead of whoever comes
    if (found > 0 || here) { const [, y] = onRoad(0, Math.max(.8, z + .7)); glow(g, lerp(FAR.x + 170, FAR.x + 60 / z, clamp01(z)), y, 760 / Math.max(.9, z), '#ffe2a0', here ? .5 : .42 * found, .22) }
  })
  const foot = 450 + (FAR.y + 3 - v.y) * v.zoom, road = new Path2D(), at = (x: number, y: number) => [800 + (x - v.x) * v.zoom, 450 + (y - v.y) * v.zoom] as const
  road.moveTo(...at(FAR.x - 5, FAR.y + 3)); road.lineTo(...at(FAR.x + 5, FAR.y + 3)); road.lineTo(...at(FAR.x + 590, FAR.y + 600)); road.lineTo(...at(FAR.x - 590, FAR.y + 600)); road.closePath()
  mirror(g, t, foot, 330, { alpha: .36, wave: 7, squeeze: .8, inside: road })
  camera(g, v, g => {
    lay(g, art.wayside)
    if (sky) { g.save(); g.globalAlpha = sky * .28; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#7f98e0'; g.fillRect(-100, 440, 1800, 520); g.restore() }
    const rides = () => {
      if (!here) return
      const s = .92 / z, [x, y] = onRoad(74, z), lamps = clamp01(.75 + Math.sin(t * 23) * .06)
      if (z > .55) for (const side of [-1, 1]) beam(g, x + side * 60 * s, y - 120 * s, -90 + side * 4, 300 / z ** .6, 90 * s, 420 * s, '#ffe9b4', .22)
      shade(g, x, y, 230 * s, 26 * s, .85)
      g.save(); g.translate(x, y); g.scale(s, s)
      lit(g, [-240, -560, 480, 590], { veil: ['#0d1638', lerp(.24, .5, clamp01((z - .4) / 2.4))], rim: ['#ffc070', .4, 2.4] }, g => fromBehind(g, t, lamps, g => {
        const look = (i: number) => (t: number): ChiPose => ({ x: [-112, 20, 104][i], y: -96 + Math.sin(t * 27 + i) * 2, s: .92, flip: i !== 0, look: [.4, 0], head: Math.sin(t * 2 + i) * 5, neck: [0, Math.sin(t * 3 + i) * 2], lid: blinks(t, [2.4 + i * .5]) })
        hen(g, 2, t, look(2)); hen(g, 1, t, look(0))
        // Chi looks back, first at the sign, then at the road behind
        const me = (t: number): ChiPose => { const turn = ramp(t, 2.5, 2.9); return { x: 26, y: -98 + Math.sin(t * 27) * 2, s: 1, flip: turn > .5, neck: [lerp(16, 2, ramp(t, 1.7, 2.3)), lerp(-4, -14, ramp(t, 1.7, 2.3))], head: lerp(-14, -4, turn), look: turn > .5 ? [.2, .05] : [.95, -.5], wide: .7 * (1 - ramp(t, 3, 3.6)), lid: Math.max(blinks(t, [2.7, 4.1, 5.4]), .3 * ramp(t, 3.4, 4.2)), brow: -.8 * ramp(t, 3, 3.6) } }
        chi(g, t, me, undefined, { close: true })
      }, g => { g.save(); g.translate(0, -140); paint(g, drawing(henBadge(30))); g.restore(); rect(g, '#e9e6da', -40, -102, 80, 21, 3); g.fillStyle = '#16161c'; g.font = '700 17px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('DO·CD 66', 0, -86) }))
      glow(g, 0, -370, 170, '#ffb45c', .5, 1.1)
      for (const side of [-1, 1]) { glow(g, side * 150, -110, 150, '#ff3420', .75 * lamps); glow(g, side * 150, 34, 190, '#ff3420', .34 * lamps, .5) }
      g.restore()
      smoke(g, t, x + 110 * s, y - 520 * s, { from: 1.35, every: .09, life: 1.3, rise: 90 * s, wind: 30 * s, size: 12 * s, grow: 56 * s, color: '#77809a', alpha: .5 })
      // spray from the wheels
      if (z < 2) for (const side of [-1, 1]) smoke(g, t, x + side * 130 * s, y - 14 * s, { from: 1.35, every: .05, life: .5, rise: 60 * s, wind: side * 120 * s, size: 10 * s, grow: 40 * s, color: '#b9c8ec', alpha: .3 })
    }
    const sign = () => {
      const { x, y, s } = SIGN, [, ground] = onRoad(500, 1)
      for (const dx of [-168, 168]) { rect(g, '#5b6478', x + dx - 7, y - 70, 14, ground - y + 92, 4); rect(g, '#99a4bd', x + dx - 5, y - 70, 3.4, ground - y + 92, 2) }
      g.save(); g.translate(x, y); g.rotate(gust * Math.PI / 180); g.scale(s, s)
      lit(g, [-330, -140, 660, 280], { veil: ['#0b1433', .74 * (1 - found) * (1 - sky * .8) - .12 * red], key: found > .02 ? ['#fff4c8', .42 * found, 150] : red > .02 ? ['#ff4a2a', .5 * red, 165] : undefined, rim: ['#dfe8ff', .4 + .4 * Math.max(found, sky), 2.4] }, townSign)
      g.restore()
      if (found > .1) { glow(g, x, y, 420, '#ffd23a', .3 * found, .7); for (let i = 0; i < 12; i++) { const k = (t * 1.5 + i / 12) % 1; g.globalAlpha = found * (1 - k); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x - 240 + i * 44, y + 98 * s + k * 60, 1.7, 0, 7); g.fill() } g.globalAlpha = 1 }
      drips(g, t, [[x - 210, y + 100], [x - 90, y + 100], [x + 30, y + 100], [x + 176, y + 100]], 340, { every: .8, strength: .7 })
      const fly = Math.max(0, t - T.crow), fx = x + 116 + fly * 330, fy = y - 103 * s - 14 - fly * 190 + fly * fly * 34; if (fly < 3) crow(g, t, fx, fy, 1.15 * (1 + fly * .2), fly, fly || smooth((t - 1) / .15) > .5 ? 1 : -1)
    }
    // the sign is nearer than the tractor once this has gone past it
    if (z < 1) { sign(); rides() } else { rides(); sign() }
    splashes(g, t, [100, 640, 1400, 260], 60, { size: 1.5, strength: .5 })
  })
  rain(g, t, 0, { pan: 0, strength: .9, slant: -.2 }); rain(g, t, 1, { slant: -.2, strength: .8 + found * .6, color: found > .2 ? '#fff0c4' : undefined }); rain(g, t, 2, { slant: -.2, strength: 1 + found, color: found > .2 ? '#fff0c4' : undefined })
  veil(g, '#c4d4ff', sky * .16, 'lighter'); veil(g, '#ffe9b0', .12 * Math.max(0, 1 - Math.abs(t - 1.42) / .5), 'lighter'); vignette(g, .66); bars(g)
}
