import { useState, useEffect } from 'react'
import { toolsApi } from '../shared/api'

interface ToolInfo {
  name: string
  description: string
  brew: string
  critical: boolean
  version?: string
  path?: string
  status: 'unknown' | 'installed' | 'missing' | 'checking'
}

const TOOLS: Omit<ToolInfo, 'status' | 'version' | 'path'>[] = [
  { name: 'nmap', description: 'Network port scanner & host discovery', brew: 'nmap', critical: true },
  { name: 'nikto', description: 'Web server vulnerability scanner', brew: 'nikto', critical: true },
  { name: 'dig', description: 'DNS lookup utility', brew: 'bind', critical: false },
  { name: 'whois', description: 'Domain registration lookup', brew: 'whois', critical: false },
  { name: 'tcpdump', description: 'Network packet capture tool', brew: 'tcpdump', critical: false },
  { name: 'curl', description: 'HTTP client & data transfer tool', brew: 'curl', critical: false },
  { name: 'openssl', description: 'TLS/SSL toolkit & certificate analysis', brew: 'openssl', critical: false },
  { name: 'python3', description: 'Python runtime for scripting & tools', brew: 'python', critical: false },
  { name: 'masscan', description: 'High-speed TCP port scanner', brew: 'masscan', critical: false },
  { name: 'netcat', description: 'TCP/UDP utility for testing sockets', brew: 'netcat', critical: false },
  { name: 'john', description: 'Password hash cracking utility', brew: 'john', critical: false },
  { name: 'hashcat', description: 'GPU accelerated password cracker', brew: 'hashcat', critical: false }
]

const initTools = (): ToolInfo[] =>
  TOOLS.map((t) => ({ ...t, status: 'unknown' }))

