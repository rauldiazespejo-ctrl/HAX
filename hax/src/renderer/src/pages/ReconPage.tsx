import { useState, useRef } from 'react'

type ReconTab = 'portscan' | 'dns' | 'whois' | 'subdomains'

interface DnsRecord {
  type: string
  value: string
  ttl?: number
}

interface SubdomainResult {
  subdomain: string
  ip: string
  status: number | null
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: '7px 16px',
  background: active ? 'var(--accent-glow)' : 'transparent',
  border: '1px solid ' + (active ? 'var(--accent)' : 'var(--border)'),
  borderRadius: 6,
  color: active ? 'var(--accent)' : 'var(--text-secondary)',
  fontSize: 12,
  fontWeight: active ? 600 : 400,
  cursor: 'pointer',
  transition: 'all 0.15s',
  fontFamily: 'var(--font-mono)'
})

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-secondary)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-primary)',
  padding: '8px 12px',
  fontSize: 13,
  fontFamily: 'var(--font-mono)',
  outline: 'none'
}

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '20px 24px'
}

export default function ReconPage() {
  const [target, setTarget] = useState('')
  const [activeTab, setActiveTab] = useState<ReconTab>('portscan')

  const [portRange, setPortRange] = useState('1-1000')
  const [scanType, setScanType] = useState('TCP')
  const [portOutput, setPortOutput] = useState('')
  const [portLoading, setPortLoading] = useState(false)
  const [portError, setPortError] = useState('')
  const portOutputRef = useRef<HTMLDivElement>(null)

  const [dnsType, setDnsType] = useState('ALL')
  const [dnsResults, setDnsResults] = useState<DnsRecord[]>([])
  const [dnsLoading, setDnsLoading] = useState(false)
  const [dnsError, setDnsError] = useState('')

  const [whoisOutput, setWhoisOutput] = useState('')
  const [whoisLoading, setWhoisLoading] = useState(false)
  const [whoisError, setWhoisError] = useState('')

  const [wordlist, setWordlist] = useState('small')
  const [subdomains, setSubdomains] = useState<SubdomainResult[]>([])
  const [subLoading, setSubLoading] = useState(false)
  const [subError, setSubError] = useState('')

  const appendPortOutput = (text: string) => {
    setPortOutput((prev) => prev + text)
    setTimeout(() => {
      if (portOutputRef.current) {
        portOutputRef.current.scrollTop = portOutputRef.current.scrollHeight
      }
    }, 0)
  }

  const runPortScan = async () => {
    if (!target.trim()) return
    setPortLoading(true)
    setPortError('')
    setPortOutput('')
    try {
      const res = await fetch('http://localhost:3001/api/recon/portscan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim(), portRange, scanType })
      })
      if (!res.body) throw new Error('No response body')
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        appendPortOutput(decoder.decode(value))
      }
    } catch (e: unknown) {
      setPortError((e as Error).message)
    } finally {
      setPortLoading(false)
    }
  }

  const runDns = async () => {
    if (!target.trim()) return
    setDnsLoading(true)
    setDnsError('')
    setDnsResults([])
    try {
      const res = await fetch('http://localhost:3001/api/recon/dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim(), type: dnsType })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setDnsResults(data.records || [])
    } catch (e: unknown) {
      setDnsError((e as Error).message)
    } finally {
      setDnsLoading(false)
    }
  }

  const runWhois = async () => {
    if (!target.trim()) return
    setWhoisLoading(true)
    setWhoisError('')
    setWhoisOutput('')
    try {
      const res = await fetch('http://localhost:3001/api/recon/whois', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setWhoisOutput(data.output || '')
    } catch (e: unknown) {
      setWhoisError((e as Error).message)
    } finally {
      setWhoisLoading(false)
    }
  }

  const runSubdomains = async () => {
    if (!target.trim()) return
    setSubLoading(true)
    setSubError('')
    setSubdomains([])
    try {
      const res = await fetch('http://localhost:3001/api/recon/subdomains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim(), wordlist })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setSubdomains(data.results || [])
    } catch (e: unknown) {
      setSubError((e as Error).message)
    } finally {
      setSubLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.2em', marginBottom: 6 }}>
          &gt; MODULE — RECON &amp; OSINT
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
          Recon <span style={{ color: 'var(--accent)' }}>&amp; OSINT</span>
        </h1>
      </div>

      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>TARGET</div>
        <input
          style={{ ...inputStyle, width: '100%' }}
          placeholder="domain.com or 192.168.1.1"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && activeTab === 'portscan' && runPortScan()}
        />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['portscan', 'dns', 'whois', 'subdomains'] as ReconTab[]).map((tab) => (
          <button key={tab} style={tabStyle(activeTab === tab)} onClick={() => setActiveTab(tab)}>
            {tab === 'portscan' ? 'Port Scan' : tab === 'dns' ? 'DNS Enum' : tab === 'whois' ? 'Whois' : 'Subdomain Bruteforce'}
          </button>
        ))}
      </div>

      {activeTab === 'portscan' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>PORT RANGE</div>
              <input style={{ ...inputStyle, width: 140 }} value={portRange} onChange={(e) => setPortRange(e.target.value)} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>SCAN TYPE</div>
              <select style={{ ...inputStyle }} value={scanType} onChange={(e) => setScanType(e.target.value)}>
                <option>TCP</option>
                <option>SYN</option>
                <option>UDP</option>
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>SHORTCUTS</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[['Top 100', '1-100'], ['Top 1000', '1-1000'], ['All', '1-65535']].map(([label, val]) => (
                  <button key={val} onClick={() => setPortRange(val)} style={{
                    background: portRange === val ? 'var(--accent-glow)' : 'var(--bg-secondary)',
                    border: '1px solid ' + (portRange === val ? 'var(--accent)' : 'var(--border)'),
                    borderRadius: 5,
                    color: portRange === val ? 'var(--accent)' : 'var(--text-secondary)',
                    padding: '7px 10px',
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    cursor: 'pointer'
                  }}>{label}</button>
                ))}
              </div>
            </div>
          </div>
          <button
            className="btn-primary"
            onClick={runPortScan}
            disabled={portLoading || !target.trim()}
            style={{ marginBottom: 16, opacity: portLoading || !target.trim() ? 0.5 : 1 }}
          >
            {portLoading ? '● Scanning...' : '▶ Start Scan'}
          </button>
          {portError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {portError}</div>}
          {portOutput && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>OUTPUT</span>
                <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => copyToClipboard(portOutput)}>Copy</button>
              </div>
              <div
                ref={portOutputRef}
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '12px 14px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: 'var(--accent)',
                  whiteSpace: 'pre-wrap',
                  maxHeight: 320,
                  overflowY: 'auto',
                  lineHeight: 1.6
                }}
              >
                {portOutput}
                {portLoading && <span className="blink">█</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'dns' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>RECORD TYPE</div>
              <select style={inputStyle} value={dnsType} onChange={(e) => setDnsType(e.target.value)}>
                {['A', 'AAAA', 'MX', 'NS', 'TXT', 'SOA', 'CNAME', 'ALL'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary" onClick={runDns} disabled={dnsLoading || !target.trim()} style={{ opacity: dnsLoading || !target.trim() ? 0.5 : 1 }}>
              {dnsLoading ? '● Querying...' : '▶ Run DNS Enum'}
            </button>
          </div>
          {dnsError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {dnsError}</div>}
          {dnsResults.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{dnsResults.length} RECORDS</span>
                <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => copyToClipboard(JSON.stringify(dnsResults, null, 2))}>Copy JSON</button>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Type', 'Value', 'TTL'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--text-muted)', fontWeight: 600, fontSize: 11, letterSpacing: '0.1em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dnsResults.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--cyan)' }}>{r.type}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--text-primary)' }}>{r.value}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>{r.ttl ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'whois' && (
        <div style={cardStyle}>
          <button className="btn-primary" onClick={runWhois} disabled={whoisLoading || !target.trim()} style={{ marginBottom: 16, opacity: whoisLoading || !target.trim() ? 0.5 : 1 }}>
            {whoisLoading ? '● Fetching...' : '▶ Run Whois'}
          </button>
          {whoisError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {whoisError}</div>}
          {whoisOutput && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>WHOIS OUTPUT</span>
                <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => copyToClipboard(whoisOutput)}>Copy</button>
              </div>
              <pre style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '14px 16px',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                maxHeight: 400,
                overflowY: 'auto',
                lineHeight: 1.7
              }}>{whoisOutput}</pre>
            </div>
          )}
        </div>
      )}

      {activeTab === 'subdomains' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>WORDLIST</div>
              <select style={inputStyle} value={wordlist} onChange={(e) => setWordlist(e.target.value)}>
                <option value="small">Small (~100)</option>
                <option value="medium">Medium (~1000)</option>
                <option value="large">Large (~10000)</option>
              </select>
            </div>
            <button className="btn-primary" onClick={runSubdomains} disabled={subLoading || !target.trim()} style={{ opacity: subLoading || !target.trim() ? 0.5 : 1 }}>
              {subLoading ? '● Bruteforcing...' : '▶ Start Bruteforce'}
            </button>
          </div>
          {subError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {subError}</div>}
          {subdomains.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{subdomains.length} subdomains found</span>
                <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => copyToClipboard(subdomains.map((s) => s.subdomain).join('\n'))}>Copy</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {subdomains.map((s, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '7px 12px',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: 5,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12
                  }}>
                    <span style={{ color: 'var(--accent)', flex: 1 }}>{s.subdomain}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{s.ip}</span>
                    {s.status && (
                      <span style={{
                        color: s.status < 300 ? 'var(--accent)' : s.status < 400 ? 'var(--yellow)' : 'var(--red)',
                        minWidth: 32,
                        textAlign: 'right'
                      }}>{s.status}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
