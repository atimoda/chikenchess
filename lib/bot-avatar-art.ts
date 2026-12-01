// Pixel-art avatars of the match bots: the Xadrez Puro is a goose, the ChickenBot a turkey. One 16×16 drawing per
// kind, each pixel a letter naming its role; every difficulty paints the same drawing with its own palette.
import type { BotKind, BotLevel } from './chess-bots'

export const BOT_AVATAR_SIZE = 16

// '.' is empty. Goose: O outline, H head and neck, S neck shade, C cheek, E eye, B beak, D beak shade, N body,
// M wing. Turkey: O outline, F and G the fan's two feathers, T the fan's tips, H head, S head shade, E eye, B beak,
// W snood and wattle, N body, M body shade.
const SPRITES: Record<BotKind, readonly string[]> = {
  pure: [
    '................',
    '.......OOOO.....',
    '......OHHHHO....',
    '.....OHHHHHHO...',
    '.....OHHHEHHOOO.',
    '.....OCCHHHHBBBO',
    '.....OCCHHHHBDDO',
    '......OCSHHOOOO.',
    '.......OSHHO....',
    '.......OSHHO....',
    '......OSSHHO....',
    '...OOOOSHHHNOO..',
    '..ONNNNNNNNNNNO.',
    '.ONMMMMNNNNNNNNO',
    '.OMMMMMMMNNNNMO.',
    '..OOOOOOOOOOOO..',
  ],
  chicken: [
    '................',
    '....OOOOOOOO....',
    '..OOTTTTTTTTOO..',
    '.OTTTFFGGFFTTTO.',
    'OTTGFFFGGFFFGTTO',
    'OTGGFFOOOOFFGGTO',
    'OTGGFOHHHHOFGGTO',
    'OFGGFOEHHEOFGGFO',
    'OFFGFOHBWHOFGFFO',
    'OFFFFOSWWSOFFFFO',
    '.OONNNOWWONNNOO.',
    '..ONNNNOONNNNO..',
    '.ONMNNNNNNNNMNO.',
    '.ONMMNNNNNNMMNO.',
    '.OMMMMNNNNMMMMO.',
    '..OOOOOOOOOOOO..',
  ],
}

type Palette = Record<string, string>

// Each difficulty has one theme for both birds: Fácil natural, Médio grey and blue, Difícil black and red,
// Especialista violet and gold, Jedi a brown robe with a green glow.
const PALETTES: Record<BotKind, Record<BotLevel, Palette>> = {
  pure: {
    easy: { O: '#2a2118', H: '#f5f1e6', S: '#cfc7b3', C: '#f5f1e6', E: '#1c1917', B: '#f59e0b', D: '#c2410c', N: '#ebe5d4', M: '#c4bba4' },
    medium: { O: '#1e2228', H: '#9aa3ae', S: '#6b7480', C: '#d4d9de', E: '#0f1114', B: '#fb923c', D: '#c2410c', N: '#a8a29e', M: '#78716c' },
    hard: { O: '#0b0b0d', H: '#26262b', S: '#141417', C: '#f4f4f5', E: '#ef4444', B: '#3f3f46', D: '#18181b', N: '#7c5c3e', M: '#4e3826' },
    expert: { O: '#1a1033', H: '#5b3fd1', S: '#3b2794', C: '#e9d5ff', E: '#fde047', B: '#facc15', D: '#a16207', N: '#6d4fe0', M: '#43309a' },
    jedi: { O: '#1a120a', H: '#e8f5e3', S: '#b6d4ad', C: '#ffffff', E: '#22c55e', B: '#4ade80', D: '#15803d', N: '#7a5230', M: '#4d3218' },
  },
  chicken: {
    easy: { O: '#24170c', F: '#8b5a2b', G: '#5c3a1e', T: '#ead7ae', H: '#9ecae1', S: '#6ba3c7', E: '#111111', B: '#e8c27a', W: '#dc2626', N: '#6b4423', M: '#3f2a17' },
    medium: { O: '#1b1f26', F: '#8a96a6', G: '#5d6878', T: '#e5e7eb', H: '#93c5fd', S: '#60a5fa', E: '#0f172a', B: '#e2c48b', W: '#ef4444', N: '#6b7280', M: '#4b5563' },
    hard: { O: '#080809', F: '#2b2b30', G: '#18181b', T: '#b91c1c', H: '#e2e8f0', S: '#94a3b8', E: '#dc2626', B: '#a1a1aa', W: '#b91c1c', N: '#27272a', M: '#121214' },
    expert: { O: '#1a1033', F: '#6d4fe0', G: '#43309a', T: '#facc15', H: '#e9d5ff', S: '#c4b5fd', E: '#1e1b4b', B: '#facc15', W: '#f43f5e', N: '#5b3fd1', M: '#3b2794' },
    jedi: { O: '#1a120a', F: '#166534', G: '#14532d', T: '#4ade80', H: '#dcfce7', S: '#a7d8b4', E: '#22c55e', B: '#d9c08a', W: '#22c55e', N: '#7a5230', M: '#4d3218' },
  },
}

export interface BotAvatarRun { x: number; y: number; w: number; color: string }

/** The avatar as horizontal runs of one color (few rects to draw), row by row. */
export function botAvatarRuns(kind: BotKind, level: BotLevel): BotAvatarRun[] {
  const palette = PALETTES[kind][level]
  const runs: BotAvatarRun[] = []
  SPRITES[kind].forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const role = row[x]
      let w = 1
      while (row[x + w] === role) w++
      if (role !== '.' && palette[role]) runs.push({ x, y, w, color: palette[role] })
      x += w
    }
  })
  return runs
}

/** The avatar's main color for this difficulty (a frame or glow around it). */
export function botAvatarAccent(kind: BotKind, level: BotLevel): string {
  const palette = PALETTES[kind][level]
  return kind === 'pure' ? palette.H : palette.F
}
