import type { Car, Client } from './types'

/** "First Last" */
export function clientName(c: Pick<Client, 'first_name' | 'last_name'>): string {
  return [c.first_name, c.last_name].filter(Boolean).join(' ')
}

/** "2015 Honda Civic", skipping empty parts. */
export function carLabel(car: Pick<Car, 'year' | 'make' | 'model'>): string {
  return [car.year ?? '', car.make, car.model].map(String).filter((s) => s.trim() !== '').join(' ')
}

/** Trim text; an empty result becomes null. */
export function cleanText(s: string): string | null {
  const t = s.trim()
  return t === '' ? null : t
}

/** Today's date as YYYY-MM-DD in the device's local time zone (never UTC). */
export function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA')
}

/** "2026-12-17" becomes "Dec 17, 2026". Built from the parts, so the time zone can't shift the day. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' })
}

/** A readable message from anything thrown (an Error, a string, or something else). */
export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/** "2026-12-17" becomes { day: "Dec 17", year: "2026" }, for a date column. Time zone safe like formatDate. */
export function dateParts(isoDate: string): { day: string; year: string } {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return { day: isoDate, year: '' }
  return {
    day: new Date(y, m - 1, d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }),
    year: String(y),
  }
}

/** Local date as YYYY-MM-DD (never UTC). */
function localIso(d: Date): string {
  return d.toLocaleDateString('en-CA')
}

/** This week, Monday to Sunday, in local time, as YYYY-MM-DD dates. */
export function thisWeekLocal(today = new Date()): { start: string; end: string } {
  const sinceMonday = (today.getDay() + 6) % 7 // Sunday is 6 days after Monday
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - sinceMonday)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  return { start: localIso(start), end: localIso(end) }
}
