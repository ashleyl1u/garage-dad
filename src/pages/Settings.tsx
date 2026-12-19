import { useState } from 'react'
import { buildBackup, downloadFiles, type BackupFile } from '../lib/backup'
import { getLastExport, setLastExport, type LastExport } from '../lib/lastExport'
import { errorText, todayLocal } from '../lib/format'
import { ui } from '../lib/ui'

// What each table is called on screen (the UI says "job" for a ticket).
const NOUNS: Record<string, [string, string]> = {
  clients: ['client', 'clients'],
  cars: ['car', 'cars'],
  tickets: ['job', 'jobs'],
  parts: ['part', 'parts'],
}

function countsText(counts: Record<string, number>): string {
  return Object.entries(counts)
    .map(([table, n]) => {
      const [one, many] = NOUNS[table] ?? [table, table]
      return `${n.toLocaleString('en-CA')} ${n === 1 ? one : many}`
    })
    .join(', ')
}

function whenText(iso: string): string {
  return new Date(iso).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function Settings() {
  const [last, setLast] = useState<LastExport | null>(() => getLastExport())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ files: BackupFile[]; stored: boolean } | null>(null)

  async function exportBackup() {
    setBusy(true)
    setError(null)
    setDone(null)
    let files: BackupFile[]
    try {
      // Every table is loaded before anything downloads, so a failure leaves no partial backup.
      files = await buildBackup(todayLocal())
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      return
    }
    try {
      await downloadFiles(files)
    } catch (err) {
      setError(`The files couldn't be saved: ${errorText(err)}`)
      setBusy(false)
      return
    }
    const record: LastExport = {
      at: new Date().toISOString(),
      counts: Object.fromEntries(files.map((f) => [f.table, f.rows])),
    }
    const stored = setLastExport(record)
    setLast(record)
    setDone({ files, stored })
    setBusy(false)
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className={ui.sectionTitle}>Backup</h2>
        <div className={ui.card}>
          {last ? (
            <>
              <p className="font-semibold text-gray-900">Last backup on this device: {whenText(last.at)}</p>
              <p className="text-sm text-neutral-600">{countsText(last.counts)}</p>
            </>
          ) : (
            <p className="font-semibold text-gray-900">No backup yet on this device.</p>
          )}
          <p className="mt-2 text-sm text-neutral-600">
            Remembered in this browser only. A backup made on another phone, computer or browser doesn't show here.
          </p>
        </div>

        <button type="button" onClick={exportBackup} disabled={busy} className={`${ui.btnPrimary} w-full`}>
          {busy ? 'Exporting…' : 'Export backup'}
        </button>

        {error && (
          <div className={ui.errorBox} role="alert">
            <p>Backup failed: {error}</p>
            <p className="mt-1">Nothing was downloaded. You can try again.</p>
          </div>
        )}
        {done && (
          <div className={ui.card} role="status">
            <p className="font-semibold text-gray-900">Downloaded {done.files.length} files. Check your Downloads folder.</p>
            <ul className="mt-1 text-sm text-neutral-600">
              {done.files.map((f) => (
                <li key={f.name}>{f.name}</li>
              ))}
            </ul>
            {!done.stored && (
              <p className="mt-2 text-sm text-red-800">This browser wouldn't remember the backup date (private browsing?).</p>
            )}
          </div>
        )}

        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-600">
          <li>Best done on the computer. Phones may save only some of the files.</li>
          <li>Back up every week. Keep the dated files in two places (e.g. the computer and a USB stick or cloud drive).</li>
          <li>You can open the files in Excel or Numbers to look, but never save over them: that can change the data.</li>
        </ul>
      </section>
    </div>
  )
}
