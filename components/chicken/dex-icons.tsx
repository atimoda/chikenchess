// Icons of the Destreza categories that the icon set has no plain drawing for (character-select.tsx): a trumpet
// (Sopros), a small keyboard (Teclas), a pistol (Armas Leves), a bazooka (Pesadas) and a playing card (Utilitárias).
// Drawn like the rest of the set: 24 px box, a 2 px line in the current colour.
type Props = { className?: string; style?: React.CSSProperties }

function Icon({ className, style, children }: Props & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={style}>
      {children}
    </svg>
  )
}

// mouthpiece on the left, three valves on the lead pipe, the loop under them and the bell on the right
export const TrumpetIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M2 11v2.5" />
    <path d="M2 12.25h13" />
    <path d="M15 11l6.5-4v10.5L15 13.5" />
    <path d="M6 12.25v3.25a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5v-3.25" />
    <path d="M8 12.25V8.5M10.5 12.25V8.5M13 12.25V8.5" />
    <path d="M7 7.5h2M9.5 7.5h2M12 7.5h2" strokeWidth={1.6} />
  </Icon>
)

// five white keys and the three black ones between them (as C to G)
export const KeysIcon = (p: Props) => (
  <Icon {...p}>
    <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
    <path d="M6.3 12v7M10.1 12v7M13.9 5v14M17.7 12v7" strokeWidth={1.5} />
    <path d="M4.8 5h3v8h-3zM8.6 5h3v8h-3zM16.2 5h3v8h-3z" fill="currentColor" stroke="none" />
  </Icon>
)

// pointing right: the slide, the grip down to the left and the trigger guard
export const PistolIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M3 7.5h18v4.5H11.5L10 13.5H8L7 18.5H3l1.5-6.5H3z" />
    <path d="M10 13.5v.5a1.5 1.5 0 0 1-1.5 1.5h-1" />
  </Icon>
)

// the long tube with its wider mouth, the flared back, a sight on top and two grips below
export const BazookaIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M4 9h15v4H4z" />
    <path d="M19 8h2.5v6H19" />
    <path d="M4 9.5L2 8.5v5l2-1" />
    <path d="M10 9V7h2v2" />
    <path d="M9 13v3.5M14 13v3.5" />
  </Icon>
)

// a card with a diamond in the middle and a pip in two corners
export const CardIcon = (p: Props) => (
  <Icon {...p}>
    <rect x="5.5" y="2.5" width="13" height="19" rx="2" />
    <path d="M12 8.5l2.5 3.5-2.5 3.5-2.5-3.5z" fill="currentColor" strokeWidth={1.5} />
    <path d="M8.5 5.5h.01M15.5 18.5h.01" strokeWidth={2.5} />
  </Icon>
)
