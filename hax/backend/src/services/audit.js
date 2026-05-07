const fs = require('fs');
const path = require('path');
const { createHash, createHmac } = require('crypto');

const LOG_DIR = path.join(__dirname, '../../logs');
const LOG_FILE = path.join(LOG_DIR, 'audit.log');

function writeAudit(event, details = {}) {
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    const entry = {
      ts: new Date().toISOString(),
      event,
      ...details
    };
    fs.appendFileSync(LOG_FILE, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch (error) {
    console.error(`audit-log-failed: ${error.message}`);
  }
}

function classifySeverity(event) {
  if (event === 'rate-limit-block') return 'high';
  if (event === 'integration-action') return 'medium';
  if (event === 'api-request') return 'low';
  return 'info';
}

function readAuditEntries() {
  if (!fs.existsSync(LOG_FILE)) return [];
  const lines = fs
    .readFileSync(LOG_FILE, 'utf8')
    .split('\n')
    .filter(Boolean);

  return lines
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .map((entry) => ({
      ...entry,
      severity: classifySeverity(entry.event)
    }));
}

function readAuditSummary(limit = 100) {
  try {
    const entries = readAuditEntries();
    if (!entries.length) {
      return { totalEvents: 0, byEvent: {}, recent: [] };
    }

    const byEvent = {};
    for (const entry of entries) {
      byEvent[entry.event] = (byEvent[entry.event] || 0) + 1;
    }

    return {
      totalEvents: entries.length,
      byEvent,
      recent: entries.slice(-limit)
    };
  } catch (error) {
    return {
      totalEvents: 0,
      byEvent: {},
      recent: [],
      error: error.message
    };
  }
}

function exportAuditEvidence({ event, severity, limit = 500 } = {}) {
  const filtered = readAuditEntries().filter((entry) => {
    const eventMatch = event ? entry.event === event : true;
    const severityMatch = severity ? entry.severity === severity : true;
    return eventMatch && severityMatch;
  });

  const selected = filtered.slice(-Math.min(Math.max(limit, 10), 5000));
  const ndjson = selected.map((entry) => JSON.stringify(entry)).join('\n');
  const sha256 = createHash('sha256').update(ndjson).digest('hex');
  const hmacKey = process.env.HAX_EVIDENCE_HMAC_KEY || '';
  const hmacSha256 = hmacKey ? createHmac('sha256', hmacKey).update(ndjson).digest('hex') : null;
  return { count: selected.length, ndjson, sha256, hmacSha256 };
}

function verifyAuditEvidence({ ndjson = '', sha256, hmacSha256 } = {}) {
  const expectedSha256 = createHash('sha256').update(ndjson).digest('hex');
  const sha256Valid = Boolean(sha256) && sha256 === expectedSha256;

  const hmacKey = process.env.HAX_EVIDENCE_HMAC_KEY || '';
  let expectedHmacSha256 = null;
  let hmacValid = null;

  if (hmacKey) {
    expectedHmacSha256 = createHmac('sha256', hmacKey).update(ndjson).digest('hex');
    hmacValid = Boolean(hmacSha256) && hmacSha256 === expectedHmacSha256;
  }

  return {
    sha256Valid,
    hmacValid,
    expectedSha256,
    expectedHmacSha256
  };
}

module.exports = { writeAudit, readAuditSummary, exportAuditEvidence, verifyAuditEvidence };
