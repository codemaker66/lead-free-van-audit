import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuditStore } from '../stores/audit-store.ts'
import type { Bucket } from '../types/index.ts'

interface BucketConfig {
  bucket: Bucket
  label: string
  bg: string
  border: string
  text: string
  icon: string
}

const BUCKET_ORDER: BucketConfig[] = [
  { bucket: 'REMOVE_ALL', label: 'Remove All', bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-800', icon: '🔴' },
  { bucket: 'CHECK_DATE', label: 'Check Date', bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800', icon: '🟡' },
  { bucket: 'CHECK_LABEL', label: 'Check Label', bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800', icon: '🟡' },
  { bucket: 'KEEP_RELABEL', label: 'Keep (re-label)', bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-800', icon: '🟢' },
  { bucket: 'KEEP', label: 'Keep (no action)', bg: 'bg-gray-50', border: 'border-gray-300', text: 'text-gray-600', icon: '⚪' },
  { bucket: 'UNKNOWN', label: 'Unknown', bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-800', icon: '❓' },
]

export default function SummaryScreen() {
  const audit = useAuditStore((s) => s.currentAudit)
  const navigate = useNavigate()

  const bucketCounts = useMemo(() => {
    if (!audit) return new Map<Bucket, { items: number; units: number }>()
    const counts = new Map<Bucket, { items: number; units: number }>()
    for (const item of audit.items) {
      const existing = counts.get(item.bucket) ?? { items: 0, units: 0 }
      existing.items++
      existing.units += item.qty
      counts.set(item.bucket, existing)
    }
    return counts
  }, [audit])

  const reviewed = audit?.items.filter((i) => i.decision !== 'pending').length ?? 0
  const total = audit?.items.length ?? 0

  // Items that need action (driver must work through these)
  const actionItems = useMemo(() => {
    if (!audit) return []
    return audit.items.filter(
      (i) => i.bucket === 'REMOVE_ALL' || i.bucket === 'CHECK_DATE' || i.bucket === 'CHECK_LABEL'
    )
  }, [audit])

  if (!audit) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No audit in progress.</p>
          <button onClick={() => navigate('/')} className="py-3 px-6 rounded-lg bg-blue-600 text-white font-semibold">
            Go Home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Audit Summary</h1>
          <p className="text-gray-500">
            Van <strong>{audit.van_id}</strong> &mdash; {audit.driver_name} &mdash; {audit.source_report_date}
          </p>
        </div>

        {/* Progress */}
        <div className="mb-6 bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>{reviewed} of {total} items reviewed</span>
            <span>{total > 0 ? Math.round((reviewed / total) * 100) : 0}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all"
              style={{ width: `${total > 0 ? (reviewed / total) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Bucket cards */}
        <div className="space-y-3 mb-6">
          {BUCKET_ORDER.map((cfg) => {
            const counts = bucketCounts.get(cfg.bucket)
            if (!counts) return null
            return (
              <div key={cfg.bucket} className={`rounded-lg border ${cfg.border} ${cfg.bg} p-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{cfg.icon}</span>
                    <div>
                      <p className={`font-semibold ${cfg.text}`}>{cfg.label}</p>
                      <p className="text-sm text-gray-600">{counts.items} item{counts.items !== 1 ? 's' : ''} &middot; {counts.units} unit{counts.units !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Action button */}
        {actionItems.length > 0 && (
          <button
            onClick={() => navigate('/audit/check')}
            className="w-full py-4 rounded-lg bg-amber-500 text-white text-lg font-bold hover:bg-amber-600 active:bg-amber-700 mb-3"
          >
            Work Through {actionItems.length} Items to Check
          </button>
        )}

        <button
          onClick={() => navigate('/audit/review')}
          className="w-full py-4 rounded-lg bg-blue-600 text-white text-lg font-semibold hover:bg-blue-700 active:bg-blue-800 mb-3"
        >
          Review All Items
        </button>

        <button
          onClick={() => navigate('/')}
          className="w-full py-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
        >
          Back to Home
        </button>
      </div>
    </div>
  )
}
