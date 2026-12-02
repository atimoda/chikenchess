// The X beside a panel of the guitar hero mode (a song's, the Templo do Gongo's campaign), drawn on the canvas:
// pressed, it ends what plays. Screen px; its box is what the game tests the presses against.
type Ctx = CanvasRenderingContext2D

export type CloseBox = { x: number; y: number; w: number; h: number }
const CLOSE = 26, GAP = 8, EDGE = 16
// a panel with an X: its width, its left edge (centred) and where its X goes, right of it. On a narrow screen the
// panel shrinks and moves left so the X fits (the Gaiolas hang in the top left corner)
export function closePanel(W: number) {
  const pw = Math.min(460, W - 2 * EDGE - CLOSE - GAP), x0 = Math.min(Math.round((W - pw) / 2), W - EDGE - CLOSE - GAP - pw)
  return { pw, x0, closeX: x0 + pw + GAP }
}
export function drawCloseX(ctx: Ctx, x: number, cy: number, hover: boolean): CloseBox {
  const y = Math.round(cy - CLOSE / 2), r = CLOSE / 2, k = 4.5
  ctx.save()
  ctx.fillStyle = hover ? "rgba(0,0,0,0.75)" : "rgba(0,0,0,0.45)"
  ctx.beginPath(); ctx.arc(x + r, y + r, r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = hover ? "#ffffff" : "rgba(255,255,255,0.75)"; ctx.lineWidth = 2; ctx.lineCap = "round"
  ctx.beginPath(); ctx.moveTo(x + r - k, y + r - k); ctx.lineTo(x + r + k, y + r + k); ctx.moveTo(x + r + k, y + r - k); ctx.lineTo(x + r - k, y + r + k); ctx.stroke()
  ctx.restore()
  return { x, y, w: CLOSE, h: CLOSE }
}
