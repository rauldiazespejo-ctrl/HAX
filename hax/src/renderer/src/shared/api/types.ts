export interface ToolStatus {
  name: string
  installed: boolean
  path: string | null
  version: string | null
  installCmd: string
}

export interface IntegrationCapability {
  id: string
  platform: string
  actions: string[]
}

export interface AuditSummary {
  totalEvents: number
  byEvent: Record<string, number>
  recent: Array<Record<string, unknown>>
}

export interface InterfaceInfo {
  name: string
  type: string
  mac: string | null
}

export interface DiscoverHost {
  ip: string
  mac: string | null
  hostname: string | null
  vendor: string | null
  latency: string | null
}

export interface WifiNetwork {
  ssid: string
  bssid: string
  rssi: number
  channel: string
  ht: string
  cc: string
  security: string
}

export interface ArpHost {
  ip: string
  mac: string | null
  interface: string | null
  type: string
}

export interface DnsRecord {
  type: string
  value: string
  ttl: number
}

export interface SubdomainResult {
  subdomain: string
  ip: string
  statusCode: number | null
}

export interface PortResult {
  ports: Array<{
    port: number
    protocol: string
    state: string
    service: string
    version: string
  }>
  os: string
  timing: string
}

export interface HttpAnalyzeResult {
  statusCode: number
  headers: Record<string, string | string[]>
  securityHeaders: Array<{
    name: string
    value: string | null
    present: boolean
    status: 'pass' | 'warning' | 'fail'
    recommendation: string
  }>
  cookies: Array<{
    name: string
    value: string
    httpOnly: boolean
    secure: boolean
    sameSite: string | null
  }>
  responseTime: number
  serverInfo: string | null
}
