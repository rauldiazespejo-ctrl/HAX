const express = require('express');
const router = express.Router();
const axios = require('axios');
const cheerio = require('cheerio');
const tls = require('tls');
const dns = require('dns').promises;
const net = require('net');

const BLOCKED_HOST_PATTERNS = [/^localhost$/i, /^::1$/i];
const BLOCKED_IPV4_RANGES = [
  ['127.0.0.0', '127.255.255.255'],
  ['10.0.0.0', '10.255.255.255'],
  ['172.16.0.0', '172.31.255.255'],
  ['192.168.0.0', '192.168.255.255'],
  ['169.254.0.0', '169.254.255.255'],
  ['100.64.0.0', '100.127.255.255']
];

function ipToLong(ip) {
  return ip
    .split('.')
    .map((value) => Number.parseInt(value, 10))
    .reduce((acc, octet) => (acc << 8) + octet, 0) >>> 0;
}

function isPrivateIp(ip) {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) {
    const longIp = ipToLong(ip);
    return BLOCKED_IPV4_RANGES.some(([start, end]) => {
      const startLong = ipToLong(start);
      const endLong = ipToLong(end);
      return longIp >= startLong && longIp <= endLong;
    });
  }

  if (ipVersion === 6) {
    const normalized = ip.toLowerCase();
    return normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80');
  }

  return false;
}

async function isAllowedHostname(hostname) {
  if (!hostname) return false;
  if (BLOCKED_HOST_PATTERNS.some((pattern) => pattern.test(hostname))) return false;

  if (net.isIP(hostname)) {
    return !isPrivateIp(hostname);
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses.length) return false;
    return addresses.every((address) => !isPrivateIp(address.address));
  } catch {
    return false;
  }
}

async function isAllowedTarget(urlString) {
  try {
    const parsed = new URL(urlString);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    return isAllowedHostname(parsed.hostname);
  } catch {
    return false;
  }
}

const DIRBUST_WORDLIST = [
  'index', 'admin', 'login', 'api', 'wp-admin', '.env', 'config', 'backup',
  'dashboard', 'portal', 'panel', 'console', 'manager', 'management',
  'phpmyadmin', 'phpinfo.php', 'info.php', 'test.php', 'shell.php',
  'upload', 'uploads', 'files', 'file', 'images', 'img', 'assets',
  'static', 'media', 'downloads', 'download', 'docs', 'documentation',
  'readme', 'README', 'changelog', 'CHANGELOG', 'license', 'LICENSE',
  'robots.txt', 'sitemap.xml', 'sitemap', '.git', '.git/HEAD', '.svn',
  '.htaccess', '.htpasswd', 'web.config', 'crossdomain.xml', 'clientaccesspolicy.xml',
  'wp-content', 'wp-includes', 'wp-login.php', 'wp-config.php',
  'administrator', 'user', 'users', 'account', 'accounts', 'profile',
  'register', 'signup', 'logout', 'auth', 'oauth', 'sso',
  'api/v1', 'api/v2', 'api/v3', 'graphql', 'rest', 'soap', 'rpc',
  'health', 'status', 'ping', 'metrics', 'monitoring', 'logs',
  'debug', 'trace', 'error', 'errors', '.DS_Store', 'thumbs.db',
  'backup.sql', 'backup.zip', 'backup.tar.gz', 'dump.sql', 'database.sql',
  'db.sql', 'data.sql', 'export.sql', 'old', 'new', 'tmp', 'temp',
  'cache', 'cgi-bin', 'scripts', 'script', 'js', 'css', 'vendor',
  'node_modules', 'bower_components', 'composer.json', 'package.json',
  'Dockerfile', 'docker-compose.yml', '.dockerignore', 'Makefile',
  'Gruntfile.js', 'Gulpfile.js', 'webpack.config.js', '.babelrc',
  'server', 'app', 'application', 'web', 'site', 'www',
  'secret', 'secrets', 'private', 'internal', 'hidden',
  'token', 'tokens', 'key', 'keys', 'cert', 'certs', 'ssl',
  'mail', 'email', 'smtp', 'pop3', 'imap', 'webmail',
  'ftp', 'sftp', 'ssh', 'rdp', 'vnc', 'telnet',
  'mysql', 'postgres', 'redis', 'mongo', 'elasticsearch', 'memcached',
  'jenkins', 'gitlab', 'jira', 'confluence', 'wiki', 'git',
  'sonar', 'nexus', 'artifactory', 'registry', 'vault',
  'grafana', 'kibana', 'prometheus', 'zipkin', 'jaeger',
  'swagger', 'swagger-ui', 'api-docs', 'openapi', 'redoc',
  'actuator', 'actuator/health', 'actuator/env', 'actuator/metrics',
  'trace', 'heapdump', 'threaddump', 'env', 'env.js', 'config.js',
  'settings.js', 'settings.php', 'config.php', 'database.php', 'db.php',
  'connect.php', 'connection.php', 'setup.php', 'install.php', 'installer',
  'upgrade.php', 'update.php', 'patch.php', 'migrate.php', 'migration',
  'cron', 'cron.php', 'cronjob', 'scheduler', 'queue', 'worker',
  'hooks', 'webhook', 'webhooks', 'callback', 'notify', 'notification',
  'search', 'query', 'browse', 'catalog', 'products', 'shop', 'store',
  'cart', 'checkout', 'payment', 'billing', 'invoice', 'order', 'orders',
  'report', 'reports', 'analytics', 'statistics', 'stats', 'metrics2',
  'survey', 'form', 'forms', 'contact', 'feedback', 'support', 'help',
  'faq', 'forum', 'community', 'blog', 'news', 'press', 'events',
  'gallery', 'photo', 'photos', 'video', 'videos', 'audio',
  'about', 'terms', 'privacy', 'legal', 'compliance', 'security'
];

