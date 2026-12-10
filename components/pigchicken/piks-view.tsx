"use client"

// "Piks" in the Itens panel: the bill seen up close (the Porco, its president), the piles as they lie on the floor
// for what they are worth, and the money bag empty and full. Nothing to set here: what each thing gives is set where
// it stands (Modo editor) and in the Configurações do Pátio.
import { useT } from "@/lib/i18n"
import { BAG, PIK_BILL, PIK_NOTE_BOX, pikBagSvg, pikNoteSvg, pikPileOf, pileRise } from "@/lib/pigchicken/piks-art"
import { PIKS_BAG_FULL, bagBills, pileLayers } from "@/lib/pigchicken/piks"

const PILES = [1, 10, 100, 1000]
const TALLEST = PIK_BILL.h + pileRise(pileLayers(PILES[PILES.length - 1])) + 4

export function PiksView() {
  const t = useT()
  const amount = (n: number) => n.toLocaleString("pt-BR")
  return (
    <div className="grid gap-4 px-4 py-4">
      <div role="img" aria-label={t("Nota de Piks")} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" style={{ aspectRatio: `${PIK_NOTE_BOX.w} / ${PIK_NOTE_BOX.h}` }} dangerouslySetInnerHTML={{ __html: pikNoteSvg(1) }} />
      {/* a sky behind them, as behind the Gaiolas */}
      <div className="grid grid-cols-4 items-end gap-2 rounded-md bg-[#5d7386] px-2 py-3 text-center text-white/85">
        {PILES.map(v => (
          <div key={v} className="grid gap-1">
            <svg aria-hidden viewBox={`${-PIK_BILL.w / 2 - 2} ${PIK_BILL.h / 2 + 2 - TALLEST} ${PIK_BILL.w + 4} ${TALLEST}`} className="block w-full" dangerouslySetInnerHTML={{ __html: pikPileOf(v) }} />
            <span>{amount(v)}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 items-end gap-2 rounded-md bg-[#5d7386] px-2 py-3 text-center text-white/85">
        {[1, 150, PIKS_BAG_FULL].map(v => (
          <div key={v} className="grid gap-1">
            <svg aria-hidden viewBox={`0 0 ${BAG.w} ${BAG.h}`} className="block w-full" dangerouslySetInnerHTML={{ __html: pikBagSvg(bagBills(v)) }} />
            <span>{amount(v)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
