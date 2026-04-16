import { useNavigate } from 'react-router-dom'
import { useAuditStore } from '../stores/audit-store.ts'

export default function ReportScreen() {
  const audit = useAuditStore((s) => s.currentAudit)
  const navigate = useNavigate()

  if (!audit) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No audit available.</p>
          <button onClick={() => navigate('/')} className="py-3 px-6 rounded-lg bg-blue-600 text-white font-semibold">
            Go Home
          </button>
        </div>
      </div>
    )
  }

  const removed = audit.items.filter((i) => i.decision === 'removed')
  const kept = audit.items.filter((i) => i.decision === 'kept')
  const flagged = audit.items.filter((i) => i.decision === 'flagged')
  const relabel = audit.items.filter((i) => i.bucket === 'KEEP_RELABEL')

  function downloadCSV() {
    const header = 'Item Code,Description,Qty,Bucket,Decision,Cutover Date,Observed Mfg Date,Note\n'
    const rows = audit!.items.map((i) =>
      [i.van_code, `"${i.description}"`, i.qty, i.bucket, i.decision, i.cutover_date ?? '', i.observed_mfg_date ?? '', `"${i.driver_note ?? ''}"`].join(',')
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `van-audit-${audit!.van_id}-${audit!.source_report_date}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Audit Report</h1>
        <p className="text-gray-500 mb-6">
          Van {audit.van_id} &mdash; {audit.driver_name} &mdash; Completed {audit.completed_at ? new Date(audit.completed_at).toLocaleString() : 'N/A'}
        </p>

        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatCard label="Total Items" value={audit.items.length} />
          <StatCard label="Removed" value={removed.length} color="text-red-600" />
          <StatCard label="Kept" value={kept.length} color="text-green-600" />
          <StatCard label="Flagged" value={flagged.length} color="text-amber-600" />
        </div>

        {/* Removed items */}
        {removed.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold text-red-800 mb-2">Items Removed ({removed.length})</h2>
            <ItemTable items={removed} />
          </div>
        )}

        {/* Flagged/unknown */}
        {flagged.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold text-amber-800 mb-2">Items Flagged ({flagged.length})</h2>
            <ItemTable items={flagged} />
          </div>
        )}

        {/* Re-label */}
        {relabel.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold text-green-800 mb-2">Items Needing Re-label ({relabel.length})</h2>
            <ItemTable items={relabel} />
          </div>
        )}

        {/* Signature block */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <p className="text-gray-600">Signed off by: <strong>{audit.driver_name}</strong></p>
          <p className="text-gray-600">Date: <strong>{audit.completed_at ? new Date(audit.completed_at).toLocaleDateString() : ''}</strong></p>
        </div>

        {/* Export buttons */}
        <button
          onClick={downloadCSV}
          className="w-full py-4 rounded-lg bg-blue-600 text-white text-lg font-semibold hover:bg-blue-700 mb-3"
        >
          Download CSV Report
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

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
      <p className={`text-3xl font-bold ${color ?? 'text-gray-900'}`}>{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  )
}

function ItemTable({ items }: { items: import('../types/index.ts').AuditItem[] }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="text-left p-3 font-medium text-gray-700">Code</th>
            <th className="text-left p-3 font-medium text-gray-700">Description</th>
            <th className="text-right p-3 font-medium text-gray-700">Qty</th>
            <th className="text-left p-3 font-medium text-gray-700">Reason</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.van_code} className="border-b border-gray-100">
              <td className="p-3 font-mono">{item.van_code}</td>
              <td className="p-3 text-gray-600">{item.description}</td>
              <td className="p-3 text-right">{item.qty}</td>
              <td className="p-3 text-gray-500 text-xs">{item.instruction}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