const SECURITY_HEADERS = [
  { name: 'X-Frame-Options', recommendation: 'Set to DENY or SAMEORIGIN to prevent clickjacking' },
  { name: 'Content-Security-Policy', recommendation: 'Define a strict CSP to prevent XSS and injection attacks' },
  { name: 'X-XSS-Protection', recommendation: 'Set to 1; mode=block to enable XSS filtering' },
  { name: 'X-Content-Type-Options', recommendation: 'Set to nosniff to prevent MIME type sniffing' },
  { name: 'Strict-Transport-Security', recommendation: 'Set with max-age=31536000; includeSubDomains to enforce HTTPS' },
  { name: 'Referrer-Policy', recommendation: 'Set to strict-origin-when-cross-origin or no-referrer' },
  { name: 'Permissions-Policy', recommendation: 'Restrict access to browser features (camera, microphone, geolocation)' }
];

router.post('/analyze', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required', details: 'Provide a valid URL' });
    if (!(await isAllowedTarget(url))) return res.status(400).json({ error: 'Target not allowed', details: 'Use a valid public HTTP/HTTPS target' });

    const startTime = Date.now();
    const response = await axios.get(url, {
      timeout: 10000,
      validateStatus: () => true,
      maxRedirects: 5
    });
    const responseTime = Date.now() - startTime;

    const headers = response.headers;

    const securityHeaders = SECURITY_HEADERS.map(({ name, recommendation }) => {
      const headerName = name.toLowerCase();
      const value = headers[headerName] || null;
      let status = 'fail';
      if (value) {
        status = 'pass';
        if (name === 'X-XSS-Protection' && value === '0') status = 'warning';
        if (name === 'Strict-Transport-Security' && !value.includes('max-age')) status = 'warning';
      }
      return { name, value, present: !!value, status, recommendation };
    });

    const cookies = [];
    const setCookie = headers['set-cookie'];
    if (setCookie) {
      const cookieArray = Array.isArray(setCookie) ? setCookie : [setCookie];
      cookieArray.forEach(cookie => {
        const parts = cookie.split(';').map(p => p.trim());
        const [nameValue] = parts;
        const [cookieName, cookieValue] = nameValue.split('=');
        cookies.push({
          name: cookieName,
          value: cookieValue,
          httpOnly: parts.some(p => p.toLowerCase() === 'httponly'),
          secure: parts.some(p => p.toLowerCase() === 'secure'),
          sameSite: parts.find(p => p.toLowerCase().startsWith('samesite'))?.split('=')[1] || null
        });
      });
    }

    res.json({
      statusCode: response.status,
      headers,
      securityHeaders,
      cookies,
      responseTime,
      serverInfo: headers['server'] || null
    });
  } catch (err) {
    res.status(500).json({ error: 'Analysis failed', details: err.message });
  }
});

