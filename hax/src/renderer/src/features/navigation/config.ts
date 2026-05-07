export type Page = 'dashboard' | 'recon' | 'web' | 'network' | 'reports' | 'tools' | 'operations'

export interface NavItem {
  id: Page
  label: string
  icon: string
  category?: string
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡', category: 'MAIN' },
  { id: 'recon', label: 'Recon & OSINT', icon: '◎', category: 'MODULES' },
  { id: 'web', label: 'Web Pentest', icon: '◈' },
  { id: 'network', label: 'Network', icon: '◬' },
  { id: 'reports', label: 'Reports', icon: '◧', category: 'OUTPUT' },
  { id: 'tools', label: 'Tools Check', icon: '◉' },
  { id: 'operations', label: 'Operations', icon: '◍', category: 'SECURITY' }
]
