import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** The empty spot at the right of the header (set by Layout), where a page can put its actions. */
export const HeaderSlotContext = createContext<HTMLElement | null>(null)

/** Shows its children at the right of the header, for as long as the page that renders it is open. */
export default function HeaderActions({ children }: { children: ReactNode }) {
  const slot = useContext(HeaderSlotContext)
  return slot ? createPortal(children, slot) : null
}
