"use client"

// A key, gamepad button or mouse drawing: one character of PromptFont (lib/input-glyphs.ts says which). The font is
// PromptFont by Shinmera (Yukari Hafner), SIL Open Font License 1.1 (lib/fonts/promptfont), fetched only when a glyph
// is on the screen. It is never a fallback of a whole text: its characters sit on codepoints other scripts use.
import type { CSSProperties } from "react"
import localFont from "next/font/local"
import { cn } from "@/lib/utils"
import { glyphParts, type PadStyle } from "@/lib/input-glyphs"

const promptFont = localFont({ src: "../../lib/fonts/promptfont/promptfont.woff2", display: "block", preload: false, adjustFontFallback: false })
// for canvas text: ctx.font = `20px ${PROMPT_FONT_FAMILY}`
export const PROMPT_FONT_FAMILY = promptFont.style.fontFamily

// `name`: what it is, for screen readers; `titled`: the name also shows on hover
export function InputGlyph({ char, name, className, style, titled }: { char: string; name: string; className?: string; style?: CSSProperties; titled?: boolean }) {
  return <span role="img" aria-label={name} title={titled ? name : undefined} style={style} className={cn(promptFont.className, "inline-block font-normal not-italic leading-none", className)}>{char}</span>
}

// a text with `[A]`, `[pad:A]`, `[mouse:L]` marks drawn as glyphs (a PlayStation gamepad shows its own buttons)
export function GlyphText({ text, padStyle, glyphClassName, glyphStyle }: { text: string; padStyle?: PadStyle; glyphClassName?: string; glyphStyle?: CSSProperties }) {
  return <>{glyphParts(text, padStyle).map((part, i) => typeof part === "string" ? part : <InputGlyph key={i} char={part.glyph} name={part.mark} className={glyphClassName} style={glyphStyle} />)}</>
}
