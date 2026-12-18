// The Quadro de lousa: a green school chalkboard with a text of its own, written in white chalk. It may also show a
// ghost (a "fantasminha") doing one move over and over while a player is near it. The factory scripts below seed the
// editable catalog in ghosts.ts. A real chicken engine plays them in components/pigchicken/training-ghosts.ts.
import type { ChickenAction } from '../chicken/controls'
import { msg } from '../i18n'
import { glyphParts } from '../input-glyphs'
import { LEGACY_CHALK_TEXTS } from './chalkboard-legacy'

// one stretch of the script: how long (s) and which actions are held during it ('' = nothing)
export type DemoStep = [seconds: number, actions: string]
export type TrainingDemo = { label: string; text: string; face?: 1 | -1; steps: DemoStep[] }

export const DEMO_ACTIONS = ['left', 'right', 'up', 'down', 'crouch', 'jump', 'run'] as const satisfies readonly ChickenAction[]

// the moves, from the basic ones to the advanced ones; `text` is what a new board for the move says (primary keyboard
// and gamepad, default binds of data/chicken/default-controls.json). The keys and buttons are marks, drawn as glyphs
// (`[A]` a key, `[pad:A]` a gamepad button, `[pad]` the gamepad itself: lib/input-glyphs.ts)
const DEMOS = {
  walk: {
    label: msg('Andar e correr'),
    text: msg('ANDAR E CORRER\n[A] [D]  andar\n[SHIFT] + [D]  correr\n[pad]  [pad:LS] [pad:X]'),
    steps: [[0.5, ''], [0.9, 'right'], [0.9, 'right+run'], [0.6, '']],
  },
  jump: {
    label: msg('Pular e pulo duplo'),
    text: msg('PULAR\n[SPACE]  pular\nno ar, [SPACE] de novo:\npulo duplo\n[pad]  [pad:A]'),
    steps: [[0.5, ''], [0.2, 'right'], [0.15, 'right+jump'], [0.35, 'right'], [0.5, ''], [0.15, 'right+jump'], [0.2, 'right'], [0.15, 'right+jump'], [0.5, 'right'], [0.8, '']],
  },
  slide: {
    label: msg('Agachar e slide'),
    text: msg('AGACHAR E SLIDE\n[S]  agachar\ncorrendo, aperte [S]\npara deslizar\n[pad]  [pad:LS↓] [pad:X]'),
    steps: [[0.5, ''], [0.8, 'right+crouch'], [0.3, ''], [0.7, 'right+run'], [1.0, 'right+run+crouch'], [0.8, '']],
  },
  superJump: {
    label: msg('Super pulo'),
    text: msg('SUPER PULO\nsegure [S]\ne aperte [SPACE]\npula o dobro\n[pad]  [pad:LS↓] + [pad:A]'),
    steps: [[0.5, ''], [0.3, 'crouch'], [0.35, 'crouch+jump'], [0.1, 'crouch'], [0.25, ''], [0.5, 'right'], [1.0, '']],
  },
  fly: {
    label: msg('Voar'),
    text: msg('VOAR\nno ar, segure [SPACE]\npara planar\n+ [W]  cai mais devagar\n[pad]  segure [pad:A]'),
    steps: [[0.5, ''], [0.2, 'right+jump'], [0.15, 'right'], [1.8, 'right+jump'], [0.8, '']],
  },
  drop: {
    label: msg('Descer da plataforma'),
    text: msg('DESCER DA PLATAFORMA\n[S] + [SPACE]\nsegure [S] para\npassar direto\n[pad]  [pad:LS↓] + [pad:A]'),
    steps: [[0.6, ''], [0.3, 'crouch'], [0.2, 'crouch+jump'], [0.1, 'crouch'], [0.9, ''], [0.3, 'crouch'], [0.2, 'crouch+jump'], [0.1, 'crouch'], [1.0, '']],
  },
  trampoline: {
    label: msg('Trampolim'),
    text: msg('TRAMPOLIM\npouse em cima\npara quicar\nsegure [S]: atravessa\n[pad]  [pad:LS↓]'),
    steps: [[0.5, ''], [1.3, 'right'], [1.5, '']],
  },
  wall: {
    label: msg('Agarrar e escalar parede'),
    text: msg('PAREDE\npule e encoste nela\nsem apertar nada\n[W] [S]  sobe e desce\n[pad]  [pad:LS]'),
    steps: [[0.5, ''], [0.15, 'right'], [0.1, 'right+jump'], [0.6, ''], [1.3, 'up'], [0.4, 'right'], [0.8, '']],
  },
  wallJump: {
    label: msg('Pulo na parede'),
    text: msg('PULO NA PAREDE\nagarrada: [SPACE]\n+ o lado de fora\nsolte tudo e agarre\na outra parede\n[pad]  [pad:A]'),
    steps: [[0.5, ''], [0.15, 'right'], [0.1, 'right+jump'], [0.5, ''], [0.12, 'jump+left'], [0.4, ''], [0.12, 'jump+right'], [0.4, ''], [0.12, 'jump+left'], [0.4, ''], [0.12, 'jump+right'], [0.4, ''], [0.12, 'jump+left'], [0.4, ''], [1.2, '']],
  },
  edge: {
    label: msg('Agarrar a beira'),
    text: msg('AGARRAR A BEIRA\nagachada ([S]), ande\naté a ponta\n[W]  sobe de volta\n[pad]  [pad:LS↓]'),
    steps: [[0.5, ''], [0.8, 'right+crouch'], [0.6, ''], [0.8, 'up'], [0.3, 'left'], [0.8, '']],
  },
  ceiling: {
    label: msg('Pendurar no teto'),
    text: msg('TETO\npule segurando [W]\npara pendurar\n[A] [D]  anda no teto\n[SPACE]  solta\n[pad]  [pad:LS↑] + [pad:A]'),
    steps: [[0.5, ''], [0.3, 'up+jump'], [0.3, 'up'], [0.8, 'right'], [0.4, ''], [0.2, 'jump'], [1.0, '']],
  },
  flip: {
    label: msg('Inverter de lado'),
    text: msg('INVERTER DE LADO\nem cima da caixa:\n[CTRL] + [SPACE]\nde novo: volta\n[pad]  [pad:LT] + [pad:A]'),
    steps: [[0.6, ''], [0.2, 'down'], [0.2, 'down+jump'], [0.9, ''], [0.2, 'down'], [0.2, 'down+jump'], [1.0, '']],
  },
  sideSwitch: {
    label: msg('Trocar de lado na caixa'),
    text: msg('TROCAR DE LADO\nem cima da caixa:\n[CTRL] + [S] + [SPACE]\nvai para baixo dela\n[CTRL] + [W] + [SPACE]\nvolta para cima\n[pad]  [pad:LT] + [pad:LS↓] + [pad:A]'),
    steps: [[0.6, ''], [0.2, 'down+crouch'], [0.2, 'down+crouch+jump'], [1.0, ''], [0.2, 'down+up'], [0.2, 'down+up+jump'], [1.0, '']],
  },
  wires: {
    label: msg('Fios do poste'),
    text: msg('FIOS DO POSTE\nembaixo do fio, pule\nsegurando [W]\n[A] [D]  anda pendurada\n[SPACE]  solta\n[pad]  [pad:LS↑] + [pad:A]'),
    steps: [[0.5, ''], [0.15, 'up+jump'], [0.1, 'up'], [0.15, 'up+jump'], [0.1, 'up'], [0.15, 'up+jump'], [0.3, 'up'], [1.8, 'right'], [0.3, ''], [0.2, 'jump'], [1.0, '']],
  },
  brood: {
    label: msg('Chocar'),
    text: msg('CHOCAR\n[CTRL]  choca\nsolte: segue chocando\n[A] [D]  anda chocando\n[CTRL] de novo: levanta\n[pad]  [pad:LT]'),
    steps: [[0.5, ''], [0.4, 'down'], [0.5, ''], [1.2, 'right'], [0.4, ''], [0.15, 'down'], [0.8, '']],
  },
  shocking: {
    label: msg('Pulo chocando'),
    text: msg('PULO CHOCANDO\nsegure [CTRL] + [SPACE]\nsolte [SPACE] mantendo [CTRL]\n[pad]  segure [pad:LT] e solte [pad:A]'),
    steps: [[0.5, ''], [0.2, 'down'], [0.65, 'down+jump+up'], [1.9, 'down'], [0.3, '']],
  },
  longJump: {
    label: msg('Salto longo'),
    text: msg('SALTO LONGO\ncorrendo ([SHIFT] + [D])\n[CTRL] + [SPACE]\ne solte [SPACE]\n[pad]  [pad:X] + [pad:LT] + [pad:A]'),
    steps: [[0.5, ''], [0.3, 'right+run'], [0.25, 'right+run+down+jump'], [0.08, 'right+run+down'], [0.1, 'left'], [1.5, '']],
  },
  airShocking: {
    label: msg('Pulo chocando no ar'),
    text: msg('PULO CHOCANDO NO AR\nno ar: [CTRL] + [SPACE]\nsegure para carregar\nsolte [SPACE] com [W]\n[pad]  [pad:LT] + [pad:A]'),
    steps: [[0.5, ''], [0.2, 'jump'], [0.1, ''], [0.4, 'down+jump'], [0.1, 'down+jump+up'], [0.05, 'down+up'], [0.45, ''], [0.8, 'right'], [2.4, '']],
  },
  wallShock: {
    label: msg('Pulo chocando na parede'),
    text: msg('PULO CHOCANDO\nNA PAREDE\nagarrada: [CTRL] + [SPACE]\n+ o lado de fora\nsolte [SPACE]\n[pad]  [pad:LT] + [pad:A]'),
    steps: [[0.5, ''], [0.15, 'right'], [0.1, 'right+jump'], [0.6, ''], [0.2, 'down'], [0.5, 'down+jump+left'], [0.1, 'down+left'], [1.6, '']],
  },
  ceilingShock: {
    label: msg('Pulo chocando no teto'),
    text: msg('PULO CHOCANDO NO TETO\nembaixo de um teto duro:\n[CTRL] + [SPACE]\nsolte [SPACE] com [W]\nagarra o teto sozinha\n[A] [D]  anda no teto\n[pad]  [pad:LT] + [pad:A]'),
    steps: [[0.5, ''], [0.2, 'down'], [0.5, 'down+jump'], [0.15, 'down+jump+up'], [0.05, 'down+up'], [0.8, ''], [0.8, 'right'], [0.3, ''], [0.2, 'jump'], [1.0, '']],
  },
  clingBrood: {
    label: msg('Chocar agarrada'),
    text: msg('CHOCAR AGARRADA\nna parede ou no teto\nsegure [CTRL]\n[W] [S]  anda chocando\n[pad]  [pad:LT]'),
    steps: [[0.5, ''], [0.15, 'right'], [0.1, 'right+jump'], [0.6, ''], [0.6, 'down'], [1.4, 'down+up'], [0.4, ''], [0.2, 'jump+left'], [1.2, '']],
  },
} satisfies Record<string, TrainingDemo>