router.post('/dirbust', async (req, res) => {
  try {
    const { url, wordlistSize, extensions, concurrency } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required', details: 'Provide a valid URL' });
    if (!(await isAllowedTarget(url))) return res.status(400).json({ error: 'Target not allowed', details: 'Use a valid public HTTP/HTTPS target' });

    const baseUrl = url.replace(/\/$/, '');
    const exts = Array.isArray(extensions) && extensions.length ? extensions : [''];
    const limit = Math.min(Math.max(concurrency || 10, 1), 25);
    const selectedWordlist = wordlistSize === 'large' ? DIRBUST_WORDLIST : wordlistSize === 'medium' ? DIRBUST_WORDLIST.slice(0, 160) : DIRBUST_WORDLIST.slice(0, 80);

    const paths = [];
    selectedWordlist.forEach(word => {
      exts.forEach(ext => {
        paths.push(ext ? `${word}.${ext}` : word);
      });
    });

    const found = [];
    for (let i = 0; i < paths.length; i += limit) {
      const batch = paths.slice(i, i + limit);
      const results = await Promise.all(
        batch.map(async (path) => {
          try {
            const targetUrl = `${baseUrl}/${path}`;
            const response = await axios.head(targetUrl, {
              timeout: 5000,
              validateStatus: () => true,
              maxRedirects: 0
            });
            if (response.status < 400 || response.status === 401 || response.status === 403) {
              return {
                path: `/${path}`,
                statusCode: response.status,
                size: parseInt(response.headers['content-length']) || null
              };
            }
            return null;
          } catch {
            return null;
          }
        })
      );
      results.filter(Boolean).forEach(r => found.push(r));
    }

    res.json({ found, checked: paths.length });
  } catch (err) {
    res.status(500).json({ error: 'Directory busting failed', details: err.message });
  }
});

router.post('/sqli', async (req, res) => {
  try {
    const { url, params } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required', details: 'Provide a valid URL' });
    if (!(await isAllowedTarget(url))) return res.status(400).json({ error: 'Target not allowed', details: 'Use a valid public HTTP/HTTPS target' });

    const payloads = ["'", "''", "1 OR 1=1", "1' OR '1'='1", "1; DROP TABLE test--", "1 UNION SELECT null--", "admin'--"];
    const errorPatterns = [
      /SQL syntax/i, /mysql_fetch/i, /ORA-\d+/i, /PostgreSQL.*ERROR/i,
      /Warning.*mysql/i, /SQLite\/JDBCDriver/i, /SQLite.Exception/i,
      /System\.Data\.SQLite/i, /ODBC.*Driver/i, /syntax error.*sql/i,
      /unclosed quotation mark/i, /you have an error in your sql syntax/i,
      /supplied argument is not a valid MySQL/i
    ];

    const testParams = params && params.length ? params : ['id', 'q', 'search', 'query', 'page'];
    const findings = [];

    for (const param of testParams) {
      for (const payload of payloads) {
        try {
          const testUrl = new URL(url);
          testUrl.searchParams.set(param, payload);
          const response = await axios.get(testUrl.toString(), {
            timeout: 5000,
            validateStatus: () => true
          });
          const body = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
          for (const pattern of errorPatterns) {
            if (pattern.test(body)) {
              const match = body.match(pattern);
              findings.push({
                param,
                payload,
                error: pattern.toString(),
                evidence: match ? match[0] : ''
              });
              break;
            }
          }
        } catch {
          continue;
        }
      }
    }

    res.json({ vulnerable: findings.length > 0, findings });
  } catch (err) {
    res.status(500).json({ error: 'SQLi test failed', details: err.message });
  }
});

router.post('/xss', async (req, res) => {
  try {
    const { url, params } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required', details: 'Provide a valid URL' });
    if (!(await isAllowedTarget(url))) return res.status(400).json({ error: 'Target not allowed', details: 'Use a valid public HTTP/HTTPS target' });

    const payloads = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '"><script>alert(1)</script>',
      "javascript:alert(1)"
    ];

    const testParams = params && params.length ? params : ['q', 'search', 'query', 'input', 'name', 'term'];
    const findings = [];

    for (const param of testParams) {
      for (const payload of payloads) {
        try {
          const testUrl = new URL(url);
          testUrl.searchParams.set(param, payload);
          const response = await axios.get(testUrl.toString(), {
            timeout: 5000,
            validateStatus: () => true
          });
          const body = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
          const reflected = body.includes(payload);
          if (reflected) {
            findings.push({ param, payload, reflected });
          }
        } catch {
          continue;
        }
      }
    }

    res.json({ vulnerable: findings.length > 0, findings });
  } catch (err) {
    res.status(500).json({ error: 'XSS test failed', details: err.message });
  }
});

