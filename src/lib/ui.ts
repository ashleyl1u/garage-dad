// Shared Tailwind class names. Mostly white, grey-filled fields, black pill buttons, rounded corners.
// Text stays dark for bright light; tap targets at least 44px (min-h-11 / size-11).
import type { TicketStatus } from './types'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
// Button shape without height, padding or weight, for buttons that set their own.
const btnCore = `inline-flex items-center justify-center rounded-full text-base disabled:opacity-40 ${focus}`
const btnBase = `${btnCore} min-h-12 px-5 font-semibold`
const cardBase = `min-h-11 rounded-3xl border border-neutral-200 bg-white p-4 active:bg-neutral-50 ${focus}`
const inputBase = `mt-1.5 block w-full rounded-2xl border-0 bg-neutral-100 text-gray-900 placeholder:text-neutral-500 ${focus}`
const linkBase = `inline-flex min-h-11 items-center underline underline-offset-4 ${focus}`

export const ui = {
  pageTitle: 'text-3xl font-semibold tracking-tight text-gray-900',
  sectionTitle: 'text-xl font-semibold text-gray-900',
  label: 'block text-sm font-medium text-neutral-700',
  input: `${inputBase} min-h-12 px-4 text-base`,
  // Money: leaves room on the left for a "$" placed over the input (see MoneyInput in TicketForm).
  inputMoney: `${inputBase} h-12 pr-4 pl-8 text-lg font-semibold tabular-nums`,
  // Date: same height and text size as inputMoney. iPhones ignore the size of a date input unless its
  // built-in look is turned off (appearance-none); then the date sits at the top and centres sideways,
  // so the line height matches the box (centred up and down) and the value is aligned left.
  inputDate: `${inputBase} h-12 min-w-0 appearance-none px-4 py-0 text-left text-lg leading-[3rem] [&::-webkit-date-and-time-value]:text-left`,
  // Search: a grey pill with room on the left for a magnifier icon (see SearchBox).
  search: `block h-14 w-full rounded-full border-0 bg-neutral-100 pr-5 pl-12 text-base text-gray-900 placeholder:text-neutral-500 ${focus}`,
  btnPrimary: `${btnBase} bg-black text-white active:bg-neutral-800`,
  btnSecondary: `${btnBase} bg-neutral-100 text-gray-900 active:bg-neutral-200`,
  btnDanger: `${btnBase} bg-red-50 text-red-700 active:bg-red-100`,
  btnDangerSolid: `${btnBase} bg-red-700 text-white active:bg-red-800`,
  // Round icon button (back, add). Give it an aria-label.
  btnIcon: `${btnCore} size-11 shrink-0 bg-neutral-100 text-gray-900 active:bg-neutral-200`,
  btnIconPrimary: `${btnCore} size-14 shrink-0 bg-black text-white active:bg-neutral-800`,
  // Round ✕ button that removes a row.
  btnRemove: `${btnCore} size-11 shrink-0 bg-red-50 font-semibold text-red-700 active:bg-red-100`,
  // One choice in a group (the job status). Add statusBadge colours when selected.
  option: `${btnCore} min-h-12 gap-1.5 px-3`,
  optionOff: 'bg-neutral-100 font-medium text-gray-900',
  // Dashed outline: adds something new (a client, a car, a part).
  btnAdd: `${btnBase} w-full border-2 border-dashed border-neutral-300 bg-white text-gray-900 active:bg-neutral-50`,
  // One label-and-value line in an outlined box of facts (the job's status, date, total).
  factRow: 'flex min-h-14 items-center justify-between gap-3 px-4',
  // A date that can be changed in place (the job page): light grey, like the form fields, so it reads as editable.
  inlineDate: `h-11 min-w-0 cursor-pointer appearance-none rounded-xl border-0 bg-neutral-100 px-3 text-right text-[17px] leading-[2.75rem] font-medium text-gray-900 disabled:opacity-50 [&::-webkit-date-and-time-value]:text-right ${focus}`,
  card: 'rounded-3xl border border-neutral-200 bg-white p-4',
  cardLink: `block ${cardBase}`,
  // A row in a list, separated by a thin line; content on the left, a chevron on the right.
  listRow: `flex min-h-16 w-full items-center gap-3 border-t border-neutral-200 py-3 text-left active:bg-neutral-50 ${focus}`,
  // Bar fixed to the bottom of the screen for the main action, clear of the phone's home bar.
  bottomBar:
    'fixed inset-x-0 bottom-0 z-10 border-t border-neutral-200 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
  errorBox: 'rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800',
  // A reminder that needs doing soon (no backup for a week), not an error.
  warnBox: 'rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950',
  muted: 'text-sm text-neutral-600',
  // Text links are 44px tall too, so they are easy to tap.
  link: `${linkBase} text-gray-900`,
} as const

// Status colours, soft fills. Always shown with the status text, never alone.
export const statusBadge: Record<TicketStatus, string> = {
  quote: 'bg-purple-100 text-purple-900',
  scheduled: 'bg-blue-100 text-blue-900',
  in_progress: 'bg-amber-100 text-amber-900',
  complete: 'bg-green-100 text-green-900',
}
