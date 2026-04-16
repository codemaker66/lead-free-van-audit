/** Core domain types for the Lead-Free Van Audit app. */

export type Bucket =
  | 'KEEP'
  | 'KEEP_RELABEL'
  | 'CHECK_DATE'
  | 'CHECK_LABEL'
  | 'REMOVE_ALL'
  | 'UNKNOWN'

export type MatchRule =
  | 'EXACT_CODE'
  | 'EXACT_GTIN'
  | 'STRIP_Z_SUFFIX'
  | 'STRIP_AU_SUFFIX'
  | 'APPEND_RP'

export type Decision = 'pending' | 'kept' | 'removed' | 'flagged'

export interface MasterItem {
  item_code: string
  description: string
  gtin: string | null
  stk_group: string | null
  item_type: string | null
  lead_free_date: string
  how_to_check: string | null
}

export interface ParsedLine {
  item_code: string
  description: string
  gtin: string | null
  qty: number
  raw_line: string
}

export interface ParsedStock {
  van_id: string | null
  driver_name: string | null
  report_date: string | null
  lines: ParsedLine[]
  total_reported: number | null
  warnings: string[]
}

export interface TriageResult {
  bucket: Bucket
  cutover_date: string | null
  instruction: string
  source_lfd: string
  source_htc: string
}

export interface AuditItem {
  van_code: string
  matched_code: string | null
  match_rule: MatchRule | null
  description: string
  gtin: string | null
  qty: number
  bucket: Bucket
  cutover_date: string | null
  instruction: string
  source_lfd: string | null
  source_htc: string | null
  decision: Decision
  decision_at: string | null
  observed_mfg_date: string | null
  driver_note: string | null
}

export interface Audit {
  id: string
  van_id: string
  driver_name: string
  started_at: string
  completed_at: string | null
  source_report_date: string
  items: AuditItem[]
  synced_at: string | null
}

export interface MasterLookup {
  byCode: Readonly<Record<string, MasterItem>>
  byGtin: Readonly<Record<string, MasterItem>>
}
