/**
 * Van stock text-dump parser.
 * Parses the fixed-width ERP report format from Zip Heaters' stk/m42onhand program.
 */
import type { ParsedStock, ParsedLine } from '../types/index.ts'

const MONTH_MAP: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04',
  MAY: '05', JUN: '06', JUL: '07', AUG: '08',
  SEP: '09', OCT: '10', NOV: '11', DEC: '12',
}

/** Lines matching any of these patterns are noise/headers and should be skipped. */
const SKIP_PATTERNS: RegExp[] = [
  /^\s*$/,
  /Zip Heaters/i,
  /Warehouse On Hand/i,
  /\bPage\b/i,
  /REPORT TOTAL/i,
  /^Item Code/i,
  /Van Stock/i,
  /^-+$/,
  /^=+$/,
  /^~+$/,
  /^\s*[-=~]+\s*$/,
  /^Options selected/i,
  /^Files Extracted/i,
  /^\s*User\s/i,
  /^\s*Program\s/i,
  /^\s*Elapsed\s/i,
  /^\s*Print\b/i,
  /^\s*Don't Print/i,
  /^\s*Include\b/i,
  /^\s*Item\b/i,
  /^\s*Warehouse\b/i,
  /^\s*Full\b/i,
]

/** Regex for extracting the report date (e.g. 16-APR-2026). */
const DATE_RE = /\b(\d{2})-([A-Z]{3})-(\d{4})\b/

/** Regex for extracting van ID and driver name. */
const VAN_RE = /^(\d+[A-Z]?)\s+(.+?)\s+Van Stock\s*$/i

/**
 * Column positions from the fixed-width ERP output.
 * Determined from the header line:
 *   "Item Code        Description                          GTIN                      303I     TOTAL"
 *    ^0               ^17                                  ^54                       ^80      ^89
 */
const COL_ITEM_CODE = 0
const COL_DESCRIPTION = 17
const COL_GTIN = 48

/** Fallback regex for data rows (handles varying column widths). */
const DATA_ROW_RE = /^(\S+)\s+(.+?)\s+(\S+)\s+(\d+)\s+(\d+)\s*$/

/** Regex for the REPORT TOTAL line to extract the reported total. */
const TOTAL_RE = /REPORT TOTAL\s+(\d+)\s+(\d+)/

function shouldSkip(line: string): boolean {
  return SKIP_PATTERNS.some(p => p.test(line))
}

/**
 * Parse a data row using fixed-width column positions.
 * Falls back to regex if the line is shorter than expected columns.
 */
function parseDataRow(line: string): Omit<ParsedLine, 'raw_line'> | null {
  // Must start with a non-whitespace character (item code)
  if (!line.length || /^\s/.test(line)) return null

  // Try fixed-width parsing if line is long enough
  if (line.length >= COL_GTIN + 5) {
    const itemCode = line.substring(COL_ITEM_CODE, COL_DESCRIPTION).trim()
    const description = line.substring(COL_DESCRIPTION, COL_GTIN).trim()
    const remainder = line.substring(COL_GTIN).trim()

    if (itemCode && description) {
      // remainder should be: GTIN <spaces> van_qty <spaces> total_qty
      const qtyMatch = remainder.match(/^(\S+)\s+(\d+)\s+(\d+)\s*$/)
      if (qtyMatch) {
        const rawGtin = qtyMatch[1]!
        const vanQty = parseInt(qtyMatch[2]!, 10)
        const gtin = rawGtin === itemCode ? null : rawGtin
        return { item_code: itemCode, description, gtin, qty: vanQty }
      }
    }
  }

  // Fallback: regex-based parsing
  const dataMatch = DATA_ROW_RE.exec(line)
  if (dataMatch) {
    const itemCode = dataMatch[1]!
    const description = dataMatch[2]!.trim()
    const rawGtin = dataMatch[3]!
    const vanQty = parseInt(dataMatch[4]!, 10)
    const gtin = rawGtin === itemCode ? null : rawGtin
    return { item_code: itemCode, description, gtin, qty: vanQty }
  }

  return null
}

export function parseVanStockText(raw: string): ParsedStock {
  const allLines = raw.split(/\r?\n/)

  let van_id: string | null = null
  let driver_name: string | null = null
  let report_date: string | null = null
  let total_reported: number | null = null
  const lines: ParsedLine[] = []
  const warnings: string[] = []

  for (const line of allLines) {
    // Extract report date
    if (report_date === null) {
      const dateMatch = DATE_RE.exec(line)
      if (dateMatch) {
        const day = dateMatch[1]!
        const monthAbbr = dateMatch[2]!
        const year = dateMatch[3]!
        const month = MONTH_MAP[monthAbbr]
        if (month) {
          report_date = `${year}-${month}-${day}`
        }
      }
    }

    // Extract van ID and driver name
    if (van_id === null) {
      const vanMatch = VAN_RE.exec(line.trim())
      if (vanMatch) {
        van_id = vanMatch[1]!
        driver_name = vanMatch[2]!.trim()
        continue
      }
    }

    // Extract report total
    const totalMatch = TOTAL_RE.exec(line)
    if (totalMatch) {
      total_reported = parseInt(totalMatch[1]!, 10)
      continue
    }

    // Skip noise lines
    if (shouldSkip(line)) {
      continue
    }

    // Try to parse as data row using fixed-width column positions first
    const parsed = parseDataRow(line)
    if (parsed) {
      lines.push({ ...parsed, raw_line: line })
    } else {
      // Line wasn't skipped and didn't parse — check if it looks like data
      const hasDigits = /\d{3,}/.test(line)
      const hasSpaces = /\s{2,}/.test(line)
      if (hasDigits && hasSpaces && line.trim().length > 10) {
        warnings.push(`Ambiguous line skipped: ${line.trim()}`)
      }
    }
  }

  // Validate total
  const computedTotal = lines.reduce((sum, l) => sum + l.qty, 0)
  if (total_reported !== null && computedTotal !== total_reported) {
    warnings.push(
      `Quantity mismatch: parsed ${computedTotal} units across ${lines.length} lines, but REPORT TOTAL says ${total_reported}`
    )
  }

  return {
    van_id,
    driver_name,
    report_date,
    lines,
    total_reported,
    warnings,
  }
}
