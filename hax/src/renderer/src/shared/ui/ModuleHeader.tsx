interface ModuleHeaderProps {
  moduleTag: string
  title: string
  accent: string
}

export default function ModuleHeader({ moduleTag, title, accent }: ModuleHeaderProps) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div
        style={{
          fontSize: 11,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.2em',
          marginBottom: 6
        }}
      >
        {moduleTag}
      </div>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
        {title} <span style={{ color: accent }}>Module</span>
      </h1>
    </div>
  )
}
