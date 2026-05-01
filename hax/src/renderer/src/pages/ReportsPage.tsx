import { useState, useEffect } from 'react'

type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info'

interface Finding {
  id: string
  title: string
  severity: Severity
  description: string
  evidence: string
  recommendation: string
}

interface Report {
  id: string
  title: string
  target: string
  date: string
  tester: string
  scope: string
  executive: string
  findings: Finding[]
  recommendations: string
  createdAt: number
}

const SEVERITY_COLORS: Record<Severity, string> = {
  Critical: 'var(--red)',
  High: 'var(--orange)',
  Medium: 'var(--yellow)',
  Low: 'var(--blue)',
  Info: 'var(--text-secondary)'
}

const STORAGE_KEY = 'hax_reports'

const genId = () => Math.random().toString(36).slice(2, 10)

const loadReports = (): Report[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

const saveReports = (reports: Report[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
}

const blankReport = (): Report => ({
  id: genId(),
  title: '',
  target: '',
  date: new Date().toISOString().split('T')[0],
  tester: '',
  scope: '',
  executive: '',
  findings: [],
  recommendations: '',
  createdAt: Date.now()
})

const blankFinding = (): Finding => ({
  id: genId(),
  title: '',
  severity: 'Medium',
  description: '',
  evidence: '',
  recommendation: ''
})

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-secondary)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-primary)',
  padding: '8px 12px',
  fontSize: 13,
  fontFamily: 'var(--font-sans)',
  outline: 'none',
  width: '100%'
}

