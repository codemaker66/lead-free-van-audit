import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseVanStockText } from './parse-van-stock.ts'
import { matchItemCode, triage, triageAll } from './triage.ts'
import { MASTER_BY_CODE, MASTER_BY_GTIN } from '../data/master-list.generated.ts'
import type { MasterLookup, Bucket } from '../types/index.ts'

const FIXTURE_PATH = resolve(import.meta.dirname, '../../data/fixtures/Jack stock.txt')
const FIXTURE_TEXT = readFileSync(FIXTURE_PATH, 'utf-8')

const lookup: MasterLookup = {
  byCode: MASTER_BY_CODE,
  byGtin: MASTER_BY_GTIN,
}

const parsed = parseVanStockText(FIXTURE_TEXT)
const triaged = triageAll(parsed.lines, lookup)

describe('matchItemCode', () => {
  it('matches 91241 via EXACT_CODE', () => {
    const result = matchItemCode('91241', lookup)
    expect(result).not.toBeNull()
    expect(result!.rule).toBe('EXACT_CODE')
    expect(result!.item.item_code).toBe('91241')
  })

  it('matches 92319-RP via EXACT_CODE', () => {
    const result = matchItemCode('92319-RP', lookup)
    expect(result).not.toBeNull()
    expect(result!.rule).toBe('EXACT_CODE')
  })

  it('matches 92319 via APPEND_RP rule (→ 92319-RP)', () => {
    const result = matchItemCode('92319', lookup)
    expect(result).not.toBeNull()
    expect(result!.rule).toBe('APPEND_RP')
    expect(result!.item.item_code).toBe('92319-RP')
  })

  it('does NOT match 88995 (not in AU master list)', () => {
    const result = matchItemCode('88995', lookup)
    expect(result).toBeNull()
  })

  it('does NOT match 90790 (not in AU master list)', () => {
    const result = matchItemCode('90790', lookup)
    expect(result).toBeNull()
  })

  it('matches 95316 via EXACT_CODE', () => {
    const result = matchItemCode('95316', lookup)
    expect(result).not.toBeNull()
    expect(result!.rule).toBe('EXACT_CODE')
  })

  it('matches 93179-R via EXACT_CODE', () => {
    const result = matchItemCode('93179-R', lookup)
    expect(result).not.toBeNull()
    expect(result!.rule).toBe('EXACT_CODE')
  })
})

describe('triage', () => {
  it('every Jack stock line produces a valid AuditItem', () => {
    expect(triaged).toHaveLength(59)
    for (const item of triaged) {
      expect(item.van_code).toBeTruthy()
      expect(item.qty).toBeGreaterThan(0)
      expect(item.bucket).toBeTruthy()
      expect(item.instruction).toBeTruthy()
      expect(item.decision).toBe('pending')
    }
  })

  it('88995 is UNKNOWN (not in master list)', () => {
    const item = triaged.find(i => i.van_code === '88995')!
    expect(item).toBeDefined()
    expect(item.bucket).toBe('UNKNOWN')
    expect(item.matched_code).toBeNull()
    expect(item.instruction).toMatch(/not in AU master list/i)
  })

  it('90790 is UNKNOWN (not in master list)', () => {
    const item = triaged.find(i => i.van_code === '90790')!
    expect(item).toBeDefined()
    expect(item.bucket).toBe('UNKNOWN')
    expect(item.matched_code).toBeNull()
  })

  it('92319 matches 92319-RP via APPEND_RP and is not UNKNOWN', () => {
    const item = triaged.find(i => i.van_code === '92319')!
    expect(item).toBeDefined()
    expect(item.matched_code).toBe('92319-RP')
    expect(item.match_rule).toBe('APPEND_RP')
    expect(item.bucket).not.toBe('UNKNOWN')
  })

  it('only 88995 and 90790 are UNKNOWN', () => {
    const unknowns = triaged.filter(i => i.bucket === 'UNKNOWN')
    const unknownCodes = unknowns.map(i => i.van_code).sort()
    expect(unknownCodes).toEqual(['88995', '90790'])
  })

  it('assigns valid buckets to all matched items', () => {
    const validBuckets: Bucket[] = ['KEEP', 'KEEP_RELABEL', 'CHECK_DATE', 'CHECK_LABEL', 'REMOVE_ALL', 'UNKNOWN']
    for (const item of triaged) {
      expect(validBuckets).toContain(item.bucket)
    }
  })

  it('items with CHECK_DATE have a cutover_date', () => {
    const checkDate = triaged.filter(i => i.bucket === 'CHECK_DATE')
    for (const item of checkDate) {
      expect(item.cutover_date).not.toBeNull()
      // ISO date format
      expect(item.cutover_date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('items with CHECK_LABEL have a cutover_date', () => {
    const checkLabel = triaged.filter(i => i.bucket === 'CHECK_LABEL')
    for (const item of checkLabel) {
      expect(item.cutover_date).not.toBeNull()
    }
  })

  it('items with KEEP have no cutover_date', () => {
    const keep = triaged.filter(i => i.bucket === 'KEEP')
    for (const item of keep) {
      expect(item.cutover_date).toBeNull()
    }
  })

  it('items with REMOVE_ALL have an instruction about removing', () => {
    const remove = triaged.filter(i => i.bucket === 'REMOVE_ALL')
    for (const item of remove) {
      expect(item.instruction.toLowerCase()).toMatch(/remove/)
    }
  })

  it('all items start with decision=pending', () => {
    for (const item of triaged) {
      expect(item.decision).toBe('pending')
      expect(item.decision_at).toBeNull()
    }
  })
})

describe('triage snapshot', () => {
  it('full triage output matches snapshot', () => {
    // Snapshot the bucket assignments for regression detection
    const summary = triaged.map(i => ({
      van_code: i.van_code,
      matched_code: i.matched_code,
      match_rule: i.match_rule,
      bucket: i.bucket,
      cutover_date: i.cutover_date,
    }))
    expect(summary).toMatchSnapshot()
  })
})
