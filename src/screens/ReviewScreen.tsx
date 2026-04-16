import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuditStore } from '../stores/audit-store.ts'
import type { AuditItem, Decision } from '../types/index.ts'

type Filter = 'all' | 'removed' | 'kept' | 'flagged' | 'pending'

const BUCKET_COLORS: Record<string, string> = {
  REMOVE_ALL: 'bg-red-100 text-red-800',
  CHECK_DATE: 'bg-amber-100 text-amber-800',
  CHECK_LABEL: 'bg-amber-100 text-amber-800',
  KEEP_RELABEL: 'bg-green-100 text-green-800',
  KEEP: 'bg-gray-100 text-gray-600',
  UNKNOWN: 'bg-purple-100 text-purple-800',
}

const DECISION_COLORS: Record<Decision, string> = {
  pending: 'bg-gray-100 text-gray-600',
  kept: 'bg-green-100 text-green-800',
  removed: 'bg-red-100 text-red-800',
  flagged: 'bg-yellow-100 text-yellow-800',
}

export default function ReviewScreen() {
  const audit = useAuditStore((s) => s.currentAudit)
  const setDecision = useAuditStore((s) => s.setDecision)
  const finaliseAudit = useAuditStore((s) => s.finaliseAudit)
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')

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

  const filtered = audit.items.filter((i) => {
    if (filter === 'all') return true
    return i.decision === filter
  })

  const pendingCount = audit.items.filter((i) => i.decision === 'pending').length
  const allDecided = pendingCount === 0

  function handleFinalise() {
    finaliseAudit()
    navigate('/audit/report')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Review</h1>
        <p className="text-gray-500 mb-4">
          Van {audit.van_id} &mdash; {audit.driver_name} &mdash; {audit.items.length} items
        </p>

        {/* Filters */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {(['all', 'pending', 'kept', 'removed', 'flagged'] as Filter[]).map((f) => {
            const count = f === 'all' ? audit.items.length : audit.items.filter((i) => i.decision === f).length
            if (f !== 'all' && count === 0) return null
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-sm font-medium ${
                  filter === f ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)} ({count})
              </button>
            )
          })}
        </div>

        {/* Items table */}
        <div className="space-y-2 mb-6">
          {filtered.map((item) => (
            <ReviewRow key={item.van_code} item={item} onDecision={(d) => setDecision(item.van_code, d)} />
          ))}
        </div>

        {/* Finalise */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Sign Off</h2>
          <p className="text-gray-600 mb-1">Driver: <strong>{audit.driver_name}</strong></p>
          <p className="text-gray-600 mb-4">Date: <strong>{new Date().toLocaleDateString()}</strong></p>
          {!allDecided && (
            <p className="text-amber-600 text-sm mb-3">
              {pendingCount} item{pendingCount !== 1 ? 's' : ''} still pending — decide on all items to finalise.
            </p>
          )}
          <button
            onClick={handleFinalise}
            disabled={!allDecided}
            className="w-full py-4 rounded-lg bg-blue-600 text-white text-lg font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-700"
          >
            Confirm &amp; Finalise Audit
          </button>
        </div>

        <button
          onClick={() => navigate('/audit/summary')}
          className="mt-4 w-full py-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
        >
          Back to Summary
        </button>
      </div>
    </div>
  )
}

function ReviewRow({ item, onDecision }: { item: AuditItem; onDecision: (d: Decision) => void }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono font-bold text-gray-900">{item.van_code}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${BUCKET_COLORS[item.bucket] ?? 'bg-gray-100'}`}>
              {item.bucket.replace('_', ' ')}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${DECISION_COLORS[item.decision]}`}>
              {item.decision}
            </span>
          </div>
          <p className="text-sm text-gray-600 truncate">{item.description}</p>
          <p className="text-xs text-gray-400">Qty: {item.qty}{item.cutover_date ? ` · Cutover: ${item.cutover_date}` : ''}{item.driver_note ? ` · Note: ${item.driver_note}` : ''}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          <button
            onClick={() => onDecision('kept')}
            className={`px-3 py-2 rounded text-sm font-medium ${
              item.decision === 'kept' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-green-50'
            }`}
          >
            Keep
          </button>
          <button
            onClick={() => onDecision('removed')}
            className={`px-3 py-2 rounded text-sm font-medium ${
              item.decision === 'removed' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-red-50'
            }`}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}
