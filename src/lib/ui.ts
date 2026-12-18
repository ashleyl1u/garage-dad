// Shared Tailwind class names. Plain, high contrast, 44px tap targets (min-h-11).
// Colours navy, steel, airy and mist are defined in src/index.css.
import type { TicketStatus } from './types'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel'
// Button shape without padding or weight, for buttons that set their own.
const btnCore = `inline-flex min-h-11 items-center justify-center rounded-lg text-base disabled:opacity-50 ${focus}`
const btnBase = `${btnCore} px-4 font-medium`
const cardBase = `min-h-11 rounded-lg border border-airy bg-white p-4 active:bg-mist ${focus}`
const inputBase = `mt-1 block min-h-11 w-full rounded-lg border border-airy bg-white ${focus}`
const linkBase = `inline-flex min-h-11 items-center underline ${focus}`

export const ui = {
  pageTitle: 'text-2xl font-semibold text-navy',
  sectionTitle: 'text-lg font-semibold text-navy',
  label: 'block text-sm font-medium',
  input: `${inputBase} px-3 text-base`,
  // Money: leaves room on the left for a "$" placed over the input (see MoneyInput in TicketForm).
  inputMoney: `${inputBase} h-12 pr-3 pl-7 text-lg font-semibold tabular-nums`,
  // Date: same height and text size as inputMoney. iPhones ignore the size of a date input unless its
  // built-in look is turned off (appearance-none), and centre the date unless told otherwise.
  inputDate: `${inputBase} h-12 min-w-0 appearance-none px-3 text-left text-lg [&::-webkit-date-and-time-value]:text-left`,
  btnPrimary: `${btnBase} bg-navy text-white`,
  btnSecondary: `${btnBase} border border-airy bg-white text-navy active:bg-mist`,
  btnDanger: `${btnBase} border border-red-300 bg-white text-red-700`,
  // Square ✕ button that removes a row.
  btnRemove: `${btnCore} w-11 shrink-0 border border-red-300 bg-white font-medium text-red-700`,
  // One choice in a group (the job status). Add statusBadge colours when selected.
  option: `${btnCore} gap-1.5 border-2 px-3`,
  optionOff: 'border-airy bg-white font-medium text-gray-900',
  // Dashed outline: adds something new (a client, a car, a part).
  btnAdd: `${btnBase} w-full border-2 border-dashed border-airy bg-white text-navy active:bg-mist`,
  card: 'block rounded-lg border border-airy bg-white p-4',
  cardLink: `block ${cardBase}`,
  // A job in a history list: date column, job and status, total on the right.
  jobRow: `grid grid-cols-[3.5rem_1fr_auto] items-start gap-3 ${cardBase}`,
  // A row to tap in a pick list: content on the left, a chevron on the right.
  pickRow: `flex min-h-14 w-full items-center gap-3 rounded-lg border border-airy bg-white px-4 py-3 text-left active:bg-mist ${focus}`,
  // Bar fixed to the bottom of the screen for the main action, clear of the phone's home bar.
  bottomBar:
    'fixed inset-x-0 bottom-0 z-10 border-t border-airy bg-mist px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
  errorBox: 'rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800',
  muted: 'text-sm text-gray-700',
  // Text links are 44px tall too, so they are easy to tap.
  link: `${linkBase} text-navy`,
  // A link on the dark navy strip.
  linkOnDark: `${linkBase} text-white`,
} as const

// Status colours. Always shown with the status text, never alone.
export const statusBadge: Record<TicketStatus, string> = {
  quote: 'border-purple-700 bg-purple-50 text-purple-900',
  scheduled: 'border-blue-700 bg-blue-50 text-blue-900',
  in_progress: 'border-amber-600 bg-amber-50 text-amber-900',
  complete: 'border-green-700 bg-green-50 text-green-900',
}