router.post('/ssl', async (req, res) => {
  try {
    const { hostname } = req.body;
    if (!hostname) return res.status(400).json({ error: 'Hostname is required', details: 'Provide a domain name' });
    if (!(await isAllowedHostname(hostname))) {
      return res.status(400).json({ error: 'Target not allowed', details: 'Private or loopback hostnames are blocked' });
    }

    const result = await new Promise((resolve, reject) => {
      const socket = tls.connect(443, hostname, { servername: hostname, rejectUnauthorized: false }, () => {
        try {
          const cert = socket.getPeerCertificate(true);
          const protocol = socket.getProtocol();
          const cipher = socket.getCipher();
          socket.destroy();
          resolve({ cert, protocol, cipher, authorized: socket.authorized });
        } catch (e) {
          socket.destroy();
          reject(e);
        }
      });
      socket.on('error', reject);
      socket.setTimeout(10000, () => {
        socket.destroy();
        reject(new Error('Connection timed out'));
      });
    });

    const cert = result.cert;
    const validFrom = cert.valid_from ? new Date(cert.valid_from) : null;
    const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
    const now = new Date();
    const daysUntilExpiry = validTo ? Math.floor((validTo - now) / (1000 * 60 * 60 * 24)) : null;
    const selfSigned = cert.issuer && cert.subject && JSON.stringify(cert.issuer) === JSON.stringify(cert.subject);

    let grade = 'F';
    if (!selfSigned && daysUntilExpiry > 0) {
      if (daysUntilExpiry > 60 && result.protocol === 'TLSv1.3') grade = 'A+';
      else if (daysUntilExpiry > 30 && ['TLSv1.2', 'TLSv1.3'].includes(result.protocol)) grade = 'A';
      else grade = 'B';
    }

    res.json({
      valid: result.authorized,
      subject: cert.subject,
      issuer: cert.issuer,
      validFrom: validFrom ? validFrom.toISOString() : null,
      validTo: validTo ? validTo.toISOString() : null,
      daysUntilExpiry,
      protocol: result.protocol,
      cipher: result.cipher,
      selfSigned,
      grade
    });
  } catch (err) {
    res.status(500).json({ error: 'SSL check failed', details: err.message });
  }
});

router.post('/spider', async (req, res) => {
  try {
    const { url, depth } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required', details: 'Provide a valid URL' });
    if (!(await isAllowedTarget(url))) return res.status(400).json({ error: 'Target not allowed', details: 'Use a valid public HTTP/HTTPS target' });

    const maxDepth = Math.min(depth || 2, 3);
    const visited = new Set();
    const links = [];
    const baseOrigin = new URL(url).origin;

    async function crawl(targetUrl, currentDepth) {
      if (currentDepth > maxDepth || visited.has(targetUrl)) return;
      visited.add(targetUrl);

      try {
        const startTime = Date.now();
        const response = await axios.get(targetUrl, {
          timeout: 8000,
          validateStatus: () => true,
          maxRedirects: 3
        });

        const $ = cheerio.load(typeof response.data === 'string' ? response.data : '');
        const title = $('title').first().text().trim() || null;

        links.push({ url: targetUrl, depth: currentDepth, statusCode: response.status, title });

        if (currentDepth < maxDepth && response.status === 200) {
          const hrefs = [];
          $('a[href]').each((_, el) => {
            hrefs.push($(el).attr('href'));
          });

          for (const href of hrefs) {
            try {
              const resolved = new URL(href, targetUrl);
              if (resolved.origin === baseOrigin && !visited.has(resolved.href)) {
                await crawl(resolved.href, currentDepth + 1);
              }
            } catch {
              continue;
            }
          }
        }
      } catch {
        links.push({ url: targetUrl, depth: currentDepth, statusCode: null, title: null });
      }
    }

    await crawl(url, 0);

    res.json({ links, totalPages: links.length });
  } catch (err) {
    res.status(500).json({ error: 'Spider failed', details: err.message });
  }
});

module.exports = router;
