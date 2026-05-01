export default function TitleBar() {
  return (
    <div
      style={{
        height: 'var(--titlebar-height)',
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        WebkitAppRegion: 'drag',
        userSelect: 'none',
        flexShrink: 0
      } as React.CSSProperties}
    >
      <span style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.15em', fontFamily: 'var(--font-mono)' }}>
        HAX <span style={{ color: 'var(--accent)' }}>■</span> ETHICAL HACKING SUITE
      </span>
    </div>
  )
}
