import { useState, useEffect } from 'react'

type NetworkTab = 'discover' | 'wifi' | 'capture' | 'arp'

interface NetworkInterface {
  name: string
  address: string
  type: string
}

interface Host {
  ip: string
  mac: string
  hostname: string
  os: string
  latency?: string
}

interface WifiNetwork {
  ssid: string
  bssid: string
  signal: number
  channel: number
  encryption: string
}

interface CaptureStatus {
  packets: number
  bytes: number
  duration: number
  summary: string
}

interface ArpEntry {
  ip: string
  mac: string
  vendor?: string
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: '7px 16px',
  background: active ? 'rgba(153, 102, 255, 0.15)' : 'transparent',
  border: '1px solid ' + (active ? 'var(--purple)' : 'var(--border)'),
  borderRadius: 6,
  color: active ? 'var(--purple)' : 'var(--text-secondary)',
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

const signalColor = (signal: number) => {
  if (signal >= -50) return 'var(--accent)'
  if (signal >= -70) return 'var(--yellow)'
  return 'var(--red)'
}

const encryptionColor = (enc: string) => {
  if (enc.includes('WPA3')) return 'var(--accent)'
  if (enc.includes('WPA2')) return 'var(--blue)'
  if (enc.includes('WPA')) return 'var(--yellow)'
  if (enc === 'Open' || enc === 'None') return 'var(--red)'
  return 'var(--text-secondary)'
}

export default function NetworkPage() {
  const [interfaces, setInterfaces] = useState<NetworkInterface[]>([])
  const [selectedInterface, setSelectedInterface] = useState('')
  const [activeTab, setActiveTab] = useState<NetworkTab>('discover')

  const [cidr, setCidr] = useState('192.168.1.0/24')
  const [hosts, setHosts] = useState<Host[]>([])
  const [discoverLoading, setDiscoverLoading] = useState(false)
  const [discoverError, setDiscoverError] = useState('')

  const [wifiNetworks, setWifiNetworks] = useState<WifiNetwork[]>([])
  const [wifiLoading, setWifiLoading] = useState(false)
  const [wifiError, setWifiError] = useState('')

  const [captureFilter, setCaptureFilter] = useState('')
  const [captureDuration, setCaptureDuration] = useState(30)
  const [captureStatus, setCaptureStatus] = useState<CaptureStatus | null>(null)
  const [captureRunning, setCaptureRunning] = useState(false)
  const [captureError, setCaptureError] = useState('')

  const [arpRange, setArpRange] = useState('192.168.1.0/24')
  const [arpEntries, setArpEntries] = useState<ArpEntry[]>([])
  const [arpLoading, setArpLoading] = useState(false)
  const [arpError, setArpError] = useState('')

  useEffect(() => {
    fetch('http://localhost:3001/api/network/interfaces')
      .then((r) => r.json())
      .then((d) => {
        setInterfaces(d.interfaces || [])
        if (d.interfaces?.length > 0) setSelectedInterface(d.interfaces[0].name)
      })
      .catch(() => {})
  }, [])

  const runDiscover = async () => {
    setDiscoverLoading(true)
    setDiscoverError('')
    setHosts([])
    try {
      const res = await fetch('http://localhost:3001/api/network/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cidr, iface: selectedInterface })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setHosts(data.hosts || [])
    } catch (e: unknown) {
      setDiscoverError((e as Error).message)
    } finally {
      setDiscoverLoading(false)
    }
  }

  const runWifiScan = async () => {
    setWifiLoading(true)
    setWifiError('')
    setWifiNetworks([])
    try {
      const res = await fetch('http://localhost:3001/api/network/wifi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iface: selectedInterface })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setWifiNetworks(data.networks || [])
    } catch (e: unknown) {
      setWifiError((e as Error).message)
    } finally {
      setWifiLoading(false)
    }
  }

  const startCapture = async () => {
    setCaptureRunning(true)
    setCaptureError('')
    setCaptureStatus(null)
    try {
      const res = await fetch('http://localhost:3001/api/network/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iface: selectedInterface, filter: captureFilter, duration: captureDuration })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setCaptureStatus(data)
    } catch (e: unknown) {
      setCaptureError((e as Error).message)
    } finally {
      setCaptureRunning(false)
    }
  }

  const runArpScan = async () => {
    setArpLoading(true)
    setArpError('')
    setArpEntries([])
    try {
      const res = await fetch('http://localhost:3001/api/network/arp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ range: arpRange, iface: selectedInterface })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setArpEntries(data.entries || [])
    } catch (e: unknown) {
      setArpError((e as Error).message)
    } finally {
      setArpLoading(false)
    }
  }

  const thStyle: React.CSSProperties = {
    textAlign: 'left',
    padding: '8px 12px',
    color: 'var(--text-muted)',
    fontWeight: 600,
    fontSize: 11,
    letterSpacing: '0.1em',
    borderBottom: '1px solid var(--border)'
  }

  const tdStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderBottom: '1px solid var(--border)',
    fontFamily: 'var(--font-mono)',
    fontSize: 12
  }

  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.2em', marginBottom: 6 }}>
          &gt; MODULE — NETWORK ANALYSIS
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
          Network <span style={{ color: 'var(--purple)' }}>Analysis</span>
        </h1>
      </div>

      <div style={{ ...cardStyle, marginBottom: 20 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>NETWORK INTERFACE</div>
        <select style={{ ...inputStyle, width: 220 }} value={selectedInterface} onChange={(e) => setSelectedInterface(e.target.value)}>
          {interfaces.length === 0 && <option value="">Loading...</option>}
          {interfaces.map((i) => (
            <option key={i.name} value={i.name}>{i.name} — {i.address}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {([
          ['discover', 'Host Discovery'],
          ['wifi', 'WiFi Scan'],
          ['capture', 'Packet Capture'],
          ['arp', 'ARP Scan']
        ] as [NetworkTab, string][]).map(([id, label]) => (
          <button key={id} style={tabStyle(activeTab === id)} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </div>

      {activeTab === 'discover' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>CIDR RANGE</div>
              <input style={{ ...inputStyle, width: 200 }} value={cidr} onChange={(e) => setCidr(e.target.value)} />
            </div>
            <button className="btn-primary" onClick={runDiscover} disabled={discoverLoading} style={{ background: 'var(--purple)', opacity: discoverLoading ? 0.5 : 1 }}>
              {discoverLoading ? '● Scanning...' : '▶ Discover Hosts'}
            </button>
          </div>
          {discoverError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {discoverError}</div>}
          {hosts.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>{hosts.length} hosts found</div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['IP Address', 'MAC Address', 'Hostname', 'OS Guess', 'Latency'].map((h) => (
                      <th key={h} style={thStyle}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hosts.map((h, i) => (
                    <tr key={i}>
                      <td style={{ ...tdStyle, color: 'var(--accent)' }}>{h.ip}</td>
                      <td style={{ ...tdStyle, color: 'var(--cyan)' }}>{h.mac}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-primary)' }}>{h.hostname || '—'}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-secondary)' }}>{h.os || 'Unknown'}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-muted)' }}>{h.latency || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'wifi' && (
        <div style={cardStyle}>
          <button className="btn-primary" onClick={runWifiScan} disabled={wifiLoading} style={{ marginBottom: 16, background: 'var(--purple)', opacity: wifiLoading ? 0.5 : 1 }}>
            {wifiLoading ? '● Scanning...' : '▶ Scan WiFi Networks'}
          </button>
          {wifiError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {wifiError}</div>}
          {wifiNetworks.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: 'var(--purple)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>{wifiNetworks.length} networks found</div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['SSID', 'BSSID', 'Signal', 'Channel', 'Encryption'].map((h) => (
                      <th key={h} style={thStyle}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {wifiNetworks.sort((a, b) => b.signal - a.signal).map((n, i) => (
                    <tr key={i}>
                      <td style={{ ...tdStyle, color: 'var(--text-primary)', fontWeight: 600 }}>{n.ssid || '<hidden>'}</td>
                      <td style={{ ...tdStyle, color: 'var(--cyan)' }}>{n.bssid}</td>
                      <td style={{ ...tdStyle, color: signalColor(n.signal) }}>{n.signal} dBm</td>
                      <td style={{ ...tdStyle, color: 'var(--text-secondary)' }}>{n.channel}</td>
                      <td style={{ ...tdStyle }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: 'var(--bg-secondary)',
                          border: `1px solid ${encryptionColor(n.encryption)}`,
                          color: encryptionColor(n.encryption),
                          fontSize: 11
                        }}>{n.encryption}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'capture' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>BPF FILTER</div>
              <input style={{ ...inputStyle, width: 220 }} placeholder="tcp port 80" value={captureFilter} onChange={(e) => setCaptureFilter(e.target.value)} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>DURATION: {captureDuration}s</div>
              <input type="range" min={5} max={120} value={captureDuration} onChange={(e) => setCaptureDuration(Number(e.target.value))} style={{ width: 140 }} />
            </div>
            <button
              onClick={captureRunning ? undefined : startCapture}
              disabled={captureRunning}
              style={{
                padding: '8px 16px',
                background: captureRunning ? 'var(--red)' : 'var(--purple)',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: captureRunning ? 'not-allowed' : 'pointer',
                opacity: captureRunning ? 0.8 : 1
              }}
            >
              {captureRunning ? '■ Capturing...' : '▶ Start Capture'}
            </button>
          </div>
          {captureError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {captureError}</div>}
          {captureRunning && (
            <div style={{ padding: '12px 16px', background: 'var(--bg-primary)', border: '1px solid var(--red)', borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--red)', display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="blink">●</span> Capturing packets on {selectedInterface}...
            </div>
          )}
          {captureStatus && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { label: 'Packets', value: String(captureStatus.packets), color: 'var(--purple)' },
                  { label: 'Bytes', value: String(captureStatus.bytes), color: 'var(--cyan)' },
                  { label: 'Duration', value: `${captureStatus.duration}s`, color: 'var(--text-primary)' }
                ].map((item) => (
                  <div key={item.label} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 6, padding: '12px 14px' }}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)', color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
              <pre style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 6, padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', maxHeight: 240, overflowY: 'auto' }}>
                {captureStatus.summary}
              </pre>
            </div>
          )}
        </div>
      )}

      {activeTab === 'arp' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>IP RANGE</div>
              <input style={{ ...inputStyle, width: 200 }} value={arpRange} onChange={(e) => setArpRange(e.target.value)} />
            </div>
            <button className="btn-primary" onClick={runArpScan} disabled={arpLoading} style={{ background: 'var(--purple)', opacity: arpLoading ? 0.5 : 1 }}>
              {arpLoading ? '● Scanning...' : '▶ Run ARP Scan'}
            </button>
          </div>
          {arpError && <div style={{ color: 'var(--red)', fontSize: 12, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>Error: {arpError}</div>}
          {arpEntries.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: 'var(--purple)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>{arpEntries.length} entries found</div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['IP Address', 'MAC Address', 'Vendor'].map((h) => (
                      <th key={h} style={thStyle}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {arpEntries.map((e, i) => (
                    <tr key={i}>
                      <td style={{ ...tdStyle, color: 'var(--accent)' }}>{e.ip}</td>
                      <td style={{ ...tdStyle, color: 'var(--cyan)' }}>{e.mac}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-secondary)' }}>{e.vendor || 'Unknown'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
