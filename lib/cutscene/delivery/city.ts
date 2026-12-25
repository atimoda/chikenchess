// Dortmund by night, 3 March 1966: plain houses built again after the war, shops with their neon on, the tram that
// stopped, the posters of the opening night, and the Opera's copper shell at the end of it all. The street's houses are a
// strip that repeats; its ground is y = 0 at the foot of the walls. Units: a person is about 290 tall.
import { chanceAt, type Ctx } from '../timeline'
import { under, type Tone } from '../drawing'
import { across, down, glow, line, pick, poly, rect, shade, sheet, type Sheet } from '../stagecraft'

const N: Tone = under('#8896d2', '#0c1534', .34)
type Shop = { name: string; neon: string; awning?: string; window: string }
type Place = { w: number; h: number; wall: string; trim: string; roof: 'flat' | 'tiles' | 'gable'; across: number; shop?: Shop; lit: number }
const HOUSES: readonly Place[] = [
  { w: 520, h: 640, wall: '#b8a888', trim: '#e2d6ba', roof: 'tiles', across: 5, shop: { name: 'CAFÉ', neon: '#ff5f8a', awning: '#a33a3a', window: 'cups' }, lit: .4 },
  { w: 430, h: 560, wall: '#8f9aa6', trim: '#cfd6dc', roof: 'flat', across: 4, shop: { name: 'HÜTE', neon: '#ffc447', window: 'hats' }, lit: .3 },
  { w: 640, h: 600, wall: '#a5685a', trim: '#dcb9a4', roof: 'flat', across: 6, shop: { name: 'KINO', neon: '#58e0d4', window: 'cinema' }, lit: .2 },
  { w: 460, h: 690, wall: '#c2b49a', trim: '#efe5cc', roof: 'gable', across: 4, shop: { name: 'MUSIKHAUS', neon: '#ff7a45', awning: '#2f5a4a', window: 'music' }, lit: .5 },
  { w: 560, h: 620, wall: '#7f8a78', trim: '#c5cdb6', roof: 'tiles', across: 5, shop: { name: 'BLUMEN', neon: '#ff5a6e', awning: '#5a7a3a', window: 'roses' }, lit: .35 },
  { w: 390, h: 540, wall: '#9d8aa0', trim: '#d8cbd8', roof: 'gable', across: 3, lit: .45 },
]
/** How long the strip of houses is before it repeats. */
export const STRIP = HOUSES.reduce((sum, h) => sum + h.w, 0)

