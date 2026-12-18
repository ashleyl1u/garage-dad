// Shared Tailwind class names. Plain, high contrast, 44px tap targets (min-h-11).

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
const btnBase = `inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-base font-medium disabled:opacity-50 ${focus}`

export const ui = {
  pageTitle: 'text-2xl font-semibold',
  sectionTitle: 'text-lg font-semibold',
  label: 'block text-sm font-medium',
  input: `mt-1 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base ${focus}`,
  btnPrimary: `${btnBase} bg-gray-900 text-white`,
  btnSecondary: `${btnBase} border border-gray-300 bg-white text-gray-900`,
  btnDanger: `${btnBase} border border-red-300 bg-white text-red-700`,
  card: 'block rounded-lg border border-gray-300 bg-white p-4',
  cardLink: `block min-h-11 rounded-lg border border-gray-300 bg-white p-4 active:bg-gray-100 ${focus}`,
  errorBox: 'rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800',
  muted: 'text-sm text-gray-700',
  // Text links are 44px tall too, so they are easy to tap.
  link: `inline-flex min-h-11 items-center underline ${focus}`,
} as const
