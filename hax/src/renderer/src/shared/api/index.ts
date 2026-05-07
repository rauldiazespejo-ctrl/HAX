import { apiClient } from './client'
import type {
  AuditSummary,
  ArpHost,
  DiscoverHost,
  DnsRecord,
  HttpAnalyzeResult,
  IntegrationCapability,
  InterfaceInfo,
  PortResult,
  SubdomainResult,
  ToolStatus,
  WifiNetwork
} from './types'

export const reconApi = {
  portscan: (payload: { target: string; portRange: string; scanType: string }) =>
    apiClient.post<PortResult, typeof payload>('/api/recon/portscan', payload),
  dns: (payload: { target: string; recordType: string }) =>
    apiClient.post<{ records: DnsRecord[] }, typeof payload>('/api/recon/dns', payload),
  whois: (payload: { target: string }) =>
    apiClient.post<{ raw: string; parsed?: Record<string, unknown> }, typeof payload>('/api/recon/whois', payload),
  subdomains: (payload: { target: string; wordlistSize: string }) =>
    apiClient.post<{ found: SubdomainResult[] }, typeof payload>('/api/recon/subdomains', payload)
}

export const webApi = {
  analyze: (payload: { url: string }) =>
    apiClient.post<HttpAnalyzeResult, typeof payload>('/api/web/analyze', payload),
  dirbust: (payload: { url: string; wordlistSize: string; extensions: string[]; concurrency: number }) =>
    apiClient.post<{ found: Array<{ path: string; statusCode: number; size: number | null }> }, typeof payload>(
      '/api/web/dirbust',
      payload
    ),
  sqli: (payload: { url: string }) =>
    apiClient.post<{ vulnerable: boolean; findings: Array<{ param: string; payload: string; evidence: string; error?: string }> }, typeof payload>(
      '/api/web/sqli',
      payload
    ),
  xss: (payload: { url: string }) =>
    apiClient.post<{ vulnerable: boolean; findings: Array<{ param: string; payload: string; reflected: boolean }> }, typeof payload>(
      '/api/web/xss',
      payload
    ),
  ssl: (payload: { hostname: string }) =>
    apiClient.post<
      {
        valid: boolean
        subject: Record<string, string>
        issuer: Record<string, string>
        validFrom: string | null
        validTo: string | null
        daysUntilExpiry: number | null
        protocol: string
        cipher: Record<string, unknown>
        selfSigned: boolean
        grade: string
      },
      typeof payload
    >('/api/web/ssl', payload),
  spider: (payload: { url: string; depth: number }) =>
    apiClient.post<{ links: Array<{ url: string; depth: number; statusCode: number | null; title: string | null }> }, typeof payload>(
      '/api/web/spider',
      payload
    )
}

export const networkApi = {
  interfaces: () => apiClient.get<{ interfaces: InterfaceInfo[] }>('/api/network/interfaces'),
  discover: (payload: { range: string; interface?: string }) =>
    apiClient.post<{ hosts: DiscoverHost[] }, typeof payload>('/api/network/discover', payload),
  wifi: () => apiClient.post<{ networks: WifiNetwork[] }, Record<string, never>>('/api/network/wifi', {}),
  capture: (payload: { interface: string; filter: string; duration: number }) =>
    apiClient.post<{ packetCount: number; summary: string | null; raw: string }, typeof payload>('/api/network/capture', payload),
  arp: (payload: { range?: string }) => apiClient.post<{ hosts: ArpHost[] }, typeof payload>('/api/network/arp', payload)
}

export const toolsApi = {
  checkAll: () => apiClient.get<{ tools: ToolStatus[] }>('/api/tools/check'),
  checkOne: (name: string) => apiClient.get<{ tools: ToolStatus[] }>(`/api/tools/check?tool=${encodeURIComponent(name)}`),
  updateTool: (name: string, dryRun = false) =>
    apiClient.post<
      {
        tool: string
        action: 'install' | 'upgrade'
        command: string
        exitCode?: number
        installed?: boolean
        version?: string | null
      },
      { name: string; dryRun: boolean }
    >('/api/tools/update', { name, dryRun })
}

export const metaApi = {
  capabilities: () => apiClient.get<{ capabilities: IntegrationCapability[] }>('/api/meta/capabilities'),
  auditSummary: (limit = 100) => apiClient.get<AuditSummary>(`/api/meta/audit-summary?limit=${limit}`),
  auditVerify: (payload: { ndjson: string; sha256: string; hmacSha256?: string }) =>
    apiClient.post<{ valid: boolean; sha256Valid: boolean; hmacValid: boolean | null }, typeof payload>('/api/meta/audit-verify', payload)
}