export default function ToolsCheckPage() {
  const [tools, setTools] = useState<ToolInfo[]>(initTools)
  const [checking, setChecking] = useState(false)
  const [updatingTool, setUpdatingTool] = useState<string | null>(null)
  const [updateStatus, setUpdateStatus] = useState('')

  const checkAll = async () => {
    setChecking(true)
    setTools((prev) => prev.map((t) => ({ ...t, status: 'checking' })))
    try {
      const data = await toolsApi.checkAll()
      setTools((prev) =>
        prev.map((t) => {
          const info = data.tools?.find((tool) => tool.name === t.name)
          if (!info) return { ...t, status: 'unknown' }
          return {
            ...t,
            status: info.installed ? 'installed' : 'missing',
            path: info.path || undefined,
            version: info.version || undefined
          }
        })
      )
    } catch {
      setTools((prev) => prev.map((t) => ({ ...t, status: t.status === 'checking' ? 'unknown' : t.status })))
    } finally {
      setChecking(false)
    }
  }

  const checkOne = async (name: string) => {
    setTools((prev) => prev.map((t) => t.name === name ? { ...t, status: 'checking' } : t))
    try {
      const data = await toolsApi.checkOne(name)
      const info = data.tools?.find((tool) => tool.name === name)
      setTools((prev) =>
        prev.map((t) =>
          t.name === name
            ? { ...t, status: info?.installed ? 'installed' : 'missing', path: info?.path, version: info?.version }
            : t
        )
      )
    } catch {
      setTools((prev) => prev.map((t) => t.name === name ? { ...t, status: 'unknown' } : t))
    }
  }

  const updateOne = async (name: string) => {
    setUpdatingTool(name)
    setUpdateStatus('')
    try {
      const dryRun = await toolsApi.updateTool(name, true)
      setUpdateStatus(`running: ${dryRun.command}`)
      const result = await toolsApi.updateTool(name, false)
      setUpdateStatus(`${result.action} completed for ${name}`)
      await checkOne(name)
    } catch (err) {
      setUpdateStatus(`update error: ${(err as Error).message}`)
    } finally {
      setUpdatingTool(null)
    }
  }

  useEffect(() => {
    checkAll()
  }, [])

  const installed = tools.filter((t) => t.status === 'installed').length
  const missing = tools.filter((t) => t.status === 'missing').length
  const missingCritical = tools.filter((t) => t.status === 'missing' && t.critical)

  const statusColor = (s: ToolInfo['status']) => {
    if (s === 'installed') return 'var(--accent)'
    if (s === 'missing') return 'var(--red)'
    if (s === 'checking') return 'var(--yellow)'
    return 'var(--text-muted)'
  }

  const statusLabel = (s: ToolInfo['status']) => {
    if (s === 'installed') return '✓ Installed'
    if (s === 'missing') return '✗ Missing'
    if (s === 'checking') return '● Checking'
    return '? Unknown'
  }

  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.2em', marginBottom: 6 }}>
          &gt; MODULE — TOOLS CHECK
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
          System <span style={{ color: 'var(--accent)' }}>Tools</span>
        </h1>
      </div>

      {missingCritical.length > 0 && (
        <div style={{
          background: 'rgba(255, 68, 102, 0.08)',
          border: '1px solid var(--red)',
          borderRadius: 8,
          padding: '14px 18px',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <span style={{ fontSize: 18, color: 'var(--red)' }}>⚠</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--red)', marginBottom: 2 }}>Critical tools missing</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {missingCritical.map((t) => t.name).join(', ')} {missingCritical.length === 1 ? 'is' : 'are'} required for core functionality.
              Install with: <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', marginLeft: 4 }}>
                brew install {missingCritical.map((t) => t.brew).join(' ')}
              </code>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <button className="btn-primary" onClick={checkAll} disabled={checking} style={{ opacity: checking ? 0.6 : 1 }}>
          {checking ? '● Checking All...' : '↻ Check All Tools'}
        </button>
        <div style={{ display: 'flex', gap: 16, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          <span style={{ color: 'var(--accent)' }}>{installed} installed</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ color: missing > 0 ? 'var(--red)' : 'var(--text-muted)' }}>{missing} missing</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ color: 'var(--text-muted)' }}>{tools.length} total</span>
        </div>
      </div>

      {updateStatus && (
        <div style={{ marginBottom: 14, color: 'var(--cyan)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          {updateStatus}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        {tools.map((tool) => (
          <div
            key={tool.name}
            style={{
              background: 'var(--bg-card)',
              border: `1px solid ${tool.status === 'installed' ? 'var(--border)' : tool.status === 'missing' ? 'rgba(255,68,102,0.3)' : 'var(--border)'}`,
              borderRadius: 8,
              padding: '16px 20px',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {tool.critical && (
              <div style={{
                position: 'absolute',
                top: 8,
                right: 8,
                fontSize: 9,
                padding: '2px 6px',
                background: 'rgba(255,68,102,0.15)',
                border: '1px solid rgba(255,68,102,0.4)',
                borderRadius: 3,
                color: 'var(--red)',
                fontFamily: 'var(--font-mono)',
                letterSpacing: '0.1em'
              }}>CRITICAL</div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: statusColor(tool.status),
                flexShrink: 0,
                boxShadow: tool.status === 'installed' ? '0 0 6px var(--accent)' : undefined
              }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{tool.name}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.4 }}>{tool.description}</div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: statusColor(tool.status), fontFamily: 'var(--font-mono)' }}>
                {statusLabel(tool.status)}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => void checkOne(tool.name)}
                  disabled={tool.status === 'checking' || checking}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    color: 'var(--text-muted)',
                    fontSize: 10,
                    padding: '3px 8px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  ↻
                </button>
                <button
                  onClick={() => void updateOne(tool.name)}
                  disabled={Boolean(updatingTool) || checking}
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    color: 'var(--text-primary)',
                    fontSize: 10,
                    padding: '3px 8px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {updatingTool === tool.name ? '...' : tool.status === 'missing' ? 'Install' : 'Update'}
                </button>
              </div>
            </div>

            {tool.status === 'installed' && tool.version && (
              <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {tool.version}
              </div>
            )}
            {tool.status === 'installed' && tool.path && (
              <div style={{ marginTop: 2, fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tool.path}
              </div>
            )}
            {tool.status === 'missing' && (
              <div style={{ marginTop: 8, padding: '6px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 4 }}>
                <div style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', marginBottom: 3 }}>INSTALL</div>
                <code style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>brew install {tool.brew}</code>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 28,
        padding: '16px 20px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        fontFamily: 'var(--font-mono)',
        fontSize: 12,
        color: 'var(--text-muted)',
        lineHeight: 1.8
      }}>
        <div style={{ color: 'var(--accent)', marginBottom: 4 }}>$ brew info</div>
        <div>Homebrew is required for macOS tool installation.</div>
        <div>Install Homebrew: <span style={{ color: 'var(--text-primary)' }}>/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"</span></div>
        <div style={{ marginTop: 8, color: 'var(--yellow)' }}>⚠ Some tools (tcpdump, masscan) require sudo for raw socket access.</div>
      </div>
    </div>
  )
}
