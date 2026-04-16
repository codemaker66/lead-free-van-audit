import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseVanStockText } from './parse-van-stock.ts'

const FIXTURE_PATH = resolve(import.meta.dirname, '../../data/fixtures/Jack stock.txt')
const FIXTURE_TEXT = readFileSync(FIXTURE_PATH, 'utf-8')

describe('parseVanStockText', () => {
  const result = parseVanStockText(FIXTURE_TEXT)

  it('extracts van_id as 303I', () => {
    expect(result.van_id).toBe('303I')
  })

  it('extracts driver_name as Jack Gilford', () => {
    expect(result.driver_name).toBe('Jack Gilford')
  })

  it('extracts report_date as 2026-04-16', () => {
    expect(result.report_date).toBe('2026-04-16')
  })

  it('parses exactly 59 line items', () => {
    expect(result.lines).toHaveLength(59)
  })

  it('total quantity across all lines is 194', () => {
    const totalQty = result.lines.reduce((sum, l) => sum + l.qty, 0)
    expect(totalQty).toBe(194)
  })

  it('reported total matches parsed total (194)', () => {
    expect(result.total_reported).toBe(194)
  })

  it('produces no warnings on well-formed input', () => {
    expect(result.warnings).toHaveLength(0)
  })

  it('parses the first data row correctly', () => {
    const first = result.lines[0]!
    expect(first.item_code).toBe('88995')
    expect(first.description).toBe('Kit PCB - Classic Plus & Elite')
    expect(first.qty).toBe(2)
  })

  it('parses a row with Z00 GTIN suffix', () => {
    const item95316 = result.lines.find(l => l.item_code === '95316')!
    expect(item95316).toBeDefined()
    expect(item95316.gtin).toBe('95316Z00')
    expect(item95316.qty).toBe(2)
  })

  it('parses a row with -R suffix item code', () => {
    const item93179R = result.lines.find(l => l.item_code === '93179-R')!
    expect(item93179R).toBeDefined()
    expect(item93179R.qty).toBe(19)
  })

  it('parses 92319-RP as a separate line item', () => {
    const item92319RP = result.lines.find(l => l.item_code === '92319-RP')!
    expect(item92319RP).toBeDefined()
    expect(item92319RP.qty).toBe(1)
  })

  it('parses the last item on page 2 (99269)', () => {
    const last = result.lines.find(l => l.item_code === '99269')!
    expect(last).toBeDefined()
    expect(last.description).toBe('Safety Button HB6 5mm OD')
    expect(last.qty).toBe(1)
  })

  it('handles empty input gracefully', () => {
    const empty = parseVanStockText('')
    expect(empty.lines).toHaveLength(0)
    expect(empty.van_id).toBeNull()
    expect(empty.driver_name).toBeNull()
    expect(empty.report_date).toBeNull()
    expect(empty.total_reported).toBeNull()
  })

  it('warns when total does not match', () => {
    // Modify input: change REPORT TOTAL to a wrong number
    const modified = FIXTURE_TEXT.replace('REPORT TOTAL                   194', 'REPORT TOTAL                   200')
    const modResult = parseVanStockText(modified)
    expect(modResult.warnings.length).toBeGreaterThan(0)
    expect(modResult.warnings[0]).toMatch(/mismatch/i)
  })

  it('stores GTIN as null when GTIN matches item code', () => {
    // Item 90124: code=90124, gtin=90124 → should be null
    const item90124 = result.lines.find(l => l.item_code === '90124')!
    expect(item90124).toBeDefined()
    expect(item90124.gtin).toBeNull()
  })

  it('all 59 item codes are unique or correctly differentiated', () => {
    const codes = result.lines.map(l => l.item_code)
    const uniqueCodes = new Set(codes)
    expect(uniqueCodes.size).toBe(59)
  })
})
