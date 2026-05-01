const { spawn } = require('child_process');

function execTool(command, args = [], options = {}) {
  return new Promise((resolve) => {
    const proc = spawn(command, args, { ...options, shell: false });
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (exitCode) => {
      resolve({ stdout, stderr, exitCode });
    });

    proc.on('error', (err) => {
      resolve({ stdout, stderr: err.message, exitCode: -1 });
    });
  });
}

function execToolStream(command, args = [], onData, onEnd, onError, options = {}) {
  const proc = spawn(command, args, { ...options, shell: false });
  let buffer = '';

  proc.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.forEach((line) => { if (line) onData(line); });
  });

  proc.stderr.on('data', (data) => {
    if (onError) onError(data.toString());
  });

  proc.on('close', (exitCode) => {
    if (buffer) onData(buffer);
    if (onEnd) onEnd(exitCode);
  });

  proc.on('error', (err) => {
    if (onError) onError(err.message);
    if (onEnd) onEnd(-1);
  });

  return proc;
}

async function checkTool(toolName) {
  const whichResult = await execTool('which', [toolName]);
  const installed = whichResult.exitCode === 0;
  const path = installed ? whichResult.stdout.trim() : null;

  let version = null;
  if (installed) {
    let versionResult = await execTool(toolName, ['--version']);
    if (versionResult.exitCode !== 0) {
      versionResult = await execTool(toolName, ['-V']);
    }
    const versionOutput = (versionResult.stdout + versionResult.stderr).trim();
    const match = versionOutput.match(/[\d]+\.[\d]+[\.\d]*/);
    version = match ? match[0] : versionOutput.split('\n')[0].slice(0, 50) || null;
  }

  return { installed, path, version };
}

function isRoot() {
  return process.getuid && process.getuid() === 0;
}

module.exports = { execTool, execToolStream, checkTool, isRoot };
