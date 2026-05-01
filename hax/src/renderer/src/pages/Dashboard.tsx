import { type Page } from '../App'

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

const STAT_ITEMS = [
  { label: 'Scans Run', value: '0', color: 'var(--accent)' },
  { label: 'Hosts Found', value: '0', color: 'var(--blue)' },
  { label: 'Vulns Found', value: '0', color: 'var(--red)' },
  { label: 'Reports', value: '0', color: 'var(--orange)' }
]

export default function Dashboard({ onNavigate }: DashboardProps) {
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
        {STAT_ITEMS.map((stat) => (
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
        <div>Backend API: <span style={{ color: 'var(--accent)' }}>● RUNNING</span> (localhost:3001)</div>
        <div>Platform: <span style={{ color: 'var(--text-primary)' }}>macOS (darwin)</span></div>
        <div>Mode: <span style={{ color: 'var(--yellow)' }}>LOCAL ONLY</span> — no data leaves your machine</div>
      </div>
    </div>
  )
}
