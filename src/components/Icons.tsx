import type { ReactNode } from 'react'

// Small stroke icons drawn inline (no icon library). Decorative: pair them with text or an aria-label.
type Props = { className?: string }

function Svg({ className = 'size-5', children }: Props & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  )
}

export const ChevronLeft = (p: Props) => <Svg {...p}><path d="M15 6l-6 6 6 6" /></Svg>
export const ChevronRight = (p: Props) => <Svg {...p}><path d="M9 6l6 6-6 6" /></Svg>
export const Plus = (p: Props) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
export const Check = (p: Props) => <Svg {...p}><path d="M5 12l5 5 9-10" /></Svg>
export const Close = (p: Props) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>
export const Search = (p: Props) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
export const Pencil = (p: Props) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></Svg>
export const Trash = (p: Props) => (
  <Svg {...p}><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></Svg>
)
export const Phone = (p: Props) => (
  <Svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></Svg>
)
export const CarIcon = (p: Props) => (
  <Svg {...p}><path d="M5 16v-4l2-5h10l2 5v4" /><path d="M3 16h18v2H3z" /><path d="M5 12h14" /></Svg>
)
export const Person = (p: Props) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Svg>
/** Three vertical dots: "more actions". */
export const Dots = (p: Props) => (
  <Svg {...p}>
    <circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none" />
  </Svg>
)
/** A cog: settings. */
export const Gear = (p: Props) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" />
  </Svg>
)
/** A door with an arrow leaving: sign out. */
export const SignOut = (p: Props) => (
  <Svg {...p}><path d="M14 4H5v16h9" /><path d="M10 12h10M16 8l4 4-4 4" /></Svg>
)
