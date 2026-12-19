import { describe, expect, it } from 'vitest'
import { fetchAllPages, type Page } from './fetchAll'

type Row = { id: number }
const makeRows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i }))

/** A fake table: answers range requests like the API, returning at most `serverMax` rows per request. */
function fakeTable(total: number, serverMax = 1000) {
  const rows = makeRows(total)
  const calls: [number, number][] = []
  const fetchPage = async (from: number, to: number): Promise<Page<Row>> => {
    calls.push([from, to])
    const end = Math.min(to + 1, from + serverMax)
    return { data: rows.slice(from, end), error: null, count: total }
  }
  return { fetchPage, calls }
}

describe('fetchAllPages', () => {
  it('returns an empty list for an empty table', async () => {
    const t = fakeTable(0)
    expect(await fetchAllPages('clients', t.fetchPage)).toEqual([])
    expect(t.calls).toEqual([[0, 999]])
  })

  it('reads 999 rows in one request', async () => {
    const t = fakeTable(999)
    expect(await fetchAllPages('clients', t.fetchPage)).toHaveLength(999)
    expect(t.calls).toHaveLength(1)
  })

  it('reads exactly 1000 rows without an extra request', async () => {
    const t = fakeTable(1000)
    expect(await fetchAllPages('clients', t.fetchPage)).toHaveLength(1000)
    expect(t.calls).toEqual([[0, 999]])
  })

  it('reads 2500 rows in three pages, in order', async () => {
    const t = fakeTable(2500)
    const rows = await fetchAllPages('parts', t.fetchPage)
    expect(rows.map((r) => r.id)).toEqual(makeRows(2500).map((r) => r.id))
    expect(t.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ])
  })

  it('throws instead of truncating when the server returns fewer rows per request', async () => {
    const t = fakeTable(1200, 500)
    await expect(fetchAllPages('tickets', t.fetchPage)).rejects.toThrow('Got 500 of 1200 rows from tickets')
  })

  it('throws when a later page fails', async () => {
    const t = fakeTable(2500)
    const failing = (from: number, to: number) =>
      from === 1000 ? Promise.resolve({ data: null, error: { message: 'Failed to fetch' }, count: null }) : t.fetchPage(from, to)
    await expect(fetchAllPages('parts', failing)).rejects.toThrow("Couldn't load parts: Failed to fetch")
  })

  it('throws when the request itself throws', async () => {
    await expect(fetchAllPages('cars', () => Promise.reject(new Error('offline')))).rejects.toThrow("Couldn't load cars: offline")
  })

  it('throws when the rows do not match the count', async () => {
    const fetchPage = async (): Promise<Page<Row>> => ({ data: makeRows(10), error: null, count: 12 })
    await expect(fetchAllPages('cars', fetchPage)).rejects.toThrow('Got 10 of 12 rows from cars')
  })

  it('throws when the count is missing', async () => {
    const fetchPage = async (): Promise<Page<Row>> => ({ data: makeRows(3), error: null, count: null })
    await expect(fetchAllPages('cars', fetchPage)).rejects.toThrow('row count is missing')
  })

  it('stops instead of looping forever if full pages keep coming', async () => {
    const fetchPage = async (): Promise<Page<Row>> => ({ data: makeRows(1000), error: null, count: 1500 })
    // Two full pages give 2000 rows, more than counted: stops and throws.
    await expect(fetchAllPages('parts', fetchPage)).rejects.toThrow('2000 of 1500')
  })
})
