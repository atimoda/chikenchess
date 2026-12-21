"use client"

// The players' avatars inside the egg counters of every match mode, and the panels they open: the player's own
// profile, an online opponent's card (the mode's own) and the bot's panel, where its kind and difficulty change.
import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react"
import { Check, ChevronDown, Copy, UserPlus } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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

/** The avatar inside an egg counter (the counter itself is the button that opens the player's panel). */
export function CounterAvatarFace({ round = false, children }: { round?: boolean; children: ReactNode }) {
  return <span aria-hidden="true" className={cn("block h-6 w-6 shrink-0 overflow-hidden", round && "rounded-full")}>
    {children}
  </span>
}

const DIALOG = "z-[140] max-w-sm cursor-grab border-white/20 bg-[#101713] text-white data-[dragging=true]:cursor-grabbing"
// over the Pátio (a Mesa de chickenchess), above its canvas and header
const EMBED_DIALOG = "z-[260]"
// the backdrop of the profile panels: 30% more see-through than the other dialogs' (black at 75%)
const PROFILE_BACKDROP = "bg-black/[0.525]"

/** The player's own profile, the same as the globe's Profile tab. */
export function PlayerProfileDialog({ open, onOpenChange, embed = false }: { open: boolean; onOpenChange: (open: boolean) => void; embed?: boolean }) {
  const t = useT()
  const { openLogin } = useOnline()
  // this browser's campaign profile (eggs, points, cities), read again each time the panel opens
  const [profile, setProfile] = useState<PlayerProfile | null>(null)
  useEffect(() => { if (open) setProfile(readLocalProfile()) }, [open])
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent draggable overlayClassName={PROFILE_BACKDROP} className={cn(DIALOG, "max-w-md", embed && EMBED_DIALOG)} closeLabel={t("Fechar")}>
      <DialogTitle className="sr-only">{t("Your profile")}</DialogTitle>
      <ProfilePane playerProfile={profile} onSignIn={() => { onOpenChange(false); openLogin() }} />
    </DialogContent>
  </Dialog>
}

/** A title that is its own dropdown: the title's letters, no dropdown fill (only a light one on hover or when open). */
function TitleDropdown<T extends string>({ label, value, options, names, onChange, className, color }: {
  label: string
  value: T
  options: readonly T[]
  names: Record<T, string>
  onChange: (value: T) => void
  className?: string
  color: string
}) {
  const t = useT()
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label={label} title={label}
        className={cn("-ml-1.5 inline-flex max-w-[calc(100%+0.375rem)] items-center gap-1 rounded-md px-1.5 text-left transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none data-[state=open]:bg-white/10", className)}>
        <span className="truncate">{t(names[value])}</span>
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 opacity-60" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="z-[300] min-w-40 font-mono" style={{ "--title-pick": `color-mix(in srgb, ${color} 50%, black)` } as CSSProperties}>
      <DropdownMenuRadioGroup value={value} onValueChange={next => onChange(next as T)}>
        {options.map(option => <DropdownMenuRadioItem key={option} value={option}
          className={cn("text-sm hover:bg-[var(--title-pick)] focus:bg-[var(--title-pick)] data-[highlighted]:bg-[var(--title-pick)]", option === value ? "text-white" : "text-white/60")}>
          {t(names[option])}
        </DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}

/**
 * The bot's panel: its name and difficulty are the dropdowns that change them during the match; at the bottom,
 * Convidar um amigo (the friends popup) and Copiar link (the link of a private lobby with this city's kit).
 */
export function BotProfileDialog({ open, onOpenChange, kind, level, onKindChange, onLevelChange, onInviteFriend, onCopyLink, linkCopied = false, inviteError, cityColor = "#ffffff", embed = false }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: BotKind
  level: BotLevel
  onKindChange: (kind: BotKind) => void
  onLevelChange: (level: BotLevel) => void
  onInviteFriend?: () => void
  onCopyLink?: () => void
  linkCopied?: boolean
  inviteError?: string | null
  cityColor?: string
  embed?: boolean
}) {
  const t = useT()
  const footerButton = "inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md border border-white/15 px-3 font-mono text-xs text-white transition-colors hover:border-[var(--city-neon)] hover:bg-[var(--city-neon)] hover:text-black focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--city-neon)] active:brightness-90"
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent draggable overlayClassName={PROFILE_BACKDROP} className={cn(DIALOG, embed && EMBED_DIALOG)} closeLabel={t("Fechar")} style={{ "--city-neon": cityColor } as CSSProperties}>
      <DialogHeader className="flex-row items-center gap-3">
        <span className="h-16 w-16 shrink-0"><BotAvatar kind={kind} level={level} /></span>
        <div className="flex min-w-0 flex-1 flex-col items-start">
          <DialogTitle asChild>
            <div className="max-w-full font-mono text-lg font-semibold leading-tight">
              <TitleDropdown label={t("Bot")} value={kind} options={BOT_KINDS} names={BOT_KIND_NAMES} onChange={onKindChange} color={cityColor} />
            </div>
          </DialogTitle>
          <DialogDescription asChild>
            <div className="max-w-full font-mono text-sm text-white/60">
              <TitleDropdown label={t("Dificuldade")} value={level} options={BOT_LEVELS} names={BOT_LEVEL_NAMES} onChange={onLevelChange} color={cityColor} />
            </div>
          </DialogDescription>
        </div>
      </DialogHeader>
      {(onInviteFriend || onCopyLink) && <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          {onInviteFriend && <button type="button" className={footerButton} onClick={onInviteFriend}>
            <UserPlus aria-hidden="true" className="size-4" />{t("Invite a friend")}
          </button>}
          {onCopyLink && <button type="button" className={footerButton} onClick={onCopyLink} aria-live="polite">
            {linkCopied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}{t(linkCopied ? "Link copiado" : "Copiar link")}
          </button>}
        </div>
        {inviteError && <p role="alert" className="break-words text-xs text-rose-200">{inviteError}</p>}
      </div>}
    </DialogContent>
  </Dialog>
}
