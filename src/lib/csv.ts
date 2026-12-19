// CSV for the backup export (RFC 4180: CRLF line ends, quotes doubled inside quoted cells).
//
// No spreadsheet formula guard on purpose: the backup must hold the data exactly as stored so a restore
// is lossless. A guard would turn a phone "+1 416 555 0100" into "'+1 416 555 0100" and a note
// "- oil changed" into "'- oil changed". Open backup files in a spreadsheet only to look, never re-save them.

export type CsvValue = string | number | boolean | null | undefined

/** One cell: empty for null, true/false, numbers as JS writes them, text quoted when needed. */
function cell(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Can't write the number ${value} to CSV`)
    return String(value)
  }
  if (typeof value !== 'string') throw new Error(`Can't write a value of type ${typeof value} to CSV`)
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/** A header line from `columns`, then one line per row in that column order. Zero rows gives just the header. */
export function toCsv(columns: readonly string[], rows: readonly Record<string, unknown>[]): string {
  const lines = [columns.map(cell).join(',')]
  for (const row of rows) lines.push(columns.map((c) => cell(row[c])).join(','))
  return lines.join('\r\n') + '\r\n'
}

/** The file text: a UTF-8 byte-order mark first, so Excel and Numbers read Chinese and accented names correctly. */
export function csvFile(columns: readonly string[], rows: readonly Record<string, unknown>[]): string {
  return '\uFEFF' + toCsv(columns, rows)
}
