import { describe, expect, it } from 'vitest'
import { csvFile, toCsv } from './csv'

/** A minimal RFC 4180 reader, only for checking that what toCsv writes reads back the same. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      i++
    } else field += ch
  }
  return rows
}

describe('toCsv', () => {
  it('writes a header and plain cells with CRLF line ends', () => {
    expect(toCsv(['a', 'b'], [{ a: 'x', b: 'y' }])).toBe('a,b\r\nx,y\r\n')
  })

  it('writes just the header for zero rows', () => {
    expect(toCsv(['id', 'name'], [])).toBe('id,name\r\n')
  })

  it('quotes cells with commas and doubles quotes', () => {
    expect(toCsv(['n'], [{ n: 'Smith, Jr.' }])).toBe('n\r\n"Smith, Jr."\r\n')
    expect(toCsv(['n'], [{ n: 'The "Boss"' }])).toBe('n\r\n"The ""Boss"""\r\n')
  })

  it('keeps LF and CRLF inside a quoted cell', () => {
    expect(toCsv(['n'], [{ n: 'line 1\nline 2' }])).toBe('n\r\n"line 1\nline 2"\r\n')
    expect(toCsv(['n'], [{ n: 'a\r\nb' }])).toBe('n\r\n"a\r\nb"\r\n')
  })

  it('writes null and undefined as empty cells', () => {
    expect(toCsv(['a', 'b', 'c'], [{ a: null, b: undefined }])).toBe('a,b,c\r\n,,\r\n')
  })

  it('writes booleans, numbers, dates and timestamps unchanged', () => {
    const row = { t: true, f: false, n: 12.5, y: 2015, d: '2026-12-19', ts: '2026-12-19T14:03:22.123456+00:00' }
    expect(toCsv(Object.keys(row), [row])).toBe('t,f,n,y,d,ts\r\ntrue,false,12.5,2015,2026-12-19,2026-12-19T14:03:22.123456+00:00\r\n')
  })

  it('keeps Chinese text, and it reads back the same', () => {
    const rows = [{ first_name: '小明', last_name: '王', notes: '換機油，檢查剎車\n下次: 輪胎' }]
    const text = toCsv(['first_name', 'last_name', 'notes'], rows)
    expect(text).toContain('小明,王')
    expect(parseCsv(text)).toEqual([['first_name', 'last_name', 'notes'], ['小明', '王', '換機油，檢查剎車\n下次: 輪胎']])
  })

  it('reads back tricky values exactly', () => {
    const values = ['a,b', '"', '""', 'x\ny', ' padded ', '', '陳 "Sam", Jr.\r\nline']
    const text = toCsv(['v'], values.map((v) => ({ v })))
    expect(parseCsv(text).slice(1).map((r) => r[0])).toEqual(values)
  })

  it('writes text starting with = + - @ unchanged (no formula guard in the backup)', () => {
    const values = ['=SUM(1)', '+1 416 555 0100', '-x', '@x']
    expect(toCsv(['v'], values.map((v) => ({ v })))).toBe('v\r\n=SUM(1)\r\n+1 416 555 0100\r\n-x\r\n@x\r\n')
  })

  it('throws on a value it cannot write', () => {
    expect(() => toCsv(['v'], [{ v: { a: 1 } }])).toThrow()
    expect(() => toCsv(['v'], [{ v: Number.NaN }])).toThrow()
  })
})

describe('csvFile', () => {
  it('puts the byte-order mark once, at the start', () => {
    const text = csvFile(['n'], [{ n: '王' }])
    expect(text.startsWith('\uFEFFn\r\n')).toBe(true)
    expect(text.indexOf('\uFEFF', 1)).toBe(-1)
  })
})