function shopWindow(g: Ctx, kind: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = down(g, y, y + h, '#ffd690', '#e09a4a'); g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  g.fillStyle = 'rgba(90,44,18,.28)'; g.fillRect(x, y + h * .66, w, h * .34)
  const dark = '#5a2f18', at = (i: number, n: number) => x + w * (i + .5) / n
  if (kind === 'cups') for (let i = 0; i < 4; i++) { const cx = at(i, 4); line(g, dark, 3, [cx, y], [cx, y + 36]); g.fillStyle = '#8c3a2c'; g.beginPath(); g.moveTo(cx - 20, y + 54); g.quadraticCurveTo(cx, y + 18, cx + 20, y + 54); g.fill(); rect(g, dark, cx - 22, y + h - 44, 44, 5, 2); rect(g, dark, cx - 3, y + h - 40, 6, 40); rect(g, '#fff3da', cx - 8, y + h - 56, 14, 12, 3) }
  if (kind === 'hats') for (let i = 0; i < 4; i++) { const cx = at(i, 4), top = y + h - 62 - (i % 2) * 26; rect(g, dark, cx - 2, top + 8, 4, 90); g.fillStyle = '#17171f'; g.beginPath(); g.ellipse(cx, top + 6, 27, 6, 0, 0, 7); g.fill(); rect(g, '#17171f', cx - 16, top - 30, 32, 36, 4); rect(g, '#7a2a3a', cx - 16, top - 5, 32, 7) }
  if (kind === 'cinema') { rect(g, '#7c1f1a', x, y, w * .13, h); rect(g, '#7c1f1a', x + w * .87, y, w * .13, h); for (let i = 0; i < 3; i++) { const cx = at(i, 3); rect(g, '#2b2230', cx - 34, y + 22, 68, 92, 3); rect(g, pick(['#c9533f', '#3f6f9a', '#d9a53f'], i), cx - 28, y + 28, 56, 58); g.fillStyle = '#f5e6c8'; g.beginPath(); g.arc(cx + (i - 1) * 4, y + 60, 13, 0, 7); g.fill(); rect(g, '#f5e6c8', cx - 22, y + 94, 44, 6); } }
  if (kind === 'music') for (let i = 0; i < 3; i++) { const cx = at(i, 3), cy = y + h * .52; g.fillStyle = '#8a3f1a'; g.beginPath(); g.ellipse(cx, cy + 24, 19, 22, 0, 0, 7); g.ellipse(cx, cy - 6, 14, 16, 0, 0, 7); g.fill(); rect(g, '#2b1a12', cx - 3, cy - 62, 6, 64, 2); g.beginPath(); g.arc(cx, cy - 64, 6, 0, 7); g.fillStyle = '#2b1a12'; g.fill(); line(g, '#f4dfb4', 1.2, [cx - 1, cy - 60], [cx - 1, cy + 30]); line(g, '#f4dfb4', 1.2, [cx + 2, cy - 60], [cx + 2, cy + 30]) }
  if (kind === 'roses') for (let i = 0; i < 5; i++) { const cx = at(i, 5); g.fillStyle = '#59606b'; poly(g, '#59606b', [cx - 14, y + h - 46], [cx + 14, y + h - 46], [cx + 10, y + h - 8], [cx - 10, y + h - 8]); for (let k = 0; k < 7; k++) { const a = chanceAt(i * 9 + k) * 36 - 18, b = y + h - 58 - chanceAt(i * 5 + k * 3) * 44; line(g, '#3a5a2c', 2, [cx, y + h - 46], [cx + a, b]); g.fillStyle = pick(['#d3dcec', '#e9eef8', '#c9354a'], i + k); g.beginPath(); g.arc(cx + a, b, 7, 0, 7); g.fill() } }
  g.fillStyle = 'rgba(255,255,255,.14)'; poly(g, 'rgba(255,255,255,.13)', [x + w * .1, y + h], [x + w * .34, y], [x + w * .44, y], [x + w * .2, y + h]); g.restore()
}
function townhouse(g: Ctx, x: number, p: Place, seed: number) {
  const { w, h } = p, floor = 148, base = p.shop ? 236 : 150, cell = w / p.across
  if (p.roof === 'tiles') { poly(g, N('#6e3a30'), [x - 8, -h], [x + 34, -h - 96], [x + w - 34, -h - 96], [x + w + 8, -h]); for (let r = 1; r < 7; r++) line(g, N('#50271f'), 2, [x - 8 + 42 * r / 7, -h - 96 * r / 7], [x + w + 8 - 42 * r / 7, -h - 96 * r / 7]); for (const k of [.28, .7]) { rect(g, N(p.wall), x + w * k - 28, -h - 74, 56, 74, 2); poly(g, N('#50271f'), [x + w * k - 38, -h - 70], [x + w * k, -h - 104], [x + w * k + 38, -h - 70]); rect(g, chanceAt(seed + k) < .5 ? '#ffc766' : N('#26304e'), x + w * k - 16, -h - 60, 32, 42, 2) } rect(g, N('#7d4a3c'), x + w * .5 - 16, -h - 138, 32, 60) }
  if (p.roof === 'gable') { poly(g, N(p.wall), [x, -h], [x + w * .2, -h - 60], [x + w * .2, -h - 84], [x + w * .36, -h - 84], [x + w * .36, -h - 128], [x + w * .64, -h - 128], [x + w * .64, -h - 84], [x + w * .8, -h - 84], [x + w * .8, -h - 60], [x + w, -h]); line(g, N(p.trim), 7, [x, -h], [x + w * .2, -h - 60], [x + w * .2, -h - 84], [x + w * .36, -h - 84], [x + w * .36, -h - 128], [x + w * .64, -h - 128], [x + w * .64, -h - 84], [x + w * .8, -h - 84], [x + w * .8, -h - 60], [x + w, -h]); g.fillStyle = N('#26304e'); g.beginPath(); g.arc(x + w / 2, -h - 70, 20, 0, 7); g.fill(); g.strokeStyle = N(p.trim); g.lineWidth = 5; g.stroke() }
  g.fillStyle = across(g, x, x + w, N(p.wall), N(p.wall), N('#6a6478')); g.fillRect(x, -h, w, h)
  for (let i = 0; i < 24; i++) { g.globalAlpha = .1; g.fillStyle = i % 2 ? '#0a1024' : '#aab4d8'; g.beginPath(); g.ellipse(x + chanceAt(seed + i) * w, -chanceAt(seed + i * 3) * h, 20 + chanceAt(i * 5) * 60, 6 + chanceAt(i) * 20, 0, 0, 7); g.fill() } g.globalAlpha = 1
  rect(g, N(p.trim), x - 5, -h - 4, w + 10, 13, 2); rect(g, N('#4a4458'), x - 2, -h + 9, w + 4, 4)
  for (let f = 0; base + (f + 1) * floor <= h + 30; f++) for (let c = 0; c < p.across; c++) {
    const wx = x + cell * (c + .5) - 27, wy = -base - f * floor - 112, n = seed * 31 + f * 7 + c, on = chanceAt(n) < p.lit, warm = pick(['#ffc766', '#ffb658', '#ffe0a0', '#f7a35a'], n * 3)
    rect(g, N(p.trim), wx - 7, wy - 9, 68, 100, 2); rect(g, N('#4a4458'), wx - 7, wy + 89, 68, 3)
    g.fillStyle = on ? down(g, wy, wy + 82, warm, '#c9843c') : down(g, wy, wy + 82, '#1c2747', '#2c3a62'); g.fillRect(wx, wy, 54, 82)
    if (on) { const c2 = pick(['#e9d2a4', '#d98f6a', '#f3e3bd'], n * 5); g.fillStyle = c2; g.globalAlpha = .75; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 20, wy + 38, wx + 4, wy + 82); g.lineTo(wx, wy + 82); g.moveTo(wx + 54, wy); g.quadraticCurveTo(wx + 34, wy + 38, wx + 50, wy + 82); g.lineTo(wx + 54, wy + 82); g.fill(); g.globalAlpha = 1; if (chanceAt(n * 9) < .4) { rect(g, '#6a3a1c', wx + 20, wy + 66, 14, 16, 2); g.fillStyle = '#3a5a2c'; g.beginPath(); g.arc(wx + 27, wy + 58, 12, 0, 7); g.fill() } }
    line(g, N('#e8e2d2'), 4, [wx + 27, wy], [wx + 27, wy + 82]); line(g, N('#e8e2d2'), 3, [wx, wy + 26], [wx + 54, wy + 26]); rect(g, N(p.trim), wx - 11, wy + 82, 76, 8, 2)
  }
  // the door and, if there is one, the shop
  const door = x + (p.shop ? 22 : w / 2 - 36); rect(g, N(p.trim), door - 8, -182, 88, 182, 3); rect(g, N(pick(['#3f5a4a', '#5a3424', '#33425e'], seed)), door, -174, 72, 174, 2); rect(g, chanceAt(seed * 7) < .6 ? '#e8a955' : N('#26304e'), door + 10, -164, 52, 42, 2); rect(g, N('#241a1c'), door + 34, -110, 4, 110); g.fillStyle = N('#d8b45a'); g.beginPath(); g.arc(door + 28, -78, 4, 0, 7); g.fill(); rect(g, N('#8a8792'), door - 14, -8, 100, 9, 2)
  if (p.shop) {
    const sx = x + 128, sw = w - 156, s = p.shop
    rect(g, N('#3a3444'), sx - 9, -186, sw + 18, 180, 3); shopWindow(g, s.window, sx, -178, sw, 142); rect(g, N('#544c5e'), sx - 9, -36, sw + 18, 30, 2)
    if (s.awning) for (let i = 0; i * 26 < sw + 24; i++) { const ax = sx - 12 + i * 26; poly(g, N(i % 2 ? '#e8dfca' : s.awning), [ax, -196], [ax + 26, -196], [ax + 25 - (13 - i) * .4, -160], [ax - 1 - (13 - i) * .4, -160]); g.fillStyle = N(i % 2 ? '#e8dfca' : s.awning); g.beginPath(); g.arc(ax + 12, -160, 13, 0, Math.PI); g.fill() }
    rect(g, N('#1f1b28'), sx - 9, -232, sw + 18, 38, 4); g.save(); g.font = `800 ${s.name.length > 6 ? 27 : 31}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const mid = sx + sw / 2
    g.globalCompositeOperation = 'lighter'; for (const [lw, a] of [[16, .07], [9, .12], [4, .24]]) { g.globalAlpha = a; g.lineWidth = lw; g.strokeStyle = s.neon; g.strokeText(s.name, mid, -212) } g.globalAlpha = 1; g.fillStyle = s.neon; g.fillText(s.name, mid, -212); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(s.name, mid, -212); g.restore()
    glow(g, mid, -212, 220, s.neon, .26, .6)
  }
}
/** The shell of copper over its three feet, lit from inside: its ground is y = 0, 900 wide. */
export function opera(g: Ctx, lit = 1) {
  glow(g, 0, -60, 620, '#ffb45a', .4 * lit, .5)
  g.fillStyle = down(g, -130, 0, '#ffe0a0', '#e89c44'); g.globalAlpha = .25 + .75 * lit; poly(g, g.fillStyle as unknown as string, [-360, 0], [-320, -128], [320, -128], [360, 0]); g.globalAlpha = 1
  for (let i = 0; i < 25; i++) { const x = -336 + i * 28; line(g, '#3a2716', 4, [x, 0], [x * .93, -126]) } line(g, '#3a2716', 5, [-344, -62], [344, -62])
  const shell = new Path2D('M-470 10Q-352 -46 -240 -150Q-96 -300 0 -312Q96 -300 240 -150Q352 -46 470 10Q290 -96 156 -112Q0 -134 -156 -112Q-290 -96 -470 10Z')
  g.fillStyle = across(g, -470, 470, '#7cc0aa', '#4f927e', '#2f5f58'); g.fill(shell); g.strokeStyle = '#2c5a52'; g.lineWidth = 4
  for (const d of ['M0 -312Q-46 -200 -156 -112', 'M0 -312Q46 -200 156 -112', 'M0 -312V-126', 'M0 -312Q-120 -220 -290 -86', 'M0 -312Q120 -220 290 -86', 'M-240 -150Q-300 -90 -380 -40', 'M240 -150Q300 -90 380 -40']) g.stroke(new Path2D(d))
  g.strokeStyle = 'rgba(214,255,240,.5)'; g.lineWidth = 5; g.stroke(new Path2D('M-466 6Q-352 -48 -240 -152Q-96 -302 0 -314'))
}
/** The pillar of posters: all of them announce the same night. */
function pillar(g: Ctx) {
  shade(g, 0, 2, 84, 12, .7); g.fillStyle = across(g, -56, 56, N('#8f8a80'), N('#e6dcc4'), N('#6f6a66')); g.fillRect(-56, -262, 112, 262); rect(g, N('#5c5a62'), -62, -22, 124, 22, 3); rect(g, N('#3f5a4a'), -68, -278, 136, 18, 6); g.fillStyle = N('#3f5a4a'); g.beginPath(); g.moveTo(-60, -276); g.quadraticCurveTo(0, -336, 60, -276); g.fill(); g.beginPath(); g.arc(0, -312, 7, 0, 7); g.fill()
  rect(g, N('#7c1f2e'), -40, -250, 84, 126, 1); g.textAlign = 'center'; g.fillStyle = N('#f6e8c6'); g.font = '700 12px Georgia, serif'; g.fillText('DER', 2, -232); g.font = '700 14px Georgia, serif'; g.fillText('ROSEN-', 2, -216); g.fillText('KAVALIER', 2, -201, 78); g.strokeStyle = N('#d9dfe8'); g.lineWidth = 3; g.beginPath(); g.moveTo(2, -138); g.quadraticCurveTo(-4, -158, 2, -172); g.stroke(); g.fillStyle = N('#eef2f8'); g.beginPath(); g.arc(2, -180, 11, 0, 7); g.fill(); g.strokeStyle = N('#8f9ab0'); g.lineWidth = 1.6; g.beginPath(); g.arc(2, -180, 6, .4, 5); g.stroke(); g.fillStyle = N('#f6e8c6'); g.font = '700 11px Arial, sans-serif'; g.fillText('3. MÄRZ 1966', 2, -128, 78)
  rect(g, N('#d9a53f'), -52, -112, 58, 78, 1); rect(g, N('#33425e'), 12, -108, 40, 70, 1); g.fillStyle = N('#1f1b28'); g.font = '800 13px Arial, sans-serif'; g.fillText('OPER', -23, -84); g.fillText('DORTMUND', -23, -66, 52)
  g.fillStyle = across(g, -56, 56, 'rgba(8,10,28,.5)', 'rgba(8,10,28,0)', 'rgba(8,10,28,.6)'); g.fillRect(-56, -262, 112, 262)
}
/** The tram that stopped with its lights on and its doors open: nobody in it. 940 long, on its rails at y = 0. */
function tram(g: Ctx) {
  const W = 940; rect(g, N('#15151c'), 40, -34, W - 80, 24, 6); for (const x of [130, 210, W - 210, W - 130]) { g.fillStyle = N('#23232c'); g.beginPath(); g.arc(x, -20, 22, 0, 7); g.fill(); g.fillStyle = N('#6a6a78'); g.beginPath(); g.arc(x, -20, 9, 0, 7); g.fill() }
  g.fillStyle = down(g, -330, -30, N('#f0e2b8'), N('#e9d59a'), N('#c9a94e')); g.beginPath(); g.moveTo(20, -36); g.lineTo(4, -150); g.quadraticCurveTo(4, -300, 60, -318); g.lineTo(W - 60, -318); g.quadraticCurveTo(W - 4, -300, W - 4, -150); g.lineTo(W - 20, -36); g.closePath(); g.fill()
  rect(g, N('#8f2f2a'), 6, -152, W - 12, 12); rect(g, N('#b8a878'), 44, -334, W - 88, 18, 8); line(g, N('#2a2a34'), 5, [430, -334], [500, -396], [560, -334]); line(g, N('#2a2a34'), 5, [440, -398], [560, -398])
  const glass = (x: number, w: number) => { g.fillStyle = down(g, -288, -160, '#ffedb8', '#f2c878'); g.beginPath(); g.roundRect(x, -288, w, 126, 8); g.fill(); rect(g, '#9a6a3a', x + 12, -204, 26, 42, 5); if (w > 80) rect(g, '#9a6a3a', x + w - 40, -204, 26, 42, 5); line(g, '#8a7440', 2, [x + 6, -264], [x + w - 6, -264]); for (let i = 0; i < 3; i++) { const hx = x + w * (i + .5) / 3; line(g, '#8a7440', 1.6, [hx, -264], [hx, -248]); g.strokeStyle = '#8a7440'; g.lineWidth = 2.4; g.beginPath(); g.arc(hx, -243, 5, 0, 7); g.stroke() } }
  for (const x of [160, 268, 480, 588, 696]) glass(x, 98); glass(46, 60); glass(W - 106, 60)
  // the open doors, the light on the steps
  for (const x of [384, 806 - 6]) { rect(g, '#ffe7ac', x, -292, 74, 262, 5); rect(g, '#7a5a34', x + 4, -66, 66, 10); rect(g, '#7a5a34', x + 2, -44, 70, 12); rect(g, N('#c9a94e'), x - 7, -296, 10, 264, 3); rect(g, N('#c9a94e'), x + 71, -296, 10, 264, 3) }
  rect(g, '#1a1a22', 588, -316, 206, 24, 4); g.fillStyle = '#ffe08a'; g.font = '700 18px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('5  OPERNHAUS', 691, -297, 190); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(W - 26, -96, 12, 0, 7); g.fill(); g.fillStyle = N('#c33a2a'); g.beginPath(); g.arc(26, -96, 9, 0, 7); g.fill()
}
/** A street lamp, its light on or not; its foot at 0, 0. */
export function streetLamp(g: Ctx, on = true) {
  shade(g, 0, 2, 40, 7, .7); rect(g, '#0f1424', -13, -34, 26, 36, 5); rect(g, '#151b30', -6, -420, 12, 400, 4); rect(g, '#2b3656', -4, -420, 3, 400, 1); g.strokeStyle = '#151b30'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, -414); g.quadraticCurveTo(4, -470, 62, -472); g.stroke(); g.fillStyle = '#1a2138'; g.beginPath(); g.moveTo(44, -470); g.quadraticCurveTo(62, -492, 104, -474); g.lineTo(106, -464); g.lineTo(46, -462); g.fill(); rect(g, on ? '#fff2c0' : '#39415c', 52, -465, 50, 9, 4)
}
function strip(g: Ctx) {
  let x = 0; for (const [i, p] of HOUSES.entries()) { townhouse(g, x, p, i * 17 + 3); x += p.w }
  // cables between the houses, a clock that stopped
  g.strokeStyle = 'rgba(8,12,28,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -470); g.quadraticCurveTo(700, -430, 1500, -470); g.quadraticCurveTo(2300, -430, STRIP, -470); g.stroke()
  g.save(); g.translate(948, -330); rect(g, N('#2a2a34'), -4, -6, 8, 60); g.fillStyle = '#ffedb8'; g.beginPath(); g.arc(0, -34, 30, 0, 7); g.fill(); g.strokeStyle = N('#2a2a34'); g.lineWidth = 6; g.stroke(); line(g, '#2a2018', 4, [0, -34], [-13, -48]); line(g, '#2a2018', 3, [0, -34], [12, -14]); g.restore()
}
function farRow(g: Ctx) {
  for (let i = 0; i < 26; i++) { const x = i * 130 + chanceAt(i) * 30, w = 120 + chanceAt(i * 3) * 60, h = 300 + chanceAt(i * 5) * 260; rect(g, pick(['#1c294e', '#182244', '#223056'], i), x, -h, w, h + 40); poly(g, '#141d3c', [x - 5, -h], [x + w / 2, -h - 46], [x + w + 5, -h]); for (let r = 0; r * 54 < h - 60; r++) for (let c = 0; c < 3; c++) if (chanceAt(i * 11 + r * 5 + c) < .3) rect(g, pick(['#e8b060', '#d89a4a', '#f0cd8a'], r + c), x + 18 + c * 38, -h + 22 + r * 54, 18, 26, 1) }
}
/** The pavement, the kerb and the road with its rails: 4 is the foot of the houses, then toward the camera. */
function ground(g: Ctx) {
  g.fillStyle = down(g, -2, 62, '#3a4667', '#2a3552'); g.fillRect(0, -2, 1200, 66); for (let i = 0; i < 24; i++) line(g, 'rgba(12,18,40,.6)', 2, [i * 50, -2], [i * 50 - 14, 60]); line(g, 'rgba(12,18,40,.6)', 2, [0, 24], [1200, 24])
  rect(g, '#5b688c', 0, 60, 1200, 8); rect(g, '#1a2340', 0, 68, 1200, 8); g.fillStyle = down(g, 74, 420, '#222c49', '#1a2340', '#0e152a'); g.fillRect(0, 74, 1200, 380)
  for (let i = 0; i < 130; i++) { const y = 80 + chanceAt(i * 3) ** 1.3 * 330; rect(g, i % 2 ? 'rgba(120,140,196,.1)' : 'rgba(3,6,18,.28)', chanceAt(i) * 1140, y, 30 + chanceAt(i * 7) * 90, 2 + (y - 70) * .012, 2) }
  for (const y of [118, 158]) { rect(g, '#0a1022', 0, y, 1200, 7); rect(g, '#8d9bc4', 0, y + 1, 1200, 2) }
}
export type City = ReturnType<typeof buildCity>
export function buildCity(k: number) {
  const s = Math.min(1.25, 1.05 * k)
  return {
    far: sheet([0, -640, 3400, 700], .34 * k, farRow, 3), strip: sheet([0, -840, STRIP, 846], s, strip), ground: sheet([0, -4, 1200, 460], .8 * k, ground),
    pillar: sheet([-90, -330, 180, 344], 1.3 * k, pillar), tram: sheet([-4, -404, 948, 408], s, tram), lamp: sheet([-46, -500, 170, 512], s, g => streetLamp(g, true)), lampOff: sheet([-46, -500, 170, 512], s, g => streetLamp(g, false)), opera: sheet([-640, -420, 1280, 470], .9 * k, opera),
  } satisfies Record<string, Sheet>
}
