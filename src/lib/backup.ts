// The backup export: every row of every table, as one CSV file per table.
import { supabase } from './supabase'
import { csvFile } from './csv'
import { fetchAllPages } from './fetchAll'

// Column lists copied from schema.sql, in its order. When schema.sql changes, change these too
// (the export refuses to run if the database's columns differ from these).
export const BACKUP_TABLES = [
  { table: 'clients', columns: ['id', 'user_id', 'first_name', 'last_name', 'phone', 'archived', 'created_at'] },
  { table: 'cars', columns: ['id', 'user_id', 'client_id', 'year', 'make', 'model', 'vin', 'archived', 'created_at'] },
  {
    table: 'tickets',
    columns: ['id', 'user_id', 'car_id', 'job_name', 'status', 'total_charged', 'notes', 'job_date', 'created_at'],
  },
  { table: 'parts', columns: ['id', 'user_id', 'ticket_id', 'name', 'cost', 'supplier_name', 'created_at'] },
] as const

export type BackupTable = (typeof BACKUP_TABLES)[number]['table']
export type BackupFile = { name: string; text: string; table: BackupTable; rows: number }

/** Throws if a row has a column the list doesn't, or lacks one it has: never drop a column silently. */
function checkColumns(table: string, columns: readonly string[], rows: Record<string, unknown>[]) {
  const expected = [...columns].sort().join(',')
  for (const row of rows) {
    if (Object.keys(row).sort().join(',') !== expected) {
      throw new Error(`The ${table} columns don't match the database. The app's backup.ts needs updating.`)
    }
  }
}

/**
 * Loads every table in full, then builds the files named garage-<date>-<table>.csv.
 * Returns only when every table loaded; otherwise throws, so nothing partial is ever downloaded.
 */
export async function buildBackup(date: string): Promise<BackupFile[]> {
  const files: BackupFile[] = []
  for (const { table, columns } of BACKUP_TABLES) {
    // Ordered by id (unique), so pages never overlap or skip rows. Archived rows are included.
    const rows = await fetchAllPages<Record<string, unknown>>(table, (from, to) =>
      supabase.from(table).select('*', { count: 'exact' }).order('id').range(from, to),
    )
    checkColumns(table, columns, rows)
    files.push({ name: `garage-${date}-${table}.csv`, text: csvFile(columns, rows), table, rows: rows.length })
  }
  return files
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Saves each file through a hidden link, a moment apart so the browser keeps all of them. */
export async function downloadFiles(files: BackupFile[]): Promise<void> {
  for (const file of files) {
    const url = URL.createObjectURL(new Blob([file.text], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    // Freed later, not at once: some browsers are still reading the file just after the click.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    await wait(300)
  }
}
