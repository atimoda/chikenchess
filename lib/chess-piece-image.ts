// The chess pieces (lib/chess-piece-svg.ts) painted once each into a small canvas, for whatever moves or repeats them:
// a taken piece flying to its row (hooks/use-match-layout.ts), the board over a table of the Pátio
// (components/pigchicken/draw/chess-table.ts). A canvas is only copied while it moves; an SVG with an outline filter
// would be painted again at every size.
import { PiecesSVG } from './chess-piece-svg'

export type PieceId = keyof typeof PiecesSVG
/** Side of a painted piece (px): sharp up to a 64 px square on a 2× screen. */
export const PIECE_IMAGE_PX = 128

const images = new Map<PieceId, HTMLImageElement>()
const painted = new Map<string, HTMLCanvasElement>()

const pieceUrl = (id: PieceId) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PiecesSVG[id].replace('<svg ', `<svg width="${PIECE_IMAGE_PX}" height="${PIECE_IMAGE_PX}" `))}`

/** Has every piece of these ready before it is needed. */
export function preparePieceImages(color?: 'w' | 'b') {
  for (const id of Object.keys(PiecesSVG) as PieceId[]) if (!color || id[0] === color) pieceImage(id)
}

/** A piece painted at PIECE_IMAGE_PX, with a thin contour in `outline` when given; null while it loads. */
export function pieceImage(id: PieceId, outline = ''): HTMLCanvasElement | null {
  const key = `${id}${outline}`, ready = painted.get(key)
  if (ready) return ready
  let image = images.get(id)
  if (!image) { image = new Image(); image.src = pieceUrl(id); images.set(id, image) }
  if (!image.complete || !image.naturalWidth) return null
  const canvas = document.createElement('canvas'), size = PIECE_IMAGE_PX
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  if (outline) {
    // its silhouette in the outline's color, a little to each side, under it
    const shape = document.createElement('canvas')
    shape.width = shape.height = size
    const s = shape.getContext('2d')!
    s.drawImage(image, 0, 0, size, size)
    s.globalCompositeOperation = 'source-in'
    s.fillStyle = outline; s.fillRect(0, 0, size, size)
    const d = size / 32
    for (const [x, y] of [[d, 0], [-d, 0], [0, d], [0, -d]]) ctx.drawImage(shape, x, y)
  }
  ctx.drawImage(image, 0, 0, size, size)
  painted.set(key, canvas)
  return canvas
}
