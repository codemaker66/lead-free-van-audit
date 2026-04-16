/**
 * Triage engine: matches van stock items against the master list,
 * then classifies each into an action bucket via the decision table.
 */
import type { ParsedLine, AuditItem, MasterItem, MasterLookup, MatchRule } from '../types/index.ts'
import { lookupDecision } from './decision-table.ts'

interface MatchResult {
  item: MasterItem
  rule: MatchRule
}

/**
 * Attempt to match a van stock item code against the master list.
 * Tries each normalisation rule in order; first match wins.
 */
export function matchItemCode(
  vanCode: string,
  lookup: MasterLookup,
): MatchResult | null {
  const codeLower = vanCode.toLowerCase()

  // Rule 1: Exact match on Item Code
  const exactCode = lookup.byCode[codeLower]
  if (exactCode) {
    return { item: exactCode, rule: 'EXACT_CODE' }
  }

  // Rule 2: Exact match on GTIN
  const exactGtin = lookup.byGtin[codeLower]
  if (exactGtin) {
    return { item: exactGtin, rule: 'EXACT_GTIN' }
  }

  // Rule 3: Strip Z## suffix from van code, retry on Item Code
  const stripZMatch = codeLower.match(/^(.+?)z\d+$/i)
  if (stripZMatch) {
    const stripped = stripZMatch[1]!.toLowerCase()
    const found = lookup.byCode[stripped]
    if (found) {
      return { item: found, rule: 'STRIP_Z_SUFFIX' }
    }
  }

  // Rule 4: Strip AU suffix from van code, retry on Item Code
  const stripAuMatch = codeLower.match(/^(.+?)au$/i)
  if (stripAuMatch) {
    const stripped = stripAuMatch[1]!.toLowerCase()
    const found = lookup.byCode[stripped]
    if (found) {
      return { item: found, rule: 'STRIP_AU_SUFFIX' }
    }
  }

  // Rule 5: Append -RP to van code and retry
  const withRp = `${codeLower}-rp`
  const foundRp = lookup.byCode[withRp]
  if (foundRp) {
    return { item: foundRp, rule: 'APPEND_RP' }
  }

  // No match
  return null
}

/**
 * Triage a single van stock line item.
 * Matches it against the master list, then classifies via the decision table.
 */
export function triage(
  item: ParsedLine,
  lookup: MasterLookup,
): AuditItem {
  const match = matchItemCode(item.item_code, lookup)

  if (!match) {
    return {
      van_code: item.item_code,
      matched_code: null,
      match_rule: null,
      description: item.description,
      gtin: item.gtin,
      qty: item.qty,
      bucket: 'UNKNOWN',
      cutover_date: null,
      instruction: 'Item not in AU master list — flag to supervisor.',
      source_lfd: null,
      source_htc: null,
      decision: 'pending',
      decision_at: null,
      observed_mfg_date: null,
      driver_note: null,
    }
  }

  const masterItem = match.item
  const decision = lookupDecision(masterItem.lead_free_date, masterItem.how_to_check)

  if (!decision) {
    console.warn(
      `Unknown (LFD, HTC) pair for item ${masterItem.item_code}: ` +
      `LFD="${masterItem.lead_free_date}", HTC="${masterItem.how_to_check ?? ''}"`
    )
    return {
      van_code: item.item_code,
      matched_code: masterItem.item_code,
      match_rule: match.rule,
      description: item.description,
      gtin: item.gtin,
      qty: item.qty,
      bucket: 'UNKNOWN',
      cutover_date: null,
      instruction: 'Master-list classification not recognised — flag to supervisor.',
      source_lfd: masterItem.lead_free_date,
      source_htc: masterItem.how_to_check,
      decision: 'pending',
      decision_at: null,
      observed_mfg_date: null,
      driver_note: null,
    }
  }

  return {
    van_code: item.item_code,
    matched_code: masterItem.item_code,
    match_rule: match.rule,
    description: item.description,
    gtin: item.gtin,
    qty: item.qty,
    bucket: decision.bucket,
    cutover_date: decision.cutover_date,
    instruction: decision.instruction,
    source_lfd: masterItem.lead_free_date,
    source_htc: masterItem.how_to_check,
    decision: 'pending',
    decision_at: null,
    observed_mfg_date: null,
    driver_note: null,
  }
}

/**
 * Triage all van stock items against the master list.
 */
export function triageAll(
  items: readonly ParsedLine[],
  lookup: MasterLookup,
): AuditItem[] {
  return items.map(item => triage(item, lookup))
}
