"use client"

// The Quadro de lousa's art: a green school chalkboard in a wooden frame with a chalk tray (unless Exibir quadro is
// off), its text written in white chalk (Cabin Sketch, a crumbly crayon-like hand) and fitted to the board
// (lib/pigchicken/chalkboard.ts). The marks of the text (`[A]`, `[pad:A]`: lib/input-glyphs.ts) are drawn as keys and
// buttons, the gamepad's after the connected one.
import { memo, type ReactNode } from "react"
import { Cabin_Sketch } from "next/font/google"
import { CHALK_GLYPH, chalkFit, type ChalkboardParams } from "@/lib/pigchicken/chalkboard"
import { useT } from "@/lib/i18n"
import { GlyphText } from "@/components/ui/input-glyph"
import { usePadStyle } from "@/hooks/use-pad-style"

export const chalkFont = Cabin_Sketch({ subsets: ["latin"], weight: ["400", "700"], display: "swap" })

const GLYPH_STYLE = { fontSize: `${CHALK_GLYPH.em}em` }

export const ChalkboardArt = memo(function ChalkboardArt({ board, w, h }: { board: ChalkboardParams; w: number; h: number }) {
  // Exibir quadro off (the palette's Texto): the text alone, with a stronger shadow to read over the scenery
  const frameless = !board.frame
  const t = useT()
  const padStyle = usePadStyle()
  // the unedited texts a board starts with are translated; whatever a player wrote shows as written
  // the training boards number their texts ("3 · TITLE…"): the number stays, the rest is the text to translate
  const numbered = board.text.match(/^(\d+ · )([\s\S]*)$/)
  const { lines, size } = chalkFit(t(board.text) !== board.text || !numbered ? t(board.text) : numbered[1] + t(numbered[2]), w, h)
  const text = (
    <div
      className={`${chalkFont.className} absolute inset-0 flex flex-col justify-center whitespace-pre px-[12px] py-[10px] text-center`}
      style={{
        fontSize: size,
        lineHeight: 1.18,
        color: "rgba(248,250,246,0.92)",
        textShadow: frameless
          ? "0 1px 4px rgba(0,0,0,0.65),0 0 1px rgba(255,255,255,0.55)"
          : "0 0 1px rgba(255,255,255,0.55),0 0 6px rgba(255,255,255,0.12)",
      }}
    >
      {lines.map((line, i) => <div key={i} style={i === 0 && lines.length > 1 ? { fontWeight: 700 } : undefined}>{line ? <GlyphText text={line} padStyle={padStyle} glyphClassName="mx-[-0.04em] align-[-0.24em]" glyphStyle={GLYPH_STYLE} /> : " "}</div>)}
    </div>
  )
  return frameless ? text : <ChalkFrame>{text}</ChalkFrame>
})

// the board itself, whatever is written on it (the globe's ranking too: components/chicken/ranking-board.tsx)
export function ChalkFrame({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 rounded-[6px] p-[10px] shadow-[0_8px_18px_rgba(0,0,0,0.35)]" style={{ background: "linear-gradient(135deg,#9a6a3a,#6e4521 60%,#5a3618)" }}>
      <div
        className="relative h-full w-full overflow-hidden rounded-[3px]"
        style={{ background: "radial-gradient(ellipse at 30% 25%,rgba(255,255,255,0.09),transparent 60%),radial-gradient(ellipse at 75% 80%,rgba(255,255,255,0.05),transparent 55%),#2f5b3f", boxShadow: "inset 0 0 22px rgba(0,0,0,0.45)" }}
      >
        {children}
      </div>
      {/* the chalk tray, with a stick of chalk */}
      <div className="absolute inset-x-[6%] bottom-[-6px] h-[8px] rounded-[2px] bg-[#5a3618] shadow-[0_3px_4px_rgba(0,0,0,0.35)]">
        <div className="absolute bottom-[5px] right-[18%] h-[5px] w-[22px] rounded-[2px] bg-[#f4f1e6]" />
      </div>
    </div>
  )
}
