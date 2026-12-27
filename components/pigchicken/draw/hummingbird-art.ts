// A hummingbird drawn by hand on squared paper, cell by cell, and its wing beat: her drawing is the frame "open", and the
// other three keep its body and move only the wing. Not in the game yet: the look that may replace the "hummer"
// shape of soul-art.ts, shown beside it to be chosen.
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
// down and up again
export const HUMMINGBIRD_BEAT = ["high", "open", "level", "low", "level", "open"] as const
// frames a second: six wing beats
export const HUMMINGBIRD_FPS = 36

export type HummingbirdLook = { name: string; outline: string; beak: string; eye: string; cheek: string; head: string; back: string; throat: string; belly: string; wing: string; tail: string }
const INK = "#17171c"
const look = (name: string, c: Partial<HummingbirdLook> & Pick<HummingbirdLook, "back" | "belly" | "wing" | "tail">): HummingbirdLook =>
  ({ name, outline: INK, beak: INK, eye: INK, cheek: c.belly, head: c.back, throat: c.belly, ...c })
export const HUMMINGBIRD_LOOKS = {
  // the colours of the drawing
  drawing: look("Original do desenho", { back: "#aad654", belly: "#ff5cad", wing: "#70c8f8", tail: "#9268dc" }),
  gold: look("Beija-flor-dourado", { back: "#ffc21a", belly: "#fff0b0", throat: "#ffdf6b", wing: "#ffe88a", tail: "#e88f0c", cheek: "#ff9a3d" }),
  // Brazilian species
  swallowtail: look("Beija-flor-tesoura", { head: "#3f4fd0", back: "#157a52", belly: "#1fa56b", throat: "#3f4fd0", wing: "#8d93b8", tail: "#26348f", cheek: "#7f8cff" }),
  topaz: look("Beija-flor-brilho-de-fogo", { head: "#4b2a3c", back: "#b01f3f", belly: "#e8343c", throat: "#c8e23a", wing: "#b5654a", tail: "#ff9a2e", cheek: "#ff7a6b" }),
  amethyst: look("Estrelinha-ametista", { back: "#2f9e62", belly: "#d9d3c7", throat: "#c22fb4", wing: "#9aa7b5", tail: "#6b4a86", cheek: "#f08be0" }),
  emerald: look("Besourinho-de-bico-vermelho", { back: "#22b573", belly: "#4fdc8c", throat: "#2fc4c9", wing: "#a3b8c2", tail: "#25539e", cheek: "#b8f27c", beak: "#e23b2e" }),
  whitethroat: look("Beija-flor-de-papo-branco", { back: "#4aa84f", belly: "#f4f4ee", throat: "#ffffff", wing: "#93a3a0", tail: "#2f7f78", cheek: "#b9e59a" }),
  black: look("Beija-flor-preto", { back: "#3a3f4f", belly: "#4c5266", throat: "#343847", wing: "#7a8296", tail: "#ffffff", cheek: "#7f8aa8", eye: "#ffffff" }),
} satisfies Record<string, HummingbirdLook>

const PART: Record<string, keyof HummingbirdLook> = { K: "outline", ">": "beak", o: "eye", c: "cheek", H: "head", G: "back", t: "throat", P: "belly", B: "wing", V: "tail" }

// Centred on its body at (x, y), facing `face` (1: right), at the moment t (s) of its wing beat, `pixel` px a cell
export function drawHummingbird(ctx: Ctx, x: number, y: number, face: number, t: number, l: HummingbirdLook, pixel = 2) {
  const at = Math.floor(t * HUMMINGBIRD_FPS) % HUMMINGBIRD_BEAT.length
  const sprite = pixelSprite(HUMMINGBIRD_FRAMES[HUMMINGBIRD_BEAT[at]], Object.values(l).join("|"), () => ch => l[PART[ch]])
  ctx.save(); ctx.translate(x, y); ctx.scale(face < 0 ? 1 : -1, 1)
  stampPixels(ctx, sprite, -HUMMINGBIRD_COLS / 2 * pixel, -10 * pixel, pixel)
  ctx.restore()
}
