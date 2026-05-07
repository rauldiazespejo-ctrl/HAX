#!/usr/bin/env node
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '..', 'release', 'mac-arm64', 'HAX.app');
const appBinaryPath = path.join(appPath, 'Contents', 'MacOS', 'HAX');
const healthUrl = 'http://127.0.0.1:3001/health';
const timeoutMs = 45000;

function run(command, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, { stdio: 'ignore' });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} failed with code ${code}`));
    });
  });
}

async function waitForHealth() {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(healthUrl);
      if (response.ok) {
        const body = await response.json();
        if (body && body.ok === true) return;
      }
    } catch {
      // Keep polling until timeout.
    }
    await new Promise((resolve) => setTimeout(resolve, 750));
  }
  throw new Error('Timed out waiting for packaged app backend health endpoint');
}

function isAppProcessRunning() {
  return new Promise((resolve) => {
    const proc = spawn('pgrep', ['-f', appBinaryPath], { stdio: 'ignore' });
    proc.on('close', (code) => resolve(code === 0));
    proc.on('error', () => resolve(false));
  });
}

async function quitApp() {
  try {
    await run('osascript', ['-e', 'tell application "HAX" to quit']);
  } catch {
    // Best-effort cleanup.
  }
}

async function main() {
  if (!fs.existsSync(appPath)) {
    throw new Error(`Packaged app not found at ${appPath}`);
  }

  if (!fs.existsSync(appBinaryPath)) {
    throw new Error(`Packaged app binary not found at ${appBinaryPath}`);
  }

  await run('open', ['-a', appPath]);
  await new Promise((resolve) => setTimeout(resolve, 2500));

  const processRunning = await isAppProcessRunning();
  if (!processRunning) {
    throw new Error('Packaged app did not stay running; launch HAX.app manually and check macOS security prompt/quarantine')
  }

  await waitForHealth();
  console.log('packaged-smoke: backend health check passed');
  await quitApp();
}

main().catch(async (error) => {
  console.error(`packaged-smoke: ${error.message}`);
  await quitApp();
  process.exit(1);
});
