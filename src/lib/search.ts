import type { ClientWithCars } from './types'

const PHONE_LIKE = /^[\d()+.\s-]+$/
const digitsOnly = (s: string) => s.replace(/\D/g, '')

/**
 * Filter clients so that every typed word matches at least one of: first name, last name,
 * phone, or any car's VIN, make or model (case-insensitive substring).
 * A word made only of digits and phone punctuation also matches the phone's digits,
 * so "416555" and "416-555" both find "(416) 555-1234". Keeps the input order.
 */
export function searchClients(clients: ClientWithCars[], query: string): ClientWithCars[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return clients

  return clients.filter((client) => {
    const fields = [
      client.first_name,
      client.last_name,
      client.phone ?? '',
      ...client.cars.flatMap((car) => [car.vin ?? '', car.make, car.model]),
    ].map((f) => f.toLowerCase())
    const phoneDigits = digitsOnly(client.phone ?? '')

    return words.every((word) => {
      if (fields.some((f) => f.includes(word))) return true
      if (phoneDigits && PHONE_LIKE.test(word)) {
        const d = digitsOnly(word)
        return d !== '' && phoneDigits.includes(d)
      }
      return false
    })
  })
}