export type DemoId = keyof typeof DEMOS
export const TRAINING_DEMOS: Record<DemoId, TrainingDemo> = DEMOS
export const DEMO_IDS = Object.keys(TRAINING_DEMOS) as DemoId[]
export const isDemoId = (v: unknown): v is DemoId => typeof v === 'string' && Object.hasOwn(TRAINING_DEMOS, v)
export type GhostId = DemoId | `ghost-${string}`
export const isGhostId = (v: unknown): v is GhostId => isDemoId(v) || (typeof v === 'string' && /^ghost-[a-z0-9-]{1,48}$/.test(v))

// a board: its text, whether the green board and its wooden frame show behind it (`frame`: Exibir quadro; off, it is
// the palette's Texto, the text in chalk alone) and, optionally, the move its ghost does. The ghost starts at
// (ghostX, ghostY) from the board's bottom middle (world units; it falls onto whatever floor is below) and shows while
// a player is within `reach` of the board's middle (horizontally, and as far up or down)
export type ChalkboardParams = { text: string; frame: boolean; demo: GhostId | ''; ghostX: number; ghostY: number; reach: number }
export const CHALK_TEXT_MAX = 400
export const GHOST_OFFSET = { min: -1500, max: 1500 } as const
export const GHOST_REACH = { min: 100, max: 2000, default: 520 } as const

