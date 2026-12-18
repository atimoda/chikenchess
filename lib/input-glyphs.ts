// The drawings of keys, gamepad buttons and the mouse: characters of PromptFont (lib/fonts/promptfont, shown through
// components/ui/input-glyph.tsx). Pure tables: a bind token of lib/chicken/controls.ts (Key:KeyA, Pad:b0, Pad:a1+)
// to its character, and the `[...]` marks a text may carry (the Quadro de lousa's) to the same characters.
//
// The characters sit on codepoints other scripts use (the keycaps are the fullwidth forms, FF01–FF5E; the gamepad is
// in the arrows and math blocks), so PromptFont is never a fallback of a whole text: only a glyph's own span uses it.

export type PadStyle = 'xbox' | 'playstation'

const cp = (code: number) => String.fromCodePoint(code)

// the standard gamepad's buttons by index (Pad:b0 = bottom face button ...), in each make's own drawing
const PAD_BUTTONS: Record<PadStyle, number[]> = {
  //     A       B       X       Y       LB      RB      LT      RT      View    Menu    L3      R3      ↑       ↓       ←       →       Home
  xbox: [0x21d3, 0x21d2, 0x21d0, 0x21d1, 0x2198, 0x2199, 0x2196, 0x2197, 0x21fa, 0x21fb, 0x21ba, 0x21bb, 0x219f, 0x21a1, 0x219e, 0x21a0, 0x21f9],
  //            ✕       ○       □       △       L1      R1      L2      R2      Create  Options L3      R3      ↑       ↓       ←       →       PS      Touchpad
  playstation: [0x21e3, 0x21e2, 0x21e0, 0x21e1, 0x21b0, 0x21b1, 0x21b2, 0x21b3, 0x2206, 0x2208, 0x21ef, 0x21f0, 0x219f, 0x21a1, 0x219e, 0x21a0, 0x21f9, 0x2207],
}
// the sticks' directions by axis (Pad:a0- = left stick to the left ...): LS ← → ↑ ↓, RS ← → ↑ ↓
const PAD_AXES = [0x21bc, 0x21c0, 0x21be, 0x21c2, 0x21bd, 0x21c1, 0x21bf, 0x21c3]

// the keys with a drawing of their own, by KeyboardEvent.code
const KEYS: Record<string, number> = {
  Space: 0x243a, ShiftLeft: 0x244f, ShiftRight: 0x2450, ControlLeft: 0x244d, ControlRight: 0x244e, AltLeft: 0x244b, AltRight: 0x244c,
  MetaLeft: 0x2452, MetaRight: 0x2452, Tab: 0x242b, CapsLock: 0x242c, Backspace: 0x242d, Enter: 0x242e, Escape: 0x242f,
  PrintScreen: 0x2430, ScrollLock: 0x2431, Pause: 0x2432, NumLock: 0x2433, Insert: 0x2434, Home: 0x2435, PageUp: 0x2436,
  Delete: 0x2437, End: 0x2438, PageDown: 0x2439, ArrowLeft: 0x23f4, ArrowRight: 0x23f5, ArrowUp: 0x23f6, ArrowDown: 0x23f7,
  NumpadDecimal: 0x247e, NumpadEnter: 0x247f, NumpadSubtract: 0x2480, NumpadAdd: 0x2481, NumpadDivide: 0x2482, NumpadMultiply: 0x2483, NumpadEqual: 0x2484, Numpad0: 0x247d,
}
// what the US layout prints on the punctuation keys (a keyboard of another layout tells its own: `printed`)
const US_PUNCTUATION: Record<string, string> = { Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', IntlBackslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', BracketLeft: '[', BracketRight: ']' }
// the accented keycaps the font has (they take the place of the fullwidth lowercase letters)
const ACCENTED: Record<string, number> = { 'Ä': 0xff41, 'À': 0xff42, 'Ç': 0xff43, 'É': 0xff45, 'È': 0xff46, 'Ö': 0xff4f, 'Ü': 0xff55, 'Ù': 0xff56 }

// the keycap that prints `char` (a letter, a digit or a punctuation mark), or null
export function keycapGlyph(char: string): string | null {
  const c = char.toUpperCase()
  if ([...c].length !== 1) return null
  if (ACCENTED[c]) return cp(ACCENTED[c])
  const code = c.codePointAt(0)!
  return (code >= 0x21 && code <= 0x60) || (code >= 0x7b && code <= 0x7e) ? cp(0xfee0 + code) : null
}

