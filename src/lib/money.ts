const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })

/** "$1,234.50". Null shows as a dash. */
export function formatMoney(n: number | null): string {
  return n === null ? '—' : cad.format(n)
}

// numeric(10,2) in schema.sql: at most 8 digits before the decimal point.
const MAX = 99_999_999.99
const PLAIN = /^(\d+(\.\d{1,2})?|\.\d{1,2})$/
const GROUPED = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/

/**
 * Parse a typed amount. Empty is null. Allows a leading "$", spaces and thousands commas
 * ("$1,200.50"). Rejects negatives, more than 2 decimals, other text, and values too big
 * for the database: those return 'invalid'.
 */
export function parseMoney(s: string): number | null | 'invalid' {
  const t = s.replace(/\s/g, '').replace(/^\$/, '')
  if (t === '') return s.trim() === '' ? null : 'invalid'
  if (!PLAIN.test(t) && !GROUPED.test(t)) return 'invalid'
  const n = Number(t.replace(/,/g, ''))
  return Number.isFinite(n) && n <= MAX ? n : 'invalid'
}

/** Show a stored amount in an input: "12.5" becomes "12.50", null becomes "". */
export function moneyInput(n: number | null): string {
  return n === null ? '' : n.toFixed(2)
}
