// The hummingbirds' drawing: one drawn by hand on squared paper, cell by cell, and its wing beat. Her drawing is the
// frame "open"; the other three keep its body and move only the wing, and the resting one folds it. Every hummingbird
// of the library (shape "hummer") is this drawing in its own colours, through drawSoulArt (soul-art.ts).
import type { SoulLook } from "@/lib/pigchicken/soul-library"
import { pixelSprite, stampPixels } from "./pixel-sprite"

type Ctx = CanvasRenderingContext2D

// 'K' outline, '>' beak, 'o' eye, 'c' cheek, 'H' head, 'G' back, 't' throat, 'P' belly, 'B' wing, 'V' tail. It faces
// left, as in the drawing
export const HUMMINGBIRD_COLS = 22, HUMMINGBIRD_ROWS = 19
const HEAD = [
  "....KHHHHHHHK.........",
  ">>>>KHHoHHHHHK........",
  "...KHHHocHHHK.........",
]
const TAIL = [
  "......KPPPPPPPVVVVK...",
  ".......KKPPPPKKVVVVK..",
  ".........KKKK..KVVVK..",
  "................KKK...",
  "......................",
]
const EMPTY = "......................"
export const HUMMINGBIRD_FRAMES: Record<"high" | "open" | "level" | "low", readonly string[]> = {
  high: [
    "...............KK.....",
    "..............KBBK....",
    ".............KBBBK....",
    "......KKKKK..KBBBBK...",
    ".....KHHHHHK.KBBBBK...",
    "....KHHHHHHHKBBBBBK...",
    ">>>>KHHoHHHHHKBBBBK...",
    "...KHHHocHHHKBBBBBK...",
    "....KHHHHHHKBBBBBK....",
    "....KttGGGGGGBBBK.....",
    "....KtttPPPGGGKK......",
    "....KttPPPPPGGKK......",
    "....KKPPPPPPPGGGK.....",
    ".....KPPPPPPPPPVKK....",
    ...TAIL,
  ],
  open: [
    EMPTY, EMPTY, EMPTY,
    "......KKKKK........KKK",
    ".....KHHHHHK.....KKBBK",
    "....KHHHHHHHK..KKBBBBK",
    ">>>>KHHoHHHHHKKBBBBBK.",
    "...KHHHocHHHKBBBBBBBK.",
    "....KHHHHHHKBBBBBBBK..",
    "....KttGGGGGGBBBBBBK..",
    "....KtttPPPGGGBBBBK...",
    "....KttPPPPPGGKKKK....",
    "....KKPPPPPPPGGGK.....",
    ".....KPPPPPPPPPVKK....",
    ...TAIL,
  ],
  level: [
    EMPTY, EMPTY, EMPTY,
    "......KKKKK...........",
    ".....KHHHHHK..........",
    ...HEAD,
    "....KHHHHHHKKKKKKK....",
    "....KttGGGGGGBBBBBKK..",
    "....KtttPPPGGGBBBBBBK.",
    "....KttPPPPPGGBBBBBBBK",
    "....KKPPPPPPPGGBBBBKK.",
    ".....KPPPPPPPPPVKKKK..",
    ...TAIL,
  ],
  low: [
    EMPTY, EMPTY, EMPTY,
    "......KKKKK...........",
    ".....KHHHHHK..........",
    ...HEAD,
    "....KHHHHHHKK.........",
    "....KttGGGGGGK........",
    "....KtttKBBBGGK.......",
    "....KttPKBBBBGKK......",
    "....KKPPKBBBBBKGK.....",
    ".....KPPKBBBBBKVKK....",
    "......KPPKBBBBKVVVK...",
    ".......KKKBBBBKVVVVK..",
    ".........KBBBK.KVVVK..",
    "..........KBBK..KKK...",
    "...........KK.........",
  ],
}
// down and up again: SOUL_SHAPES.hummer.flap of these a second
export const HUMMINGBIRD_BEAT = ["high", "open", "level", "low", "level", "open"] as const
// resting: the wing folded on its side
export const HUMMINGBIRD_REST: readonly string[] = [
  EMPTY, EMPTY, EMPTY,
  "......KKKKK...........",
  ".....KHHHHHK..........",
  ...HEAD,
  "....KHHHHHHKK.........",
  "....KttGGGGGGK........",
  "....KtttPPKKKGK.......",
  "....KttPPKBBBBKK......",
  "....KKPPPKBBBBBBK.....",
  ".....KPPPPKBBBBBKK....",
  "......KPPPPKKBBBBVK...",
  ".......KKPPPPKKKKVVK..",
  ".........KKKK..KVVVK..",
  "................KKK...",
  EMPTY,
]

const INK = "#17171c"
// which colour of its look each area wears; one left out is another's
const PART: Record<string, (l: SoulLook) => string> = {
  K: () => INK, ">": l => l.beak, o: l => l.eye, c: l => l.cheek ?? l.belly, H: l => l.head ?? l.body, G: l => l.body,
  t: l => l.throat ?? l.belly, P: l => l.belly, B: l => l.wing, V: l => l.tail ?? l.wing,
}

/** One centred on its body at (x, y), facing `face`, `beat` wing beats after it started; still: resting; shadow: its
 * outline alone, in that colour. */
export function drawHummingbird(ctx: Ctx, x: number, y: number, face: number, beat: number, l: SoulLook, still = false, shadow: string | null = null) {
  const n = HUMMINGBIRD_BEAT.length, at = ((Math.floor(beat * n) % n) + n) % n, p = l.pixel
  const key = shadow ?? [l.beak, l.eye, l.cheek, l.head, l.body, l.throat, l.belly, l.wing, l.tail].join("|")
  const sprite = pixelSprite(still ? HUMMINGBIRD_REST : HUMMINGBIRD_FRAMES[HUMMINGBIRD_BEAT[at]], key, () => ch => shadow ?? PART[ch](l))
  ctx.save(); ctx.translate(x, y); ctx.scale(face < 0 ? 1 : -1, 1)
  stampPixels(ctx, sprite, -HUMMINGBIRD_COLS / 2 * p, -10 * p, p)
  // a glowing eye
  if (l.halo && !shadow) { ctx.globalAlpha *= 0.5; ctx.fillStyle = l.eye; ctx.beginPath(); ctx.arc(-3.5 * p, -3.5 * p, p * 2, 0, Math.PI * 2); ctx.fill() }
  ctx.restore()
}
