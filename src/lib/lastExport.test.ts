import { describe, expect, it } from 'vitest'
import { daysSince, needsBackup, showReminder } from './lastExport'

const HOUR = 60 * 60 * 1000
const now = new Date('2026-12-19T12:00:00Z')
const ago = (ms: number) => ({ at: new Date(now.getTime() - ms).toISOString(), counts: {} })

describe('needsBackup', () => {
  it('is true when there has never been a backup', () => {
    expect(needsBackup(null, now)).toBe(true)
  })

  it('is false for a backup made today', () => {
    expect(needsBackup(ago(HOUR), now)).toBe(false)
  })

  it('is false at 6 days 23 hours', () => {
    expect(needsBackup(ago(7 * 24 * HOUR - HOUR), now)).toBe(false)
  })

  it('is true at exactly 7 days, and after', () => {
    expect(needsBackup(ago(7 * 24 * HOUR), now)).toBe(true)
    expect(needsBackup(ago(30 * 24 * HOUR), now)).toBe(true)
  })
})

describe('daysSince', () => {
  it('counts whole days', () => {
    expect(daysSince(ago(9 * 24 * HOUR + 5 * HOUR), now)).toBe(9)
  })
})

describe('showReminder', () => {
  const inFuture = (ms: number) => new Date(now.getTime() + ms).toISOString()

  it('shows when a backup is due and the banner was never ignored', () => {
    expect(showReminder(null, null, now)).toBe(true)
  })

  it('stays hidden while ignored, even with no backup ever', () => {
    expect(showReminder(null, inFuture(HOUR), now)).toBe(false)
  })

  it('shows again once the ignore time has passed', () => {
    expect(showReminder(null, inFuture(-HOUR), now)).toBe(true)
    expect(showReminder(null, inFuture(0), now)).toBe(true)
  })

  it('never shows when a recent backup exists', () => {
    expect(showReminder(ago(HOUR), null, now)).toBe(false)
  })
})
