import { useMemo, useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuditStore } from '../stores/audit-store.ts'
import type { AuditItem } from '../types/index.ts'

/** Queue ordering: REMOVE_ALL first (fastest), then CHECK_DATE, then CHECK_LABEL */
const BUCKET_PRIORITY: Record<string, number> = {
  REMOVE_ALL: 0,
  CHECK_DATE: 1,
  CHECK_LABEL: 2,
}

export default function CheckQueueScreen() {
  const audit = useAuditStore((s) => s.currentAudit)
  const setDecision = useAuditStore((s) => s.setDecision)
  const setObservedDate = useAuditStore((s) => s.setObservedDate)
  const setDriverNote = useAuditStore((s) => s.setDriverNote)
  const navigate = useNavigate()
  const [currentIndex, setCurrentIndex] = useState(0)

  const queue = useMemo(() => {
    if (!audit) return []
    return audit.items
      .filter((i) => i.bucket === 'REMOVE_ALL' || i.bucket === 'CHECK_DATE' || i.bucket === 'CHECK_LABEL')
      .sort((a, b) => (BUCKET_PRIORITY[a.bucket] ?? 99) - (BUCKET_PRIORITY[b.bucket] ?? 99))
  }, [audit])

  // Get the live version of the current item from the store
  const currentItem = useMemo(() => {
    if (!audit || !queue[currentIndex]) return null
    const vanCode = queue[currentIndex]!.van_code
    return audit.items.find((i) => i.van_code === vanCode) ?? null
  }, [audit, queue, currentIndex])

  const handleKeep = useCallback(() => {
    if (!currentItem) return
    setDecision(currentItem.van_code, 'kept')
    if (currentIndex < queue.length - 1) {
      setCurrentIndex((i) => i + 1)
    }
  }, [currentItem, currentIndex, queue.length, setDecision])

  const handleRemove = useCallback(() => {
    if (!currentItem) return
    setDecision(currentItem.van_code, 'removed')
    if (currentIndex < queue.length - 1) {
      setCurrentIndex((i) => i + 1)
    }
  }, [currentItem, currentIndex, queue.length, setDecision])

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'k' || e.key === 'K') handleKeep()
      if (e.key === 'r' || e.key === 'R') handleRemove()
      if (e.key === 'ArrowLeft' && currentIndex > 0) setCurrentIndex((i) => i - 1)
      if (e.key === 'ArrowRight' && currentIndex < queue.length - 1) setCurrentIndex((i) => i + 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKeep, handleRemove, currentIndex, queue.length])

  if (!audit || queue.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No items to check.</p>
          <button onClick={() => navigate('/audit/summary')} className="py-3 px-6 rounded-lg bg-blue-600 text-white font-semibold">
            Back to Summary
          </button>
        </div>
      </div>
    )
  }

  if (!currentItem) return null

  const reviewed = queue.filter((i) => {
    const live = audit.items.find((a) => a.van_code === i.van_code)
    return live && live.decision !== 'pending'
  }).length
  const allDone = reviewed === queue.length

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Progress bar */}
      <div className="bg-white border-b border-gray-200 p-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Item {currentIndex + 1} of {queue.length}</span>
            <span>{reviewed} reviewed</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${(reviewed / queue.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Item detail */}
      <div className="flex-1 p-4">
        <div className="max-w-2xl mx-auto">
          {/* Item code + description */}
          <p className="font-mono text-3xl font-bold text-gray-900 mb-1">{currentItem.van_code}</p>
          <p className="text-lg text-gray-700 mb-1">{currentItem.description}</p>
          <p className="text-gray-500 mb-4">Qty on van: <strong className="text-gray-900 text-xl">{currentItem.qty}</strong></p>

          {/* Decision badge if already decided */}
          {currentItem.decision !== 'pending' && (
            <div className={`mb-4 inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              currentItem.decision === 'kept' ? 'bg-green-100 text-green-800' :
              currentItem.decision === 'removed' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {currentItem.decision === 'kept' ? 'KEEPING' : currentItem.decision === 'removed' ? 'REMOVING' : 'FLAGGED'}
            </div>
          )}

          {/* Action banner */}
          <ActionBanner item={currentItem} />

          {/* Optional fields for CHECK_DATE */}
          {currentItem.bucket === 'CHECK_DATE' && (
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Observed manufacture date</span>
                <input
                  type="date"
                  value={currentItem.observed_mfg_date ?? ''}
                  onChange={(e) => setObservedDate(currentItem.van_code, e.target.value || null)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 p-3 text-lg"
                />
              </label>
            </div>
          )}

          {/* Driver note */}
          <div className="mt-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Note (optional)</span>
              <input
                type="text"
                value={currentItem.driver_note ?? ''}
                onChange={(e) => setDriverNote(currentItem.van_code, e.target.value || null)}
                placeholder="Add a note..."
                className="mt-1 block w-full rounded-lg border border-gray-300 p-3"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Keep / Remove buttons */}
      <div className="p-4 bg-white border-t border-gray-200">
        <div className="max-w-2xl mx-auto">
          {allDone && (
            <button
              onClick={() => navigate('/audit/review')}
              className="w-full py-4 rounded-lg bg-blue-600 text-white text-lg font-bold mb-3 hover:bg-blue-700"
            >
              All Done — Review &amp; Finish
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleKeep}
              className="py-6 rounded-lg bg-green-500 text-white text-xl font-bold hover:bg-green-600 active:bg-green-700"
            >
              KEEP ON VAN
            </button>
            <button
              onClick={handleRemove}
              className="py-6 rounded-lg bg-red-500 text-white text-xl font-bold hover:bg-red-600 active:bg-red-700"
            >
              REMOVE
            </button>
          </div>
          <div className="flex justify-between mt-3">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30"
            >
              &larr; Previous
            </button>
            <button
              onClick={() => setCurrentIndex((i) => Math.min(queue.length - 1, i + 1))}
              disabled={currentIndex === queue.length - 1}
              className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30"
            >
              Skip &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ActionBanner({ item }: { item: AuditItem }) {
  if (item.bucket === 'REMOVE_ALL') {
    return (
      <div className="rounded-lg bg-red-100 border border-red-300 p-4">
        <p className="text-red-900 font-bold text-lg">
          🔴 This SKU is not yet lead-free. Remove all units from van.
        </p>
        <p className="text-red-700 text-sm mt-1">{item.instruction}</p>
      </div>
    )
  }

  if (item.bucket === 'CHECK_DATE') {
    return (
      <div className="rounded-lg bg-amber-100 border border-amber-300 p-4">
        <p className="text-amber-900 font-bold text-lg">
          ⚠️ Check the carton
        </p>
        <p className="text-amber-800 mt-1">{item.instruction}</p>
        {item.cutover_date && (
          <p className="mt-2 text-amber-900 font-mono text-2xl font-bold">
            Date: {formatDate(item.cutover_date)}
          </p>
        )}
      </div>
    )
  }

  if (item.bucket === 'CHECK_LABEL') {
    return (
      <div className="rounded-lg bg-amber-100 border border-amber-300 p-4">
        <p className="text-amber-900 font-bold text-lg">
          ⚠️ Check the carton
        </p>
        <p className="text-amber-800 mt-1">{item.instruction}</p>
        {item.cutover_date && (
          <p className="mt-2 text-amber-900 font-mono text-2xl font-bold">
            Lead-free from: {formatDate(item.cutover_date)}
          </p>
        )}
      </div>
    )
  }

  return null
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${parseInt(d!, 10)} ${months[parseInt(m!, 10)]} ${y}`
}
