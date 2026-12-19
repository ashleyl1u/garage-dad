// Fetch every row of a table in pages. Supabase returns at most 1000 rows per request (or fewer, if the
// project's "max rows" setting is lower), so a single request could silently cut a backup short.

export type Page<T> = {
  data: T[] | null
  error: { message: string } | null
  /** The table's total row count, asked for with { count: 'exact' }. */
  count: number | null
}

/**
 * Calls `fetchPage(from, to)` (inclusive row positions) page after page, in a stable order the caller sets,
 * until a page comes back short or every counted row has arrived. Throws, naming the table, on any error,
 * a missing count, or a row total that doesn't match the count: a backup is never silently truncated.
 */
export async function fetchAllPages<T>(
  table: string,
  fetchPage: (from: number, to: number) => PromiseLike<Page<T>>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = []
  let total: number | null = null
  for (let page = 0; ; page++) {
    const from = page * pageSize
    let res: Page<T>
    try {
      res = await fetchPage(from, from + pageSize - 1)
    } catch (err) {
      throw new Error(`Couldn't load ${table}: ${err instanceof Error ? err.message : String(err)}`)
    }
    if (res.error) throw new Error(`Couldn't load ${table}: ${res.error.message}`)
    if (!res.data) throw new Error(`Couldn't load ${table}: no rows came back`)
    if (total === null) {
      if (res.count === null) throw new Error(`Couldn't load ${table}: the row count is missing`)
      total = res.count
    }
    rows.push(...res.data)
    // Stop on a short page, or once every counted row is in (so exactly 1000 rows needs no extra request).
    // Every page that doesn't stop adds a full pageSize rows, so this always ends.
    if (res.data.length < pageSize || rows.length >= total) break
  }
  if (rows.length !== total) {
    throw new Error(`Got ${rows.length} of ${total} rows from ${table}. Nothing was saved; try again.`)
  }
  return rows
}