export const defaultChalkboard = (frame = true): ChalkboardParams => ({ text: msg('Escreva aqui'), frame, demo: '', ghostX: 0, ghostY: 0, reach: GHOST_REACH.default })

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// a text a board was born with before the glyphs (chalkboard-legacy.ts), numbered or not ("3 · TITLE…"): today's
function currentText(text: string) {
  const numbered = /^(\d+ · )([\s\S]*)$/.exec(text)
  const now = LEGACY_CHALK_TEXTS.get(numbered ? numbered[2] : text)
  return now === undefined ? text : (numbered ? numbered[1] : '') + now
}

// `frame` (true unless false) is what kind of element stood here: a Texto saved as an element of its own (before
// they were one) comes with frame false from normalizeElement in layout.ts
export function normalizeChalkboard(raw: unknown, frame = true): ChalkboardParams {
  const d = defaultChalkboard(frame)
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Record<string, unknown>
  return {
    text: typeof r.text === 'string' ? currentText(r.text).slice(0, CHALK_TEXT_MAX) : d.text,
    frame: typeof r.frame === 'boolean' ? r.frame : frame,
    demo: isGhostId(r.demo) ? r.demo : '',
    ghostX: Math.round(clamp(num(r.ghostX, 0), GHOST_OFFSET.min, GHOST_OFFSET.max)),
    ghostY: Math.round(clamp(num(r.ghostY, 0), GHOST_OFFSET.min, GHOST_OFFSET.max)),
    reach: Math.round(clamp(num(r.reach, d.reach), GHOST_REACH.min, GHOST_REACH.max)),
  }
}

