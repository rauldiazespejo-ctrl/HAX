import { type Page } from '../../App'

interface NavItem {
  id: Page
  label: string
  icon: string
  category?: string
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡', category: 'MAIN' },
  { id: 'recon', label: 'Recon & OSINT', icon: '◎', category: 'MODULES' },
  { id: 'web', label: 'Web Pentest', icon: '◈', category: '' },
  { id: 'network', label: 'Network', icon: '◬', category: '' },
  { id: 'reports', label: 'Reports', icon: '◧', category: 'OUTPUT' },
  { id: 'tools', label: 'Tools Check', icon: '◉', category: '' }
]

interface SidebarProps {
  currentPage: Page
  onNavigate: (page: Page) => void
}

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  let lastCategory = ''

  return (
    <aside style={{
      width: 'var(--sidebar-width)',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '16px 0',
      flexShrink: 0,
      overflowY: 'auto'
    }}>
      <div style={{ padding: '0 16px 20px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--accent)', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
          H<span style={{ color: 'var(--text-primary)' }}>AX</span>
        </div>
        <div style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.2em', marginTop: 2 }}>
          ETHICAL HACKING SUITE
        </div>
      </div>

      {NAV_ITEMS.map((item) => {
        const showCategory = item.category && item.category !== lastCategory
        if (item.category) lastCategory = item.category

        const isActive = currentPage === item.id

        return (
          <div key={item.id}>
            {showCategory && (
              <div style={{
                padding: '12px 16px 4px',
                fontSize: 9,
                color: 'var(--text-muted)',
                letterSpacing: '0.2em',
                fontWeight: 600
              }}>
                {item.category}
              </div>
            )}
            <button
              onClick={() => onNavigate(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '9px 16px',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                borderRadius: 0,
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'
                  ;(e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'
                  ;(e.currentTarget as HTMLElement).style.background = 'transparent'
                }
              }}
            >
              <span style={{ fontSize: 14, opacity: 0.9 }}>{item.icon}</span>
              {item.label}
            </button>
          </div>
        )
      })}

      <div style={{ flex: 1 }} />

      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border)',
        fontSize: 10,
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        lineHeight: 1.6
      }}>
        <div>v1.0.0</div>
        <div style={{ color: 'var(--accent)', marginTop: 2 }}>● LOCAL</div>
      </div>
    </aside>
  )
}
