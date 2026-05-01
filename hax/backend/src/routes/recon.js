const express = require('express');
const router = express.Router();
const { execTool } = require('../services/executor');

const SMALL_WORDLIST = [
  'www', 'mail', 'ftp', 'api', 'admin', 'dev', 'staging', 'test', 'blog', 'shop',
  'store', 'app', 'dashboard', 'portal', 'cdn', 'static', 'media', 'assets', 'auth', 'login',
  'secure', 'vpn', 'remote', 'mx', 'smtp', 'pop', 'imap', 'ns1', 'ns2', 'dns',
  'gateway', 'proxy', 'backup', 'db', 'database', 'mysql', 'redis', 'mongo', 'elastic', 'jenkins',
  'git', 'gitlab', 'github', 'jira', 'wiki', 'docs', 'support', 'help', 'status', 'cloud'
];

const MEDIUM_EXTRA = [
  'beta', 'alpha', 'demo', 'sandbox', 'qa', 'uat', 'preprod', 'prod', 'production', 'web',
  'web1', 'web2', 'server', 'server1', 'server2', 'host', 'host1', 'host2', 'node', 'node1',
  'cluster', 'k8s', 'kubernetes', 'docker', 'registry', 'hub', 'vault', 'secrets', 'config', 'conf',
  'settings', 'setup', 'install', 'update', 'upgrade', 'deploy', 'ci', 'cd', 'pipeline', 'build',
  'artifactory', 'nexus', 'sonar', 'sonarqube', 'monitoring', 'grafana', 'prometheus', 'kibana', 'elastic',
  'logstash', 'splunk', 'datadog', 'newrelic', 'sentry', 'bugsnag', 'pagerduty', 'opsgenie', 'alerts', 'notify',
  'notification', 'email', 'webmail', 'owa', 'exchange', 'office', 'sharepoint', 'confluence', 'bamboo', 'bitbucket',
  'stash', 'svn', 'cvs', 'mercurial', 'hg', 'dev1', 'dev2', 'dev3', 'stage', 'stage1',
  'test1', 'test2', 'qa1', 'qa2', 'uat1', 'uat2', 'demo1', 'demo2', 'sandbox1', 'sandbox2',
  'internal', 'intranet', 'extranet', 'corp', 'corporate', 'legacy', 'old', 'new', 'next', 'preview'
];

const LARGE_EXTRA = [
  'accounting', 'hr', 'finance', 'legal', 'marketing', 'sales', 'operations', 'engineering', 'research', 'product',
  'design', 'ux', 'mobile', 'ios', 'android', 'desktop', 'console', 'terminal', 'shell', 'ssh',
  'rdp', 'vnc', 'telnet', 'ftp2', 'sftp', 'scp', 'nfs', 'smb', 'cifs', 'ldap',
  'kerberos', 'saml', 'oauth', 'sso', 'cas', 'radius', 'tacacs', 'diameter', 'snmp', 'ntp',
  'syslog', 'netflow', 'dhcp', 'dns1', 'dns2', 'dns3', 'ns3', 'ns4', 'mx1', 'mx2',
  'smtp1', 'smtp2', 'imap1', 'pop3', 'relay', 'mailrelay', 'antispam', 'spam', 'filter', 'gateway2',
  'fw', 'firewall', 'waf', 'ids', 'ips', 'siem', 'soc', 'noc', 'helpdesk', 'itsm',
  'cmdb', 'asset', 'inventory', 'erp', 'crm', 'hrm', 'ecommerce', 'payment', 'billing', 'invoice',
  'order', 'cart', 'checkout', 'catalog', 'product2', 'search', 'recommendation', 'analytics', 'report', 'reports',
  'data', 'datawarehouse', 'dw', 'etl', 'bi', 'olap', 'ml', 'ai', 'nlp', 'cv',
  'model', 'train', 'predict', 'infer', 'api1', 'api2', 'api3', 'apiv1', 'apiv2', 'graphql',
  'rest', 'soap', 'grpc', 'websocket', 'streaming', 'kafka', 'rabbitmq', 'activemq', 'sqs', 'sns',
  'lambda', 'function', 'serverless', 'edge', 'cdn1', 'cdn2', 'cloudfront', 'akamai', 'fastly', 'cloudflare',
  'origin', 'imgcdn', 'videocdn', 'stream', 'live', 'vod', 'media2', 'upload', 'download', 'files',
  'file', 'storage', 's3', 'blob', 'bucket', 'archive', 'backup1', 'backup2', 'dr', 'failover',
  'ha', 'lb', 'loadbalancer', 'haproxy', 'nginx', 'apache', 'tomcat', 'jetty', 'iis', 'php',
  'wordpress', 'drupal', 'joomla', 'magento', 'shopify', 'woocommerce', 'prestashop', 'opencart', 'oscommerce', 'zencart',
  'forum', 'community', 'social', 'chat', 'messaging', 'im', 'irc', 'slack', 'teams', 'zoom',
  'video', 'audio', 'image', 'photo', 'gallery', 'album', 'blog2', 'news', 'press', 'media3',
  'events', 'calendar', 'schedule', 'booking', 'reservation', 'ticket', 'tickets', 'registration', 'signup', 'register'
];

