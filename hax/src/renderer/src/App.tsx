import { useState } from 'react'
import Sidebar from './components/ui/Sidebar'
import TitleBar from './components/ui/TitleBar'
import Dashboard from './pages/Dashboard'
import ReconPage from './pages/ReconPage'
import WebPentestPage from './pages/WebPentestPage'
import NetworkPage from './pages/NetworkPage'
import ReportsPage from './pages/ReportsPage'
import ToolsCheckPage from './pages/ToolsCheckPage'
import OperationsPage from './pages/OperationsPage'
import type { Page } from './features/navigation/config'

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentPage} />
      case 'recon': return <ReconPage />
      case 'web': return <WebPentestPage />
      case 'network': return <NetworkPage />
      case 'reports': return <ReportsPage />
      case 'tools': return <ToolsCheckPage />
      case 'operations': return <OperationsPage />
      default: return <Dashboard onNavigate={setCurrentPage} />
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-primary)' }}>
      <TitleBar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {renderPage()}
        </main>
      </div>
    </div>
  )
}