const textareaStyle: React.CSSProperties = {
  ...inputStyle,
  resize: 'vertical',
  minHeight: 80,
  lineHeight: 1.6
}

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  color: 'var(--text-muted)',
  fontFamily: 'var(--font-mono)',
  letterSpacing: '0.1em',
  marginBottom: 6,
  display: 'block'
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>(loadReports)
  const [selected, setSelected] = useState<Report | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    saveReports(reports)
  }, [reports])

  const createNew = () => {
    const r = blankReport()
    setReports((prev) => [r, ...prev])
    setSelected(r)
    setEditing(true)
  }

  const deleteReport = (id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id))
    if (selected?.id === id) {
      setSelected(null)
      setEditing(false)
    }
  }

  const updateField = <K extends keyof Report>(key: K, value: Report[K]) => {
    if (!selected) return
    const updated = { ...selected, [key]: value }
    setSelected(updated)
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
  }

  const addFinding = () => {
    if (!selected) return
    updateField('findings', [...selected.findings, blankFinding()])
  }

  const removeFinding = (fid: string) => {
    if (!selected) return
    updateField('findings', selected.findings.filter((f) => f.id !== fid))
  }

  const updateFinding = (fid: string, key: keyof Finding, value: string) => {
    if (!selected) return
    updateField('findings', selected.findings.map((f) => f.id === fid ? { ...f, [key]: value } : f))
  }

  const exportJson = () => {
    if (!selected) return
    const blob = new Blob([JSON.stringify(selected, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${selected.title.replace(/\s+/g, '_') || 'report'}.json`
    a.click()
  }

  const exportHtml = () => {
    if (!selected) return
    const findingsHtml = selected.findings.map((f) => `
      <div class="finding" style="margin-bottom:24px;padding:16px;border:1px solid #333;border-radius:6px;border-left:4px solid ${SEVERITY_COLORS[f.severity]}">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
          <span style="background:${SEVERITY_COLORS[f.severity]};color:#000;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700">${f.severity}</span>
          <h3 style="margin:0;font-size:16px">${f.title}</h3>
        </div>
        <p><strong>Description:</strong> ${f.description}</p>
        ${f.evidence ? `<p><strong>Evidence:</strong></p><pre style="background:#111;padding:10px;border-radius:4px;overflow:auto">${f.evidence}</pre>` : ''}
        <p><strong>Recommendation:</strong> ${f.recommendation}</p>
      </div>
    `).join('')

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${selected.title} — Pentest Report</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #0a0a0f; color: #e0e0f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 48px; max-width: 900px; margin: 0 auto; line-height: 1.6; }
  h1 { font-size: 32px; font-weight: 900; margin-bottom: 4px; }
  h2 { font-size: 18px; font-weight: 700; color: #00ff88; margin: 32px 0 12px; border-bottom: 1px solid #1e1e3a; padding-bottom: 8px; }
  .meta { color: #8888aa; font-size: 13px; margin-bottom: 32px; }
  .meta span { margin-right: 24px; }
  pre { font-family: monospace; white-space: pre-wrap; word-break: break-word; }
</style>
</head>
<body>
  <h1>${selected.title}</h1>
  <div class="meta">
    <span>Target: ${selected.target}</span>
    <span>Date: ${selected.date}</span>
    <span>Tester: ${selected.tester}</span>
    <span>Scope: ${selected.scope}</span>
  </div>
  <h2>Executive Summary</h2>
  <p>${selected.executive.replace(/\n/g, '<br>')}</p>
  <h2>Findings (${selected.findings.length})</h2>
  ${findingsHtml}
  <h2>Recommendations</h2>
  <p>${selected.recommendations.replace(/\n/g, '<br>')}</p>
</body>
</html>`

    const blob = new Blob([html], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${selected.title.replace(/\s+/g, '_') || 'report'}.html`
    a.click()
  }

  const severityCount = (s: Severity) => selected?.findings.filter((f) => f.severity === s).length ?? 0

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <div style={{ width: 240, background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.15em', marginBottom: 10 }}>REPORTS</div>
          <button className="btn-primary" onClick={createNew} style={{ width: '100%', fontSize: 12 }}>+ New Report</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {reports.length === 0 && (
            <div style={{ padding: '20px 16px', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>No reports yet</div>
          )}
          {reports.map((r) => (
            <div
              key={r.id}
              onClick={() => { setSelected(r); setEditing(true) }}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderBottom: '1px solid var(--border)',
                background: selected?.id === r.id ? 'var(--accent-glow)' : 'transparent',
                borderLeft: `2px solid ${selected?.id === r.id ? 'var(--orange)' : 'transparent'}`,
                transition: 'all 0.1s'
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, color: selected?.id === r.id ? 'var(--text-primary)' : 'var(--text-secondary)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {r.title || 'Untitled Report'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{r.target || 'No target'}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{r.date}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
        {!selected ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', gap: 12 }}>
            <div style={{ fontSize: 32, opacity: 0.3 }}>◧</div>
            <div style={{ fontSize: 14 }}>Select a report or create a new one</div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.2em', marginBottom: 4 }}>
                  REPORT EDITOR
                </div>
                <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {selected.title || <span style={{ color: 'var(--text-muted)' }}>Untitled Report</span>}
                </h1>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-ghost" onClick={exportJson} style={{ fontSize: 12 }}>Export JSON</button>
                <button className="btn-ghost" onClick={exportHtml} style={{ fontSize: 12 }}>Export HTML</button>
                <button className="btn-danger" onClick={() => deleteReport(selected.id)} style={{ fontSize: 12 }}>Delete</button>
              </div>
            </div>

            {selected.findings.length > 0 && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
                {(['Critical', 'High', 'Medium', 'Low', 'Info'] as Severity[]).map((s) => severityCount(s) > 0 && (
                  <div key={s} style={{ padding: '6px 12px', background: 'var(--bg-card)', border: `1px solid ${SEVERITY_COLORS[s]}`, borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <span style={{ color: SEVERITY_COLORS[s], fontWeight: 700 }}>{severityCount(s)}</span>
                    <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>{s}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '20px 24px', marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)', marginBottom: 16, fontFamily: 'var(--font-mono)' }}>METADATA</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                {([
                  ['TITLE', 'title'],
                  ['TARGET', 'target'],
                  ['DATE', 'date'],
                  ['TESTER', 'tester']
                ] as [string, keyof Report][]).map(([label, key]) => (
                  <div key={key}>
                    <label style={labelStyle}>{label}</label>
                    <input
                      type={key === 'date' ? 'date' : 'text'}
                      style={inputStyle}
                      value={selected[key] as string}
                      onChange={(e) => updateField(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              <div>
                <label style={labelStyle}>SCOPE</label>
                <input style={inputStyle} value={selected.scope} onChange={(e) => updateField('scope', e.target.value)} placeholder="In-scope assets, IP ranges, domains..." />
              </div>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '20px 24px', marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)', marginBottom: 16, fontFamily: 'var(--font-mono)' }}>EXECUTIVE SUMMARY</div>
              <textarea style={textareaStyle} rows={5} value={selected.executive} onChange={(e) => updateField('executive', e.target.value)} placeholder="Write an executive summary..." />
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '20px 24px', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>FINDINGS ({selected.findings.length})</div>
                <button className="btn-ghost" onClick={addFinding} style={{ fontSize: 12 }}>+ Add Finding</button>
              </div>
              {selected.findings.length === 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', padding: '12px 0' }}>No findings yet. Click "Add Finding" to begin.</div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {selected.findings.map((f) => (
                  <div key={f.id} style={{ border: `1px solid ${SEVERITY_COLORS[f.severity]}`, borderRadius: 8, padding: '16px 20px', background: 'var(--bg-secondary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: SEVERITY_COLORS[f.severity], flexShrink: 0 }} />
                        <select
                          style={{ ...inputStyle, width: 110, padding: '5px 8px', fontSize: 12 }}
                          value={f.severity}
                          onChange={(e) => updateFinding(f.id, 'severity', e.target.value)}
                        >
                          {(['Critical', 'High', 'Medium', 'Low', 'Info'] as Severity[]).map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <button onClick={() => removeFinding(f.id)} style={{ background: 'transparent', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div>
                        <label style={labelStyle}>TITLE</label>
                        <input style={inputStyle} value={f.title} onChange={(e) => updateFinding(f.id, 'title', e.target.value)} placeholder="Finding title..." />
                      </div>
                      <div>
                        <label style={labelStyle}>DESCRIPTION</label>
                        <textarea style={textareaStyle} rows={3} value={f.description} onChange={(e) => updateFinding(f.id, 'description', e.target.value)} placeholder="Describe the vulnerability..." />
                      </div>
                      <div>
                        <label style={labelStyle}>EVIDENCE</label>
                        <textarea style={{ ...textareaStyle, fontFamily: 'var(--font-mono)', fontSize: 12 }} rows={2} value={f.evidence} onChange={(e) => updateFinding(f.id, 'evidence', e.target.value)} placeholder="Paste payload, screenshot path, logs..." />
                      </div>
                      <div>
                        <label style={labelStyle}>RECOMMENDATION</label>
                        <textarea style={textareaStyle} rows={2} value={f.recommendation} onChange={(e) => updateFinding(f.id, 'recommendation', e.target.value)} placeholder="How to remediate..." />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '20px 24px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)', marginBottom: 16, fontFamily: 'var(--font-mono)' }}>RECOMMENDATIONS</div>
              <textarea style={textareaStyle} rows={5} value={selected.recommendations} onChange={(e) => updateField('recommendations', e.target.value)} placeholder="Overall remediation recommendations..." />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