function parseNmapXml(xmlOutput) {
  const ports = [];
  const portRegex = /<port protocol="([^"]+)" portid="([^"]+)">\s*<state state="([^"]+)"[^>]*\/>\s*<service name="([^"]*)"[^>]*(?:product="([^"]*)"[^>]*)?(?:version="([^"]*)"[^>]*)?/g;
  let match;
  while ((match = portRegex.exec(xmlOutput)) !== null) {
    ports.push({
      port: parseInt(match[2]),
      protocol: match[1],
      state: match[3],
      service: match[4] || '',
      version: [match[5], match[6]].filter(Boolean).join(' ') || ''
    });
  }

  let os = '';
  const osMatch = xmlOutput.match(/<osmatch name="([^"]+)"/);
  if (osMatch) os = osMatch[1];

  let timing = '';
  const timingMatch = xmlOutput.match(/elapsed="([^"]+)"/);
  if (timingMatch) timing = `${timingMatch[1]}s`;

  return { ports, os, timing };
}

router.post('/portscan', async (req, res) => {
  try {
    const { target, portRange, scanType } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required', details: 'Provide a target IP or hostname' });

    const nmapCheck = await execTool('which', ['nmap']);
    if (nmapCheck.exitCode !== 0) {
      return res.status(503).json({
        error: 'nmap not found',
        details: 'Install nmap using: brew install nmap'
      });
    }

    const scanTypeFlag = scanType === 'syn' ? '-sS' : scanType === 'udp' ? '-sU' : '-sT';
    let portFlag;
    if (portRange === 'top100') {
      portFlag = '-F';
    } else if (portRange === 'all') {
      portFlag = '-p 1-65535';
    } else {
      portFlag = `-p ${portRange || '1-1000'}`;
    }

    const args = [scanTypeFlag, ...portFlag.split(' '), '-sV', '--open', '-oX', '-', target];
    const result = await execTool('nmap', args);

    if (result.exitCode !== 0 && !result.stdout.includes('<?xml')) {
      return res.status(500).json({ error: 'nmap execution failed', details: result.stderr });
    }

    const parsed = parseNmapXml(result.stdout);
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: 'Port scan failed', details: err.message });
  }
});

router.post('/dns', async (req, res) => {
  try {
    const { target, recordType } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required', details: 'Provide a domain or IP' });

    const types = recordType === 'ALL' ? ['A', 'AAAA', 'MX', 'NS', 'TXT', 'SOA', 'CNAME'] : [recordType || 'A'];
    const records = [];

    for (const type of types) {
      const result = await execTool('dig', ['+noall', '+answer', '+ttlid', target, type]);
      const lines = result.stdout.trim().split('\n').filter(Boolean);
      for (const line of lines) {
        if (line.startsWith(';')) continue;
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 5) {
          records.push({
            type: parts[3],
            ttl: parseInt(parts[1]) || 0,
            value: parts.slice(4).join(' ')
          });
        }
      }
    }

    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: 'DNS lookup failed', details: err.message });
  }
});

router.post('/whois', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required', details: 'Provide a domain or IP' });

    const result = await execTool('whois', [target]);
    const raw = result.stdout;

    const extract = (patterns, text) => {
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) return match[1].trim();
      }
      return null;
    };

    const parsed = {
      registrar: extract([/Registrar:\s*(.+)/i, /registrar:\s*(.+)/i], raw),
      created: extract([/Creation Date:\s*(.+)/i, /created:\s*(.+)/i, /Registered on:\s*(.+)/i], raw),
      expires: extract([/Registry Expiry Date:\s*(.+)/i, /Expiry Date:\s*(.+)/i, /Expiration Date:\s*(.+)/i], raw),
      nameservers: raw.match(/Name Server:\s*(.+)/gi)
        ? raw.match(/Name Server:\s*(.+)/gi).map(ns => ns.replace(/Name Server:\s*/i, '').trim())
        : []
    };

    res.json({ raw, parsed });
  } catch (err) {
    res.status(500).json({ error: 'WHOIS lookup failed', details: err.message });
  }
});

router.post('/subdomains', async (req, res) => {
  try {
    const { target, wordlistSize } = req.body;
    if (!target) return res.status(400).json({ error: 'Target is required', details: 'Provide a domain' });

    let wordlist = [...SMALL_WORDLIST];
    if (wordlistSize === 'medium') wordlist = [...SMALL_WORDLIST, ...MEDIUM_EXTRA];
    if (wordlistSize === 'large') wordlist = [...SMALL_WORDLIST, ...MEDIUM_EXTRA, ...LARGE_EXTRA];

    const found = [];
    const BATCH_SIZE = 20;

    for (let i = 0; i < wordlist.length; i += BATCH_SIZE) {
      const batch = wordlist.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (sub) => {
          const fqdn = `${sub}.${target}`;
          const result = await execTool('dig', ['+short', fqdn, 'A']);
          const ip = result.stdout.trim().split('\n').filter(l => /^\d+\.\d+\.\d+\.\d+$/.test(l))[0] || null;
          if (ip) {
            return { subdomain: fqdn, ip, statusCode: null };
          }
          return null;
        })
      );
      results.filter(Boolean).forEach(r => found.push(r));
    }

    res.json({ found, checked: wordlist.length, total: wordlist.length });
  } catch (err) {
    res.status(500).json({ error: 'Subdomain enumeration failed', details: err.message });
  }
});

module.exports = router;
