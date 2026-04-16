/**
 * CLI smoke test: reads Jack_stock.txt, runs triage, prints JSON audit to stdout.
 * Run: npx tsx scripts/smoke-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseVanStockText } from '../src/engine/parse-van-stock.ts'
import { triageAll } from '../src/engine/triage.ts'
import { MASTER_BY_CODE, MASTER_BY_GTIN } from '../src/data/master-list.generated.ts'
import type { MasterLookup, Bucket } from '../src/types/index.ts'

const FIXTURE_PATH = resolve(import.meta.dirname, '..', 'data', 'fixtures', 'Jack stock.txt')

const raw = readFileSync(FIXTURE_PATH, 'utf-8')
const parsed = parseVanStockText(raw)

console.log('=== Van Stock Parse Result ===')
console.log(`Van ID:       ${parsed.van_id}`)
console.log(`Driver:       ${parsed.driver_name}`)
console.log(`Report Date:  ${parsed.report_date}`)
console.log(`Lines Parsed: ${parsed.lines.length}`)
console.log(`Total Qty:    ${parsed.lines.reduce((s, l) => s + l.qty, 0)}`)
console.log(`Report Total: ${parsed.total_reported}`)
if (parsed.warnings.length > 0) {
  console.log(`Warnings:     ${parsed.warnings.join('; ')}`)
}
console.log()

const lookup: MasterLookup = {
  byCode: MASTER_BY_CODE,
  byGtin: MASTER_BY_GTIN,
}

const triaged = triageAll(parsed.lines, lookup)

// Bucket summary
const bucketCounts: Record<Bucket, { items: number; units: number }> = {
  REMOVE_ALL: { items: 0, units: 0 },
  CHECK_DATE: { items: 0, units: 0 },
  CHECK_LABEL: { items: 0, units: 0 },
  KEEP_RELABEL: { items: 0, units: 0 },
  KEEP: { items: 0, units: 0 },
  UNKNOWN: { items: 0, units: 0 },
}

for (const item of triaged) {
  bucketCounts[item.bucket].items++
  bucketCounts[item.bucket].units += item.qty
}

console.log('=== Triage Summary ===')
for (const [bucket, counts] of Object.entries(bucketCounts)) {
  if (counts.items > 0) {
    console.log(`  ${bucket.padEnd(14)} ${String(counts.items).padStart(3)} items  ${String(counts.units).padStart(4)} units`)
  }
}
console.log()

// Match rule breakdown
const ruleCounts: Record<string, number> = {}
for (const item of triaged) {
  const rule = item.match_rule ?? 'NO_MATCH'
  ruleCounts[rule] = (ruleCounts[rule] ?? 0) + 1
}
console.log('=== Match Rules ===')
for (const [rule, count] of Object.entries(ruleCounts)) {
  console.log(`  ${rule.padEnd(18)} ${count}`)
}
console.log()

// Print unknowns
const unknowns = triaged.filter(i => i.bucket === 'UNKNOWN')
if (unknowns.length > 0) {
  console.log('=== Unknown Items ===')
  for (const u of unknowns) {
    console.log(`  ${u.van_code}: ${u.description} (qty ${u.qty}) — ${u.instruction}`)
  }
  console.log()
}

// Full JSON audit output
const audit = {
  id: 'smoke-test',
  van_id: parsed.van_id,
  driver_name: parsed.driver_name,
  started_at: new Date().toISOString(),
  completed_at: null,
  source_report_date: parsed.report_date,
  items: triaged,
  synced_at: null,
}

console.log('=== Full Audit JSON ===')
console.log(JSON.stringify(audit, null, 2))
