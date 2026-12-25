// SVG art of the Casa de ópera (lib/pigchicken/opera.ts), after the Opernhaus Dortmund of 1966 seen in a cut: the glass
// foyer, the hall under its shell of copper and the stage under its tower, room by room in components/pigchicken/opera/.
// The solid parts are drawn on the very outline that is solid (lib/pigchicken/opera-building.ts). What moves (doors,
// seats, people, instruments, the dark) is drawn on the canvas, components/pigchicken/draw/opera.ts.
import { memo, useId } from "react"
import { useT } from "@/lib/i18n"
import { Behind, Building, Foundation } from "./opera/building"
import { BoxOfficeSign, Foyer } from "./opera/foyer"
import { Hall } from "./opera/hall"
import { H, Paints, W, type Paint } from "./opera/parts"
import { Stage } from "./opera/stage"

export const OperaArt = memo(function OperaArt() {
  const t = useT(), id = useId().replace(/:/g, "")
  const u: Paint = name => `url(#${id}${name})`
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <defs><Paints id={id} /></defs>
      <Behind u={u} /><Foundation u={u} /><Foyer u={u} /><Hall u={u} /><Stage u={u} /><Building u={u} />
      <BoxOfficeSign word={t("Bilheteria")} />
    </svg>
  )
})