// a key by its KeyboardEvent.code; `printed`: what this keyboard's layout prints on it, when known
export function keyGlyph(code: string, printed?: string | null): string | null {
  if (KEYS[code]) return cp(KEYS[code])
  const f = /^F(\d{1,2})$/.exec(code)
  if (f && +f[1] >= 1 && +f[1] <= 12) return cp(0x245f + +f[1])
  const n = /^Numpad([1-9])$/.exec(code)
  if (n) return cp(0x2473 + +n[1])
  if (/^Key[A-Z]$/.test(code)) return keycapGlyph(code.slice(3))
  if (/^Digit\d$/.test(code)) return keycapGlyph(code.slice(5))
  const char = printed ?? US_PUNCTUATION[code]
  return char ? keycapGlyph(char) : null
}

// a gamepad button or stick direction by the part of its token after "Pad:" (b0, a1+)
export function padGlyph(value: string, style: PadStyle = 'xbox'): string | null {
  const b = /^b(\d+)$/.exec(value)
  if (b) { const code = PAD_BUTTONS[style][+b[1]]; return code ? cp(code) : null }
  const a = /^a(\d+)([+-])$/.exec(value)
  const code = a ? PAD_AXES[+a[1] * 2 + (a[2] === '+' ? 1 : 0)] : undefined
  return code ? cp(code) : null
}

// a bind token's drawing (null: it has none, show its name)
export function bindGlyph(token: string | null, style: PadStyle = 'xbox', printed?: string | null): string | null {
  if (!token) return null
  const value = token.slice(token.indexOf(':') + 1)
  return token.startsWith('Pad:') ? padGlyph(value, style) : token.startsWith('Key:') ? keyGlyph(value, printed) : null
}

// the fixed things: the mouse's buttons and wheel, the devices, groups of keys and whole sticks
export const INPUT_GLYPHS = {
  mouse: cp(0x243e), mouseLeft: cp(0x27f5), mouseRight: cp(0x27f6), mouseMiddle: cp(0x27f7), wheelUp: cp(0x27f0), wheelDown: cp(0x27f1), wheel: cp(0x27f2), mouseMove: cp(0x27fc),
  gamepad: cp(0x243c), keyboard: cp(0x243d), wasd: cp(0x2423), arrows: cp(0x2424), shift: cp(0x2429), ctrl: cp(0x2427), alt: cp(0x2428),
  leftStick: cp(0x21cb), rightStick: cp(0x21cc), leftStickSides: cp(0x21c4), leftStickUpDown: cp(0x21c5), rightStickSides: cp(0x21c6), rightStickUpDown: cp(0x21f5), dpad: cp(0x21ce),
} as const

// ---- marks in a text ----
// `[A]` a key, `[pad:A]` a gamepad button, `[mouse:L]` a mouse button: names in any case. Whatever is not a known
// name stays as written, brackets and all.

