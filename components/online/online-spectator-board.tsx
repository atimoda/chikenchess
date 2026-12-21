"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChessgroundBoard } from "@/components/chessground-board";
import { Button } from "@/components/ui/button";
import { VersionChangelog } from "@/components/version-changelog";
import { useMusic } from "@/hooks/use-music";
import type { SharedPiece } from "@/hooks/use-online-match";
import { cities, getCityById } from "@/lib/cities-data";
import { useT } from "@/lib/i18n";
import { defaultCityKit } from "@/lib/music/city-kits";
import { combineOnlineKits } from "@/lib/music/online-kit";
import { onlineActionEvents, replayMatch } from "@/lib/online/domain";
import { roomRoleLabel } from "@/lib/online/lobby-updates";
import type { OnlineMatch } from "@/lib/online/types";

export function OnlineSpectatorBoard({ match, pieces, connected, onBack }: {
  match: OnlineMatch;
  pieces: SharedPiece[];
  connected: boolean;
  onBack: () => void;
}) {
  const t = useT();
  const [listening, setListening] = useState(false);
  const white = match.members.find(member => member.color === "w")!;
  const black = match.members.find(member => member.color === "b")!;
  const city = getCityById(match.context_city_id ?? white.city_id) ?? cities[0];
  const kit = useMemo(() => {
    const common = defaultCityKit(city.id)!;
    return combineOnlineKits(defaultCityKit(white.city_id) ?? common, defaultCityKit(black.city_id) ?? common, common);
  }, [city.id, white.city_id, black.city_id]);
  const { actions, boardMusic, teamMusic, result } = match.state;
  const replay = useMemo(() => replayMatch({ actions }), [actions]);
  const actionEvents = useMemo(() => onlineActionEvents(actions), [actions]);
  const { applySharedPiece, setTonality, setTeamTonality, setHarmony, activeSquares, pulseMonitor } = useMusic(
    replay.game, city, listening && !result, kit.bpm, kit.volume, false, listening, replay.positions,
    { initialKit: kit, actionEvents },
  );
  const root = boardMusic?.root ?? kit.root;
  const scale = boardMusic?.scale ?? kit.scale;
  const harmony = boardMusic?.harmony ?? kit.harmony;
  useEffect(() => {
    setTonality(root, scale);
    setHarmony(harmony);
  }, [setTonality, setHarmony, root, scale, harmony]);
  // each player's own key/scale once they paid to change it
  useEffect(() => {
    setTeamTonality("w", teamMusic?.w ?? null);
    setTeamTonality("b", teamMusic?.b ?? null);
  }, [setTeamTonality, teamMusic?.w?.root, teamMusic?.w?.scale, teamMusic?.b?.root, teamMusic?.b?.scale]);
  const shared = useRef(new Map<string, number>());
  useEffect(() => {
    for (const piece of pieces) {
      if (shared.current.get(piece.piece_id) === piece.revision) continue;
      if (applySharedPiece(piece.piece_id, piece.instrument, piece.effects)) {
        shared.current.set(piece.piece_id, piece.revision);
      }
    }
  }, [applySharedPiece, pieces]);

  const name = (member: typeof white) => member.user_id === "bot" ? t("Bot") : member.profile.display_name;
  const side = replay.game.turn() === "w" ? white : black;
  const status = result
    ? result.winner ? t("{name} wins", { name: name(result.winner === "w" ? white : black) }) : t("Draw")
    : connected ? t("{name} to move", { name: name(side) }) : t("Reconnecting…");

  return <main className="grid min-h-dvh justify-items-center bg-[#101713] px-4 py-5 text-white">
    <div className="flex w-full max-w-[min(100%,66dvh)] flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" onClick={onBack}>{t("Return to globe")}</Button>
        <span className="text-sm text-white/60">{t("Observer")}</span>
        <Button size="sm" variant="outline" aria-pressed={listening} disabled={!!result} onClick={() => setListening(value => !value)}>
          {listening && !result ? t("Pause") : t("Play")}
        </Button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{name(white)} · {roomRoleLabel("w", t)}</span>
        <span>{name(black)} · {roomRoleLabel("b", t)}</span>
      </div>
      <div className="aspect-square w-full">
        <ChessgroundBoard game={replay.game} matchPowers={replay.powers} cityColor={city.color}
          onMove={() => {}} movesDisabled isThinking={false} activeSquares={activeSquares}
          musicEffectsEnabled={listening} musicPulseMonitor={pulseMonitor} />
      </div>
      <footer className="flex items-center justify-between gap-2">
        <p role="status" className="text-sm text-primary">{status}</p>
        <VersionChangelog />
      </footer>
    </div>
  </main>;
}
