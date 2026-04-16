import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomeScreen from './screens/HomeScreen.tsx'
import ImportScreen from './screens/ImportScreen.tsx'
import SummaryScreen from './screens/SummaryScreen.tsx'
import CheckQueueScreen from './screens/CheckQueueScreen.tsx'
import ReviewScreen from './screens/ReviewScreen.tsx'
import ReportScreen from './screens/ReportScreen.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/import" element={<ImportScreen />} />
        <Route path="/audit/summary" element={<SummaryScreen />} />
        <Route path="/audit/check" element={<CheckQueueScreen />} />
        <Route path="/audit/review" element={<ReviewScreen />} />
        <Route path="/audit/report" element={<ReportScreen />} />
      </Routes>
    </BrowserRouter>
  )
}