// keys by name (single characters go by their keycap)
const KEY_MARKS: Record<string, string> = {
  SPACE: 'Space', 'ESPAÇO': 'Space', ESPACO: 'Space', TAB: 'Tab', ENTER: 'Enter', ESC: 'Escape', CAPS: 'CapsLock', BKSP: 'Backspace', BACKSPACE: 'Backspace',
  DEL: 'Delete', INS: 'Insert', HOME: 'Home', END: 'End', PGUP: 'PageUp', PGDN: 'PageDown', CMD: 'MetaLeft',
  '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown',
}
const KEY_GROUP_MARKS: Record<string, string> = { SHIFT: INPUT_GLYPHS.shift, CTRL: INPUT_GLYPHS.ctrl, ALT: INPUT_GLYPHS.alt, WASD: INPUT_GLYPHS.wasd, ARROWS: INPUT_GLYPHS.arrows, SETAS: INPUT_GLYPHS.arrows }
// gamepad buttons by their Xbox name (a PlayStation gamepad shows its own drawing of the same button)
const PAD_MARKS: Record<string, string> = {
  A: 'b0', B: 'b1', X: 'b2', Y: 'b3', LB: 'b4', RB: 'b5', LT: 'b6', RT: 'b7', SELECT: 'b8', START: 'b9', L3: 'b10', R3: 'b11',
  '↑': 'b12', '↓': 'b13', '←': 'b14', '→': 'b15', HOME: 'b16', L1: 'b4', R1: 'b5', L2: 'b6', R2: 'b7',
  'LS←': 'a0-', 'LS→': 'a0+', 'LS↑': 'a1-', 'LS↓': 'a1+', 'RS←': 'a2-', 'RS→': 'a2+', 'RS↑': 'a3-', 'RS↓': 'a3+',
}
const PAD_GROUP_MARKS: Record<string, string> = { LS: INPUT_GLYPHS.leftStick, RS: INPUT_GLYPHS.rightStick, 'LS↔': INPUT_GLYPHS.leftStickSides, 'LS↕': INPUT_GLYPHS.leftStickUpDown, 'RS↔': INPUT_GLYPHS.rightStickSides, 'RS↕': INPUT_GLYPHS.rightStickUpDown, DPAD: INPUT_GLYPHS.dpad }
const MOUSE_MARKS: Record<string, string> = { L: INPUT_GLYPHS.mouseLeft, R: INPUT_GLYPHS.mouseRight, M: INPUT_GLYPHS.mouseMiddle, '↑': INPUT_GLYPHS.wheelUp, '↓': INPUT_GLYPHS.wheelDown, '↕': INPUT_GLYPHS.wheel, MOVE: INPUT_GLYPHS.mouseMove }

// the drawing of what is written between the brackets, or null
export function markGlyph(mark: string, style: PadStyle = 'xbox'): string | null {
  const name = mark.trim().toUpperCase()
  if (name === 'PAD') return INPUT_GLYPHS.gamepad
  if (name === 'MOUSE') return INPUT_GLYPHS.mouse
  if (name.startsWith('PAD:')) { const v = name.slice(4); return PAD_GROUP_MARKS[v] ?? (PAD_MARKS[v] ? padGlyph(PAD_MARKS[v], style) : null) }
  if (name.startsWith('MOUSE:')) return MOUSE_MARKS[name.slice(6)] ?? null
  if (KEY_GROUP_MARKS[name]) return KEY_GROUP_MARKS[name]
  if (KEY_MARKS[name]) return keyGlyph(KEY_MARKS[name])
  if (/^F\d{1,2}$/.test(name)) return keyGlyph(name)
  return keycapGlyph(name)
}

// a text in pieces: plain stretches and the glyphs of its marks (`mark`: as written, for the accessible name)
export type GlyphPart = string | { glyph: string; mark: string }
export function glyphParts(text: string, style: PadStyle = 'xbox'): GlyphPart[] {
  const out: GlyphPart[] = []
  let plain = ''
  let at = 0
  for (const m of text.matchAll(/\[([^[\]\n]{1,12})\]/g)) {
    const glyph = markGlyph(m[1], style)
    if (!glyph) continue
    plain += text.slice(at, m.index)
    if (plain) out.push(plain)
    plain = ''
    out.push({ glyph, mark: m[1].trim() })
    at = m.index + m[0].length
  }
  plain += text.slice(at)
  if (plain || !out.length) out.push(plain)
  return out
}

// the marks offered when writing a text (the Quadro de lousa's editor), by device
export const MARK_PALETTE: { device: 'keys' | 'pad' | 'mouse'; marks: string[] }[] = [
  { device: 'keys', marks: ['W', 'A', 'S', 'D', 'E', 'Q', 'R', 'F', 'SPACE', 'SHIFT', 'CTRL', 'TAB', 'ENTER', '←', '↑', '→', '↓'] },
  { device: 'pad', marks: [
    'pad', 'pad:A', 'pad:B', 'pad:X', 'pad:Y', 'pad:LB', 'pad:RB', 'pad:LT', 'pad:RT', 'pad:LS', 'pad:RS',
    'pad:L3', 'pad:R3', 'pad:DPAD', 'pad:↑', 'pad:↓', 'pad:←', 'pad:→', 'pad:SELECT', 'pad:START',
    'pad:LS↑', 'pad:LS↓', 'pad:LS←', 'pad:LS→', 'pad:RS↑', 'pad:RS↓', 'pad:RS←', 'pad:RS→',
  ] },
  { device: 'mouse', marks: ['mouse', 'mouse:L', 'mouse:R', 'mouse:M', 'mouse:↕', 'mouse:MOVE'] },
]
