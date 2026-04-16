import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { Audit, AuditItem, ParsedStock, Decision } from '../types/index.ts'
import { triageAll } from '../engine/triage.ts'
import { MASTER_BY_CODE, MASTER_BY_GTIN } from '../data/master-list.generated.ts'
import type { MasterLookup } from '../types/index.ts'

const lookup: MasterLookup = {
  byCode: MASTER_BY_CODE,
  byGtin: MASTER_BY_GTIN,
}

interface AuditState {
  currentAudit: Audit | null
  startAudit: (parsed: ParsedStock) => void
  setDecision: (vanCode: string, decision: Decision) => void
  setObservedDate: (vanCode: string, date: string | null) => void
  setDriverNote: (vanCode: string, note: string | null) => void
  finaliseAudit: () => void
}

export const useAuditStore = create<AuditState>((set) => ({
  currentAudit: null,

  startAudit: (parsed: ParsedStock) => {
    const items: AuditItem[] = triageAll(parsed.lines, lookup)

    const audit: Audit = {
      id: uuidv4(),
      van_id: parsed.van_id ?? 'UNKNOWN',
      driver_name: parsed.driver_name ?? 'Unknown Driver',
      started_at: new Date().toISOString(),
      completed_at: null,
      source_report_date: parsed.report_date ?? new Date().toISOString().slice(0, 10),
      items,
      synced_at: null,
    }

    set({ currentAudit: audit })
  },

  setDecision: (vanCode: string, decision: Decision) => {
    set((state) => {
      if (!state.currentAudit) return state
      return {
        currentAudit: {
          ...state.currentAudit,
          items: state.currentAudit.items.map((item) =>
            item.van_code === vanCode
              ? { ...item, decision, decision_at: new Date().toISOString() }
              : item
          ),
        },
      }
    })
  },

  setObservedDate: (vanCode: string, date: string | null) => {
    set((state) => {
      if (!state.currentAudit) return state
      return {
        currentAudit: {
          ...state.currentAudit,
          items: state.currentAudit.items.map((item) =>
            item.van_code === vanCode ? { ...item, observed_mfg_date: date } : item
          ),
        },
      }
    })
  },

  setDriverNote: (vanCode: string, note: string | null) => {
    set((state) => {
      if (!state.currentAudit) return state
      return {
        currentAudit: {
          ...state.currentAudit,
          items: state.currentAudit.items.map((item) =>
            item.van_code === vanCode ? { ...item, driver_note: note } : item
          ),
        },
      }
    })
  },

  finaliseAudit: () => {
    set((state) => {
      if (!state.currentAudit) return state
      return {
        currentAudit: {
          ...state.currentAudit,
          completed_at: new Date().toISOString(),
        },
      }
    })
  },
}))
