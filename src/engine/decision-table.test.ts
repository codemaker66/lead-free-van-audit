import { describe, it, expect } from 'vitest'
import { lookupDecision } from './decision-table.ts'

describe('lookupDecision', () => {
  it('returns KEEP for "Out of scope"', () => {
    const result = lookupDecision('Out of scope', null)
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP')
    expect(result!.cutover_date).toBeNull()
  })

  it('returns KEEP for "Tap only - not applicable to LF requirements"', () => {
    const result = lookupDecision('Tap only - not applicable to LF requirements', null)
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP')
  })

  it('returns KEEP for "Product to be deleted"', () => {
    const result = lookupDecision(
      'Product to be deleted',
      "Out of scope - can continue to use leaded, as it's a legacy product"
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP')
  })

  it('returns KEEP_RELABEL for existing stock re-labeling with WaterMark', () => {
    const result = lookupDecision(
      'Existing Stock is Already Lead Free and require re-labeling',
      'Product label on carton should have WaterMark Lead Free Logo'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP_RELABEL')
  })

  it('returns REMOVE_ALL for "Lead Free from Mid-April Manufacture Date"', () => {
    const result = lookupDecision(
      'Lead Free from Mid-April Manufacture Date',
      'Not yet lead free - need to isolate stock'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('REMOVE_ALL')
  })

  it('returns REMOVE_ALL for "Lead Free from Jun 2026 Manufacture Date"', () => {
    const result = lookupDecision(
      'Lead Free from Jun 2026 Manufacture Date',
      'Not yet lead free - need to isolate stock'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('REMOVE_ALL')
  })

  it('returns CHECK_DATE for "Lead Free 1/11/2024 (Manufacture Date)" with cutover 2024-11-01', () => {
    const result = lookupDecision(
      'Lead Free 1/11/2024 (Manufacture Date)',
      'Serial Number or WaterMark Lead Free logo on the carton product label'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('CHECK_DATE')
    expect(result!.cutover_date).toBe('2024-11-01')
  })

  it('returns CHECK_DATE for "Lead Free 1/11/2025 (Ship Date)" with cutover 2025-11-01', () => {
    const result = lookupDecision(
      'Lead Free 1/11/2025 (Ship Date)',
      'Product label on carton should have WaterMark Lead Free Logo'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('CHECK_DATE')
    expect(result!.cutover_date).toBe('2025-11-01')
  })

  it('returns CHECK_LABEL for "Lead Free (Oct 2025)" with WaterMark logo', () => {
    const result = lookupDecision(
      'Lead Free (Oct 2025)',
      'Product label on carton should have WaterMark Lead Free Logo'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('CHECK_LABEL')
    expect(result!.cutover_date).toBe('2025-10-01')
  })

  it('returns CHECK_LABEL for "Lead Free (Feb 2026)" with LF letter', () => {
    const result = lookupDecision(
      'Lead Free (Feb 2026)',
      'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself'
    )
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('CHECK_LABEL')
    expect(result!.cutover_date).toBe('2026-02-01')
  })

  it('is case-insensitive on lookup', () => {
    const result = lookupDecision('out of scope', null)
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP')
  })

  it('handles whitespace trimming', () => {
    const result = lookupDecision('  Out of scope  ', '  ')
    expect(result).not.toBeNull()
    expect(result!.bucket).toBe('KEEP')
  })

  it('returns null for unknown pairs', () => {
    const result = lookupDecision('Never seen before', 'Something weird')
    expect(result).toBeNull()
  })

  it('distinguishes same LFD with different HTC values', () => {
    // "Lead Free (Oct 2025)" with WaterMark → CHECK_LABEL
    const r1 = lookupDecision(
      'Lead Free (Oct 2025)',
      'Product label on carton should have WaterMark Lead Free Logo'
    )
    // "Lead Free (Oct 2025)" with "already LF" → KEEP_RELABEL
    const r2 = lookupDecision(
      'Lead Free (Oct 2025)',
      'Product is already LF, if it does not have a WaterMark Lead Free logo, we can apply a LF sticker on it.'
    )
    expect(r1!.bucket).toBe('CHECK_LABEL')
    expect(r2!.bucket).toBe('KEEP_RELABEL')
  })
})
