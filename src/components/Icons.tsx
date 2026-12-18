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
