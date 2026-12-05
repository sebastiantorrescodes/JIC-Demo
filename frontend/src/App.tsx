import { Route, Routes } from 'react-router'
import Dashboard from './dashboard/Dashboard.tsx'
import Application from './gov/Application.tsx'
import Confirmation from './gov/Confirmation.tsx'
import ProgramSelect from './gov/ProgramSelect.tsx'
import Landing from './routes/Landing.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/gov" element={<ProgramSelect />} />
      <Route path="/gov/apply/:program" element={<Application />} />
      <Route path="/gov/confirmation/:appId" element={<Confirmation />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  )
}
