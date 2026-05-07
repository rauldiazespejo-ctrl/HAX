#!/usr/bin/env node
const { spawn, execSync } = require('node:child_process');

function killPort(port) {
  try {
    const output = execSync(`lsof -ti tcp:${port}`).toString().trim();
    if (!output) return;
    output
      .split('\n')
      .filter(Boolean)
      .forEach((pid) => {
        try {
          process.kill(Number(pid));
        } catch {
          // Ignore if already gone.
        }
      });
  } catch {
    // No process on port.
  }
}

killPort(3001);

const proc = spawn('npm', ['run', 'start'], {
  stdio: 'inherit',
  shell: true
});

proc.on('exit', (code) => process.exit(code ?? 0));
