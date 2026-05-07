import { useEffect, useMemo, useState } from 'react'
import { metaApi } from '../shared/api'
import type { AuditSummary } from '../shared/api/types'
import ModuleHeader from '../shared/ui/ModuleHeader'

type SeverityFilter = 'all' | 'high' | 'medium' | 'low' | 'info'

export default function OperationsPage() {
  const [auditSummary, setAuditSummary] = useState<AuditSummary>({
    totalEvents: 0,
    byEvent: {},
    recent: []
  })
  const [eventFilter, setEventFilter] = useState('all')
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all')
  const [error, setError] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const [verifyStatus, setVerifyStatus] = useState('')
  const [lastExport, setLastExport] = useState<{ ndjson: string; sha256: string; hmacSha256?: string } | null>(null)

  const loadSummary = async () => {
    try {
      setError('')
      const data = await metaApi.auditSummary(300)
      setAuditSummary(data)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    void loadSummary()
    const timer = window.setInterval(() => void loadSummary(), 5000)
    return () => window.clearInterval(timer)
  }, [])

  const eventOptions = useMemo(() => Object.keys(auditSummary.byEvent), [auditSummary.byEvent])

  const filteredRecent = useMemo(() => {
    return auditSummary.recent.filter((entry) => {
      const eventMatch = eventFilter === 'all' ? true : String(entry.event) === eventFilter
      const severityMatch = severityFilter === 'all' ? true : String(entry.severity) === severityFilter
      return eventMatch && severityMatch
    })
  }, [auditSummary.recent, eventFilter, severityFilter])

  const exportEvidence = async () => {
    try {
      setExportStatus('exporting...')
      const params = new URLSearchParams({ limit: '2000' })
      if (eventFilter !== 'all') params.set('event', eventFilter)
      if (severityFilter !== 'all') params.set('severity', severityFilter)

      const response = await fetch(`http://127.0.0.1:3001/api/meta/audit-export?${params.toString()}`)
      if (!response.ok) {
        throw new Error(`Export failed (${response.status})`)
      }

      const content = await response.text()
      const hash = response.headers.get('x-hax-evidence-sha256') || 'unknown'
      const hmac = response.headers.get('x-hax-evidence-hmac-sha256') || 'missing'
      const blob = new Blob([content], { type: 'application/x-ndjson' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `hax-evidence-${Date.now()}.jsonl`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)

      setExportStatus(`exported · sha256 ${hash} · hmac ${hmac}`)
      setLastExport({ ndjson: content, sha256: hash, hmacSha256: hmac !== 'missing' ? hmac : undefined })
      window.setTimeout(() => setExportStatus(''), 6000)
    } catch (err) {
      setExportStatus(`error: ${(err as Error).message}`)
    }
  }

  const verifyLastExport = async () => {
    if (!lastExport) {
      setVerifyStatus('error: no exported evidence in this session')
      return
    }

    try {
      setVerifyStatus('verifying...')
      const result = await metaApi.auditVerify(lastExport)
      setVerifyStatus(result.valid ? 'verification: valid' : 'verification: invalid')
    } catch (err) {
      setVerifyStatus(`error: ${(err as Error).message}`)
    }
  }

  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', height: '100%' }}>
      <ModuleHeader moduleTag="> MODULE — OPERATIONS & SOC" title="Operations" accent="var(--red)" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Total Events</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{auditSummary.totalEvents}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Rate Limit Blocks</div>
          <div style={{ color: 'var(--red)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{auditSummary.byEvent['rate-limit-block'] || 0}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>Integration Actions</div>
          <div style={{ color: 'var(--yellow)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{auditSummary.byEvent['integration-action'] || 0}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center' }}>
        <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} style={{ padding: '8px 10px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 6 }}>
          <option value="all">All events</option>
          {eventOptions.map((eventName) => (
            <option key={eventName} value={eventName}>{eventName}</option>
          ))}
        </select>

        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value as SeverityFilter)} style={{ padding: '8px 10px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 6 }}>
          <option value="all">All severities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Info</option>
        </select>

        <button className="btn-primary" onClick={() => void exportEvidence()} style={{ background: 'var(--orange)' }}>
          Export Evidence (.jsonl)
        </button>
        <button className="btn-primary" onClick={() => void verifyLastExport()} style={{ background: 'var(--blue)' }}>
          Verify Last Export
        </button>
      </div>

      {exportStatus && <div style={{ marginBottom: 10, color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{exportStatus}</div>}
      {verifyStatus && <div style={{ marginBottom: 10, color: 'var(--cyan)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{verifyStatus}</div>}
      {error && <div style={{ marginBottom: 10, color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{error}</div>}

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 10 }}>
          FILTERED AUDIT EVENTS ({filteredRecent.length})
        </div>
        <div style={{ maxHeight: 420, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filteredRecent.slice().reverse().map((entry, idx) => (
            <div
              key={`entry-${idx}`}
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '8px 10px',
                fontFamily: 'var(--font-mono)',
                fontSize: 11
              }}
            >
              {String(entry.ts || 'n/a')} · {String(entry.severity || 'info')} · {String(entry.event || 'unknown')} · {String(entry.path || 'n/a')}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
