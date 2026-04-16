import { useNavigate } from 'react-router-dom'
import { useAuditStore } from '../stores/audit-store.ts'

export default function HomeScreen() {
  const audit = useAuditStore((s) => s.currentAudit)
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Lead-Free Van Audit</h1>
        {audit ? (
          <p className="text-gray-500 mb-8">
            {audit.driver_name} &mdash; Van {audit.van_id}
          </p>
        ) : (
          <p className="text-gray-500 mb-8">Zip Water lead-free transition stock check</p>
        )}

        <button
          onClick={() => navigate('/import')}
          className="w-full py-5 rounded-xl bg-blue-600 text-white text-xl font-bold hover:bg-blue-700 active:bg-blue-800 mb-4 shadow-lg"
        >
          Start New Audit
        </button>

        {audit && (
          <button
            onClick={() => navigate('/audit/summary')}
            className="w-full py-4 rounded-xl bg-white border-2 border-blue-600 text-blue-600 text-lg font-semibold hover:bg-blue-50 mb-4"
          >
            Continue Current Audit
          </button>
        )}
      </div>
    </div>
  )
}