// a new board for a move: the move's own text, unless the board already says something else
export const chalkboardForDemo = (board: ChalkboardParams, demo: GhostId | '', text = isDemoId(demo) ? TRAINING_DEMOS[demo].text : '', previousText?: string): ChalkboardParams => {
  const standard = board.text.trim() === '' || board.text === defaultChalkboard().text || board.text === previousText || DEMO_IDS.some(id => TRAINING_DEMOS[id].text === board.text)
  return { ...board, demo, ...(standard && text ? { text } : {}) }
}

// a glyph on the board (a mark of the text, lib/input-glyphs.ts): its size by the text's, how many letters wide it
// counts and how much taller it makes its line
export const CHALK_GLYPH = { em: 1.3, letters: 2.5, line: 1.14 } as const

// the text's lines and the font size (px) that fits them in a w × h board (inside its frame)
export function chalkFit(text: string, w: number, h: number) {
  const lines = text.split('\n')
  const parts = lines.map(l => glyphParts(l))
  const longest = Math.max(1, ...parts.map(p => p.reduce((n, part) => n + (typeof part === 'string' ? [...part].length : CHALK_GLYPH.letters), 0)))
  const rows = parts.reduce((n, p) => n + (p.some(part => typeof part !== 'string') ? CHALK_GLYPH.line : 1), 0)
  const iw = Math.max(10, w - 44), ih = Math.max(10, h - 48)
  const size = Math.max(8, Math.min(ih / (rows * 1.22), iw / (longest * 0.5), 46))
  return { lines, size: Math.round(size * 10) / 10 }
}

// whether a player at (px, py) (world, feet) is near the board to see its ghost: within `reach` of its middle
// sideways, and up and down within `reach` of the board or of where the ghost starts
export function nearBoard(board: { x: number; y: number; w: number; h: number }, params: Pick<ChalkboardParams, 'reach' | 'ghostY'>, px: number, py: number) {
  const { reach } = params
  const startY = board.y + board.h + params.ghostY
  const top = Math.min(board.y, startY), bottom = Math.max(board.y + board.h, startY)
  return Math.abs(px - (board.x + board.w / 2)) <= reach && py >= top - reach && py <= bottom + reach
}
