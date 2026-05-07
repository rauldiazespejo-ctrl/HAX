const { spawn } = require('child_process');

const ALLOWED_COMMANDS = new Set([
  'which',
  'nmap',
  'nikto',
  'dig',
  'whois',
  'arp',
  'tcpdump',
  'curl',
  'openssl',
  'python3',
  'masscan',
  'netcat',
  'john',
  'hashcat',
  'brew',
  'networksetup',
  '/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport'
]);

function execTool(command, args = [], options = {}) {
  if (!ALLOWED_COMMANDS.has(command)) {
    return Promise.resolve({ stdout: '', stderr: `Command not allowed: ${command}`, exitCode: -1 });
  }

  return new Promise((resolve) => {
    const safeArgs = Array.isArray(args) ? args.filter((arg) => typeof arg === 'string' && arg.length < 256) : [];
    const proc = spawn(command, safeArgs, { ...options, shell: false });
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

const VERSION_PROBES = {
  nmap: [['--version']],
  nikto: [['-Version'], ['-version']],
  dig: [['-v']],
  whois: [['--version'], ['-V']],
  tcpdump: [['--version'], ['-h']],
  curl: [['--version'], ['-V']],
  openssl: [['version']],
  python3: [['--version'], ['-V']],
  masscan: [['--version']],
  netcat: [['-h'], ['--help']],
  john: [['--version']],
  hashcat: [['--version']]
};

function extractVersion(output) {
  const cleaned = output
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line && !/invalid option|illegal option|unknown option/i.test(line));
  if (!cleaned) return null;
  const match = cleaned.match(/[\d]+\.[\d]+[\.\d]*/);
  return match ? match[0] : cleaned.slice(0, 80);
}

async function checkTool(toolName) {
  const whichResult = await execTool('which', [toolName]);
  const installed = whichResult.exitCode === 0;
  const path = installed ? whichResult.stdout.trim() : null;

  let version = null;
  if (installed) {
    const probes = VERSION_PROBES[toolName] || [['--version'], ['-V'], ['-v']];
    for (const args of probes) {
      const versionResult = await execTool(toolName, args);
      const versionOutput = (versionResult.stdout + versionResult.stderr).trim();
      const parsed = extractVersion(versionOutput);
      if (parsed) {
        version = parsed;
        break;
      }
    }
  }

  return { installed, path, version };
}

function isRoot() {
  return process.getuid && process.getuid() === 0;
}

module.exports = { execTool, execToolStream, checkTool, isRoot };
