// Types matching schema.sql

export type TicketStatus = 'quote' | 'scheduled' | 'in_progress' | 'complete'

export const STATUS_LABELS: Record<TicketStatus, string> = {
  quote: 'Quote',
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  complete: 'Complete',
}

export interface Client {
  id: string
  first_name: string
  last_name: string
  phone: string | null
  archived: boolean
  created_at: string
}

export interface Car {
  id: string
  client_id: string
  year: number | null
  make: string
  model: string
  vin: string | null
  archived: boolean
  created_at: string
}

export interface Ticket {
  id: string
  car_id: string
  job_name: string
  status: TicketStatus
  total_charged: number | null
  notes: string | null
  job_date: string
  created_at: string
}

export interface Part {
  id: string
  ticket_id: string
  name: string
  cost: number | null
  supplier_name: string | null
  created_at: string
}

// Derived shape: a client row with its cars, as returned by select('*, cars(*)').
export type ClientWithCars = Client & { cars: Car[] }
