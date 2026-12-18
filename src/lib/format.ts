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
