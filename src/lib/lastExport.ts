// When this device last exported a backup. Kept in this browser's localStorage only: a backup made on
// another phone, computer or browser doesn't show here.

export type LastExport = { at: string; counts: Record<string, number> }

const KEY = 'garage.lastExport'
const DAY_MS = 24 * 60 * 60 * 1000
export const BACKUP_EVERY_DAYS = 7

/** The last export, or null if none (or storage is blocked, or the value is unreadable). */
export function getLastExport(): LastExport | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as LastExport
    return typeof value?.at === 'string' && !Number.isNaN(Date.parse(value.at)) ? value : null
  } catch {
    return null
  }
}

/** Records an export. Returns false if the browser wouldn't store it (e.g. private browsing). */
export function setLastExport(value: LastExport): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Whole days since the last export (0 on the same day it was made, counted in 24-hour steps). */
export function daysSince(last: LastExport, now = new Date()): number {
  return Math.floor((now.getTime() - Date.parse(last.at)) / DAY_MS)
}

/** True when there has never been an export on this device, or the last one is 7 or more days old. */
export function needsBackup(last: LastExport | null, now = new Date()): boolean {
  return last === null || daysSince(last, now) >= BACKUP_EVERY_DAYS
}
