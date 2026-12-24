"use client"

import { SaveToGameButton } from "./save-to-game-button"
import { saveDefaultReactions } from "@/lib/admin/game-defaults-client"
import { isOfficialGlobalReactions, saveGlobalReactions, useGlobalReactions } from "@/lib/music/global-reactions"

/** "Salvar no game" of Creative's global States & Events rules, with Versões and Reverter para o padrão (admin). Its own
 *  module because the defaults' client brings the Pátio's data, which Creative loads only for the admin. */
export default function SaveReactionsButton() {
  const global = useGlobalReactions()
  return <SaveToGameButton part="reactions" save={() => saveDefaultReactions(global)}
    onRevert={() => saveGlobalReactions(null)} revertDisabled={isOfficialGlobalReactions(global)} className="justify-end" />
}
