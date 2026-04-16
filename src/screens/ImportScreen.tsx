import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { parseVanStockText } from '../engine/parse-van-stock.ts'
import { useAuditStore } from '../stores/audit-store.ts'
import type { ParsedStock } from '../types/index.ts'

export default function ImportScreen() {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState<ParsedStock | null>(null)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const startAudit = useAuditStore((s) => s.startAudit)

  function handleParse() {
    setError(null)
    const result = parseVanStockText(text)
    if (result.lines.length === 0) {
      setError(
        'No items found. Paste the full van stock report — it should contain lines like:\n' +
        '88995            Kit PCB - Classic Plus & Elite 88995                             2          2'
      )
      return
    }
    setParsed(result)
  }

  function handleConfirm() {
    if (!parsed) return
    startAudit(parsed)
    navigate('/audit/summary')
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = reader.result as string
      setText(content)
    }
    reader.readAsText(file)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Import Van Stock</h1>
        <p className="text-gray-500 mb-6">Paste or upload your van stock report to start the audit.</p>

        {/* File upload */}
        <label className="block mb-4">
          <span className="text-sm font-medium text-gray-700">Upload .txt file</span>
          <input
            type="file"
            accept=".txt,.csv"
            onChange={handleFileUpload}
            className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer"
          />
        </label>

        {/* Paste area */}
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); setParsed(null); setError(null) }}
          placeholder="Or paste the van stock text dump here..."
          rows={12}
          className="w-full rounded-lg border border-gray-300 p-3 font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm whitespace-pre-wrap">
            {error}
          </div>
        )}

        {!parsed && (
          <button
            onClick={handleParse}
            disabled={!text.trim()}
            className="mt-4 w-full py-4 rounded-lg bg-blue-600 text-white text-lg font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-700 active:bg-blue-800"
          >
            Parse Report
          </button>
        )}

        {parsed && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-900 font-semibold text-lg mb-2">Report parsed successfully</p>
            <div className="grid grid-cols-2 gap-2 text-sm text-green-800">
              <div>Items: <strong>{parsed.lines.length}</strong></div>
              <div>Units: <strong>{parsed.lines.reduce((s, l) => s + l.qty, 0)}</strong></div>
              <div>Van: <strong>{parsed.van_id}</strong></div>
              <div>Driver: <strong>{parsed.driver_name}</strong></div>
              <div className="col-span-2">Report date: <strong>{parsed.report_date}</strong></div>
            </div>
            {parsed.warnings.length > 0 && (
              <div className="mt-2 text-amber-700 text-sm">
                {parsed.warnings.map((w, i) => <p key={i}>{w}</p>)}
              </div>
            )}
            <button
              onClick={handleConfirm}
              className="mt-4 w-full py-4 rounded-lg bg-green-600 text-white text-lg font-semibold hover:bg-green-700 active:bg-green-800"
            >
              Start Audit
            </button>
          </div>
        )}

        <button
          onClick={() => navigate('/')}
          className="mt-4 w-full py-3 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
        >
          Back
        </button>
      </div>
    </div>
  )
}
