const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('backend entrypoint exists and is readable', () => {
  const backendEntry = path.join(__dirname, '..', 'server.js');
  assert.equal(fs.existsSync(backendEntry), true);
  const content = fs.readFileSync(backendEntry, 'utf8');
  assert.equal(content.includes('app.get(\'/health\''), true);
});
