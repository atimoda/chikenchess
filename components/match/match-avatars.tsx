"use client"

// The players' avatars inside the egg counters of every match mode, and the panels they open: the player's own
// profile, an online opponent's card (the mode's own) and the bot's panel, where its kind and difficulty change.
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { StepSelect } from "@/components/ui/step-select"
import { ProfilePane } from "@/components/online/profile-pane"
import { useOnline } from "@/components/online/online-provider"
import { ChickenHeadIcon } from "@/components/chicken/chicken-vestiario"
import { BOT_AVATAR_SIZE, botAvatarRuns } from "@/lib/bot-avatar-art"
import { BOT_KINDS, BOT_KIND_NAMES, BOT_LEVELS, BOT_LEVEL_NAMES, type BotKind, type BotLevel } from "@/lib/chess-bots"
import { getChickenConfig, subscribeChickenConfig } from "@/lib/chicken/config"
import { readLocalProfile } from "@/lib/online/client"
import type { PlayerProfile } from "@/lib/game-progression"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

/** The bot's pixel-art bird: a goose (Xadrez Puro) or a turkey (ChickenBot), painted by its difficulty. */
export function BotAvatar({ kind, level, className }: { kind: BotKind; level: BotLevel; className?: string }) {
  const runs = useMemo(() => botAvatarRuns(kind, level), [kind, level])
  return <svg aria-hidden="true" viewBox={`0 0 ${BOT_AVATAR_SIZE} ${BOT_AVATAR_SIZE}`} shapeRendering="crispEdges" className={cn("block h-full w-full", className)}>
    {runs.map(run => <rect key={`${run.x},${run.y}`} x={run.x} y={run.y} width={run.w} height={1} fill={run.color} />)}
  </svg>
}

/** This browser's chicken, its head as the Vestiário dresses it. */
export function OwnChickenAvatar() {
  const look = useSyncExternalStore(subscribeChickenConfig, () => getChickenConfig().look, () => getChickenConfig().look)
  return <ChickenHeadIcon look={look} />
}

/** Someone known only by name: the first letter on a color of their own. */
export function LetterAvatar({ name, seed }: { name: string; seed: string }) {
  let hue = 0
  for (const c of seed) hue = (hue * 31 + c.charCodeAt(0)) % 360
  return <span aria-hidden="true" className="flex h-full w-full items-center justify-center rounded-full text-[13px] font-bold text-[#05060c]" style={{ background: `hsl(${hue} 70% 68%)` }}>
    {name.trim().charAt(0).toUpperCase() || "?"}
  </span>
}

/** The avatar inside an egg counter: a button that opens the player's panel. */
export function CounterAvatar({ label, onClick, round = false, children }: { label: string; onClick: () => void; round?: boolean; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick}
    className={cn("pointer-events-auto block h-6 w-6 shrink-0 overflow-hidden transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-current", round && "rounded-full")}>
    {children}
  </button>
}

const DIALOG = "z-[140] max-w-sm border-white/20 bg-[#101713] text-white"
// over the Pátio (a Mesa de chickenchess), above its canvas and header
const EMBED_DIALOG = "z-[260]"

/** The player's own profile, the same as the globe's Profile tab. */
export function PlayerProfileDialog({ open, onOpenChange, embed = false }: { open: boolean; onOpenChange: (open: boolean) => void; embed?: boolean }) {
  const t = useT()
  const { openLogin } = useOnline()
  // this browser's campaign profile (eggs, points, cities), read again each time the panel opens
  const [profile, setProfile] = useState<PlayerProfile | null>(null)
  useEffect(() => { if (open) setProfile(readLocalProfile()) }, [open])
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={cn(DIALOG, "max-w-md", embed && EMBED_DIALOG)} closeLabel={t("Fechar")}>
      <DialogTitle className="sr-only">{t("Your profile")}</DialogTitle>
      <ProfilePane playerProfile={profile} onSignIn={() => { onOpenChange(false); openLogin() }} />
    </DialogContent>
  </Dialog>
}

/** The bot's panel: its name and difficulty, and the dropdowns that change them during the match. */
export function BotProfileDialog({ open, onOpenChange, kind, level, onKindChange, onLevelChange, embed = false }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: BotKind
  level: BotLevel
  onKindChange: (kind: BotKind) => void
  onLevelChange: (level: BotLevel) => void
  embed?: boolean
}) {
  const t = useT()
  const field = "h-8 rounded-l-md border border-white/15 bg-[#0b110e] px-2 text-sm text-white"
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={cn(DIALOG, embed && EMBED_DIALOG)} closeLabel={t("Fechar")}>
      <DialogHeader className="flex-row items-center gap-3">
        <span className="h-16 w-16 shrink-0"><BotAvatar kind={kind} level={level} /></span>
        <div className="min-w-0">
          <DialogTitle className="truncate font-mono text-lg">{t(BOT_KIND_NAMES[kind])}</DialogTitle>
          <DialogDescription className="font-mono text-sm text-white/60">{t(BOT_LEVEL_NAMES[level])}</DialogDescription>
        </div>
      </DialogHeader>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 font-mono text-sm">
        <label htmlFor="bot-kind" className="text-white/60">{t("Bot")}</label>
        <StepSelect id="bot-kind" aria-label={t("Bot")} className={cn(field, "w-full")} value={kind} onChange={event => onKindChange(event.target.value as BotKind)}>
          {BOT_KINDS.map(option => <option key={option} value={option}>{t(BOT_KIND_NAMES[option])}</option>)}
        </StepSelect>
        <label htmlFor="bot-level" className="text-white/60">{t("Dificuldade")}</label>
        <StepSelect id="bot-level" aria-label={t("Dificuldade")} className={cn(field, "w-full")} value={level} onChange={event => onLevelChange(event.target.value as BotLevel)}>
          {BOT_LEVELS.map(option => <option key={option} value={option}>{t(BOT_LEVEL_NAMES[option])}</option>)}
        </StepSelect>
      </div>
    </DialogContent>
  </Dialog>
}
