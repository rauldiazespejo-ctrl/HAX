const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');

const BASE_URL = 'http://127.0.0.1:3101';
const API_TOKEN = 'test-suite-token';
let backendProc;

function request(path, options = {}) {
  const headers = {
    'content-type': 'application/json',
    'x-hax-token': API_TOKEN,
    ...(options.headers || {})
  };
  return fetch(`${BASE_URL}${path}`, { ...options, headers });
}

async function waitForHealth(timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/health`);
      if (response.ok) return;
    } catch {
      // Retry until timeout.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('Backend did not become healthy in time');
}

test.before(async () => {
  backendProc = spawn('node', ['server.js'], {
    cwd: `${__dirname}/..`,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '3101',
      HAX_API_TOKEN: API_TOKEN,
      HAX_EVIDENCE_HMAC_KEY: 'test-hmac-secret'
    },
    stdio: 'ignore'
  });
  await waitForHealth();
});

test.after(() => {
  if (backendProc) backendProc.kill();
});

test('api rejects protected endpoint without token', async () => {
  const response = await fetch(`${BASE_URL}/api/tools/check`);
  assert.equal(response.status, 401);
});

test('tools check returns array contract', async () => {
  const response = await request('/api/tools/check');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(Array.isArray(body.tools));
});

test('tools update dry-run returns command contract', async () => {
  const response = await request('/api/tools/update', {
    method: 'POST',
    body: JSON.stringify({ name: 'nmap', dryRun: true })
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(typeof body.command, 'string');
  assert.equal(body.tool, 'nmap');
});

test('web analyze validates target', async () => {
  const response = await request('/api/web/analyze', {
    method: 'POST',
    body: JSON.stringify({ url: 'http://127.0.0.1/' })
  });
  assert.equal(response.status, 400);
});

test('network interfaces endpoint contract', async () => {
  const response = await request('/api/network/interfaces');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(Array.isArray(body.interfaces));
});

test('meta capabilities endpoint contract', async () => {
  const response = await request('/api/meta/capabilities');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(Array.isArray(body.capabilities));
});

test('meta audit summary endpoint contract', async () => {
  const response = await request('/api/meta/audit-summary?limit=20');
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(typeof body.totalEvents, 'number');
  assert.equal(typeof body.byEvent, 'object');
  assert.ok(Array.isArray(body.recent));
});

test('meta audit export includes integrity hash header', async () => {
  const response = await request('/api/meta/audit-export?limit=20');
  assert.equal(response.status, 200);
  const hash = response.headers.get('x-hax-evidence-sha256');
  const hmac = response.headers.get('x-hax-evidence-hmac-sha256');
  assert.equal(typeof hash, 'string');
  assert.ok(hash && hash.length === 64);
  assert.equal(typeof hmac, 'string');
  assert.ok(hmac && hmac.length === 64);
});

test('meta audit verify validates exported evidence', async () => {
  const exportResponse = await request('/api/meta/audit-export?limit=20');
  assert.equal(exportResponse.status, 200);
  const ndjson = await exportResponse.text();
  const sha256 = exportResponse.headers.get('x-hax-evidence-sha256');
  const hmacSha256 = exportResponse.headers.get('x-hax-evidence-hmac-sha256');

  const verifyResponse = await request('/api/meta/audit-verify', {
    method: 'POST',
    body: JSON.stringify({ ndjson, sha256, hmacSha256 })
  });
  assert.equal(verifyResponse.status, 200);
  const verifyBody = await verifyResponse.json();
  assert.equal(verifyBody.valid, true);
  assert.equal(verifyBody.sha256Valid, true);
});
