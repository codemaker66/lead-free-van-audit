/**
 * Hardcoded decision table for (Lead Free Date, How to Check) → triage bucket.
 *
 * This is a business-rule lookup, NOT a parseable format.
 * Every known (LFD, HTC) pair from the AU master list is mapped here.
 */
import type { Bucket } from '../types/index.ts'

export interface DecisionEntry {
  bucket: Bucket
  cutover_date: string | null
  instruction: string
}

interface RawEntry {
  lfd: string
  htc: string
  bucket: Bucket
  cutover_date: string | null
  instruction: string
}

const RAW_ENTRIES: readonly RawEntry[] = [
  // === KEEP ===
  {
    lfd: 'Out of scope',
    htc: '',
    bucket: 'KEEP',
    cutover_date: null,
    instruction: 'Out of scope — no action required.',
  },
  {
    lfd: 'Tap only - not applicable to LF requirements',
    htc: '',
    bucket: 'KEEP',
    cutover_date: null,
    instruction: 'Tap only — not applicable to lead-free requirements.',
  },
  {
    lfd: 'Product to be deleted',
    htc: 'Out of scope - can continue to use leaded, as it\'s a legacy product',
    bucket: 'KEEP',
    cutover_date: null,
    instruction: 'Legacy product, can continue to use.',
  },

  // === KEEP_RELABEL ===
  {
    lfd: 'Existing Stock is Already Lead Free and require re-labeling',
    htc: 'Product label on carton should have WaterMark Lead Free Logo',
    bucket: 'KEEP_RELABEL',
    cutover_date: null,
    instruction: 'Already lead-free. If no WaterMark LF logo on carton, apply LF sticker.',
  },
  {
    lfd: 'Existing Stock is Already Lead Free and require re-labeling',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'KEEP_RELABEL',
    cutover_date: null,
    instruction: 'Already lead-free. If no "LF" mark on carton, apply LF sticker.',
  },
  {
    lfd: 'Lead Free (Oct 2025)',
    htc: 'Product is already LF, if it does not have a WaterMark Lead Free logo, we can apply a LF sticker on it.',
    bucket: 'KEEP_RELABEL',
    cutover_date: null,
    instruction: 'Already lead-free. If no WaterMark LF logo, apply LF sticker.',
  },
  {
    lfd: 'Lead Free (Nov 2025)',
    htc: 'Product is already LF, if it does not have a WaterMark Lead Free logo, we can apply a LF sticker on it.',
    bucket: 'KEEP_RELABEL',
    cutover_date: null,
    instruction: 'Already lead-free. If no WaterMark LF logo, apply LF sticker.',
  },

  // === REMOVE_ALL ===
  {
    lfd: 'Lead Free from Mid-April Manufacture Date',
    htc: 'Not yet lead free - need to isolate stock',
    bucket: 'REMOVE_ALL',
    cutover_date: null,
    instruction: 'Not yet lead-free. Remove all units from van.',
  },
  {
    lfd: 'Lead Free from Jun 2026 Manufacture Date',
    htc: 'Not yet lead free - need to isolate stock',
    bucket: 'REMOVE_ALL',
    cutover_date: null,
    instruction: 'Not yet lead-free. Remove all units from van.',
  },

  // === CHECK_DATE ===
  {
    lfd: 'Lead Free 1/11/2024 (Manufacture Date)',
    htc: 'Serial Number or WaterMark Lead Free logo on the carton product label',
    bucket: 'CHECK_DATE',
    cutover_date: '2024-11-01',
    instruction: 'Check carton: manufacture date must be on or after 1 Nov 2024, OR carton must carry the WaterMark LF logo.',
  },
  {
    lfd: 'Lead Free 1/11/2025 (Ship Date)',
    htc: 'Product label on carton should have WaterMark Lead Free Logo',
    bucket: 'CHECK_DATE',
    cutover_date: '2025-11-01',
    instruction: 'Check carton: ship date must be on or after 1 Nov 2025, AND carton must carry the WaterMark LF logo.',
  },

  // === CHECK_LABEL ===
  {
    lfd: 'Lead Free (Aug 2025)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-08-01',
    instruction: 'Check carton for the letter "LF". Lead-free from August 2025.',
  },
  {
    lfd: 'Lead Free (Sep 2025)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-09-01',
    instruction: 'Check carton for the letter "LF". Lead-free from September 2025.',
  },
  {
    lfd: 'Lead Free (Oct 2025)',
    htc: 'Product label on carton should have WaterMark Lead Free Logo',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-10-01',
    instruction: 'Check carton for the WaterMark LF logo. Lead-free from October 2025.',
  },
  {
    lfd: 'Lead Free (Oct 2025)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-10-01',
    instruction: 'Check carton for the letter "LF". Lead-free from October 2025.',
  },
  {
    lfd: 'Lead Free (Nov 2025)',
    htc: 'Product label on carton should have WaterMark Lead Free Logo',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-11-01',
    instruction: 'Check carton for the WaterMark LF logo. Lead-free from November 2025.',
  },
  {
    lfd: 'Lead Free (Nov 2025)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-11-01',
    instruction: 'Check carton for the letter "LF". Lead-free from November 2025.',
  },
  {
    lfd: 'Lead Free (Dec 2025)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2025-12-01',
    instruction: 'Check carton for the letter "LF". Lead-free from December 2025.',
  },
  {
    lfd: 'Lead Free (Jan 2026)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2026-01-01',
    instruction: 'Check carton for the letter "LF". Lead-free from January 2026.',
  },
  {
    lfd: 'Lead Free (Feb 2026)',
    htc: 'Product label on carton should have the letter "LF" - it may not contain the WaterMark LF logo itself',
    bucket: 'CHECK_LABEL',
    cutover_date: '2026-02-01',
    instruction: 'Check carton for the letter "LF". Lead-free from February 2026.',
  },
]

/** Normalise a string for lookup: trim and lowercase. */
function normaliseKey(s: string): string {
  return s.trim().toLowerCase()
}

/** Build the composite key for the decision table lookup. */
function makeKey(lfd: string, htc: string): string {
  return `${normaliseKey(lfd)}|||${normaliseKey(htc)}`
}

// Build the frozen lookup map
const DECISION_MAP = new Map<string, DecisionEntry>()

for (const entry of RAW_ENTRIES) {
  const key = makeKey(entry.lfd, entry.htc)
  DECISION_MAP.set(key, {
    bucket: entry.bucket,
    cutover_date: entry.cutover_date,
    instruction: entry.instruction,
  })
}

Object.freeze(DECISION_MAP)

/**
 * Look up the triage decision for a given (Lead Free Date, How to Check) pair.
 * Returns the decision entry, or null if the pair is unknown.
 */
export function lookupDecision(lfd: string, htc: string | null): DecisionEntry | null {
  const key = makeKey(lfd, htc ?? '')
  return DECISION_MAP.get(key) ?? null
}
