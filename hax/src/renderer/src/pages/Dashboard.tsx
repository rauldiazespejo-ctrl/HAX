import { useEffect, useMemo, useState } from 'react'
import { metaApi, toolsApi } from '../shared/api'
import type { AuditSummary, IntegrationCapability, ToolStatus } from '../shared/api/types'
import { type Page } from '../features/navigation/config'

interface DashboardProps {
  onNavigate: (page: Page) => void
}

const MODULES = [
  {
    id: 'recon' as Page,
    icon: '◎',
    name: 'Recon & OSINT',
    desc: 'Port scanning, DNS enumeration, whois, subdomain discovery, service detection',
    color: 'var(--accent)',
    tools: ['nmap', 'dig', 'whois']
  },
  {
    id: 'web' as Page,
    icon: '◈',
    name: 'Web Pentest',
    desc: 'HTTP analysis, SQLi/XSS probing, dir brute force, SSL/TLS checks, crawler',
    color: 'var(--blue)',
    tools: ['axios', 'nikto']
  },
  {
    id: 'network' as Page,
    icon: '◬',
    name: 'Network Analysis',
    desc: 'Host discovery, ARP scan, WiFi scanning, packet capture, network mapping',
    color: 'var(--purple)',
    tools: ['nmap', 'airport', 'tcpdump']
  },
  {
    id: 'reports' as Page,
    icon: '◧',
    name: 'Reports',
    desc: 'Professional pentest reports, export PDF/HTML, severity classification',
    color: 'var(--orange)',
    tools: ['built-in']
  }
]

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [tools, setTools] = useState<ToolStatus[]>([])
  const [capabilities, setCapabilities] = useState<IntegrationCapability[]>([])
  const [auditSummary, setAuditSummary] = useState<AuditSummary>({
    totalEvents: 0,
    byEvent: {},
    recent: []
  })
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        setError('')
        const [toolData, capData, auditData] = await Promise.all([
          toolsApi.checkAll(),
          metaApi.capabilities(),
          metaApi.auditSummary(50)
        ])
        setTools(toolData.tools || [])
        setCapabilities(capData.capabilities || [])
        setAuditSummary(auditData)
      } catch (err) {
        setError((err as Error).message)
      }
    }

    void loadData()
    const timer = window.setInterval(() => void loadData(), 5000)
    return () => window.clearInterval(timer)
  }, [])

  const installedTools = useMemo(() => tools.filter((tool) => tool.installed).length, [tools])
  const blockedCount = auditSummary.byEvent['rate-limit-block'] || 0
  const apiRequestCount = auditSummary.byEvent['api-request'] || 0
  const capabilityActions = useMemo(
    () => capabilities.reduce((acc, item) => acc + item.actions.length, 0),
    [capabilities]
  )

  const statItems = [
    { label: 'Installed Tools', value: String(installedTools), color: 'var(--accent)' },
    { label: 'API Requests', value: String(apiRequestCount), color: 'var(--blue)' },
    { label: 'Rate-Limit Blocks', value: String(blockedCount), color: blockedCount > 0 ? 'var(--red)' : 'var(--text-muted)' },
    { label: 'Capabilities', value: String(capabilityActions), color: 'var(--orange)' }
  ]

  return (
    <div style={{ padding: '28px 32px', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{
          fontSize: 11,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.2em',
          marginBottom: 8
        }}>
          &gt; HAX ETHICAL HACKING SUITE — LOCAL INSTANCE
        </div>
        <h1 style={{
          fontSize: 28,
          fontWeight: 800,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em'
        }}>
          Command <span style={{ color: 'var(--accent)' }}>Center</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: 14 }}>
          All-in-one ethical hacking suite running locally on your MacBook.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        {statItems.map((stat) => (
          <div key={stat.label} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '16px 20px'
          }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: stat.color, fontFamily: 'var(--font-mono)' }}>
              {stat.value}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {error && (
        <div style={{ marginBottom: 16, color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          observability-error: {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '16px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 10 }}>INTEGRATION CAPABILITIES</div>
          {capabilities.map((capability) => (
            <div key={capability.id} style={{ marginBottom: 10 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)' }}>
                {capability.id} <span style={{ color: 'var(--text-muted)' }}>({capability.platform})</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {capability.actions.map((action) => (
                  <span
                    key={`${capability.id}-${action}`}
                    style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {action}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '16px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 10 }}>AUDIT EVENTS (RECENT)</div>
          <div style={{ maxHeight: 170, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {auditSummary.recent.slice(-12).reverse().map((entry, index) => (
              <div
                key={`audit-${index}`}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  background: 'var(--bg-primary)',
                  padding: '8px 10px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11
                }}
              >
                {String(entry.event || 'unknown-event')} · {String(entry.path || 'n/a')}
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 13, color: 'var(--text-muted)', letterSpacing: '0.15em', marginBottom: 16 }}>
        MODULES
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
        {MODULES.map((mod) => (
          <button
            key={mod.id}
            onClick={() => onNavigate(mod.id)}
            style={{
              background: 'var(--bg-card)',
              border: `1px solid var(--border)`,
              borderRadius: 10,
              padding: '20px 24px',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.2s',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement
              el.style.borderColor = mod.color
              el.style.background = 'var(--bg-hover)'
              el.style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement
              el.style.borderColor = 'var(--border)'
              el.style.background = 'var(--bg-card)'
              el.style.transform = 'translateY(0)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ fontSize: 22, color: mod.color }}>{mod.icon}</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{mod.name}</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{mod.desc}</p>
            <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
              {mod.tools.map((t) => (
                <span key={t} style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)'
                }}>{t}</span>
              ))}
            </div>
          </button>
        ))}
      </div>

      <div style={{
        marginTop: 32,
        padding: '16px 20px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        fontFamily: 'var(--font-mono)',
        fontSize: 12,
        color: 'var(--text-muted)',
        lineHeight: 1.8
      }}>
        <div style={{ color: 'var(--accent)', marginBottom: 4 }}>$ hax --status</div>
        <div>Backend API: <span style={{ color: 'var(--accent)' }}>● RUNNING</span> (127.0.0.1:3001)</div>
        <div>Platform: <span style={{ color: 'var(--text-primary)' }}>macOS (darwin)</span></div>
        <div>Mode: <span style={{ color: 'var(--yellow)' }}>LOCAL ONLY</span> — tokenized API + audit logging enabled</div>
      </div>
    </div>
  )
}
