const express = require('express');
const router = express.Router();
const { integrationManager } = require('../integrations');
const { readAuditSummary, exportAuditEvidence, verifyAuditEvidence } = require('../services/audit');

router.get('/capabilities', (_, res) => {
  res.json({
    capabilities: integrationManager.capabilities()
  });
});

router.get('/audit-summary', (req, res) => {
  const limitRaw = Number.parseInt(String(req.query.limit || '100'), 10);
  const limit = Number.isNaN(limitRaw) ? 100 : Math.min(Math.max(limitRaw, 10), 500);
  res.json(readAuditSummary(limit));
});

router.get('/audit-export', (req, res) => {
  const limitRaw = Number.parseInt(String(req.query.limit || '500'), 10);
  const limit = Number.isNaN(limitRaw) ? 500 : Math.min(Math.max(limitRaw, 10), 5000);
  const event = typeof req.query.event === 'string' ? req.query.event : undefined;
  const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined;

  const { count, ndjson, sha256, hmacSha256 } = exportAuditEvidence({ event, severity, limit });

  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('x-hax-evidence-sha256', sha256);
  if (hmacSha256) {
    res.setHeader('x-hax-evidence-hmac-sha256', hmacSha256);
  }
  res.setHeader('x-hax-evidence-count', String(count));
  res.send(ndjson);
});

router.post('/audit-verify', (req, res) => {
  const { ndjson, sha256, hmacSha256 } = req.body || {};
  if (typeof ndjson !== 'string' || typeof sha256 !== 'string') {
    res.status(400).json({
      error: 'Invalid payload',
      details: 'ndjson and sha256 are required'
    });
    return;
  }

  const verification = verifyAuditEvidence({ ndjson, sha256, hmacSha256 });
  res.json({
    valid: verification.sha256Valid && (verification.hmacValid === null || verification.hmacValid),
    ...verification
  });
});

module.exports = router;
