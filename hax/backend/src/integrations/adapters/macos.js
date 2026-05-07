const { checkTool, execTool } = require('../../services/executor');

const TOOL_CATALOG = [
  { name: 'nmap', installCmd: 'brew install nmap' },
  { name: 'nikto', installCmd: 'brew install nikto' },
  { name: 'dig', installCmd: 'brew install bind' },
  { name: 'whois', installCmd: 'brew install whois' },
  { name: 'tcpdump', installCmd: 'brew install tcpdump' },
  { name: 'curl', installCmd: 'brew install curl' },
  { name: 'openssl', installCmd: 'brew install openssl' },
  { name: 'python3', installCmd: 'brew install python3' },
  { name: 'masscan', installCmd: 'brew install masscan' },
  { name: 'netcat', installCmd: 'brew install netcat' },
  { name: 'john', installCmd: 'brew install john' },
  { name: 'hashcat', installCmd: 'brew install hashcat' }
];

async function checkTools({ toolName }) {
  const list = toolName ? TOOL_CATALOG.filter((tool) => tool.name === toolName) : TOOL_CATALOG;
  const tools = await Promise.all(
    list.map(async ({ name, installCmd }) => {
      const { installed, path, version } = await checkTool(name);
      return { name, installed, path, version, installCmd };
    })
  );
  return { tools };
}

async function preflightTool({ name }) {
  return checkTool(name);
}

async function runTool({ command, args }) {
  return execTool(command, args);
}

async function updateTool({ name, dryRun = false }) {
  const tool = TOOL_CATALOG.find((item) => item.name === name);
  if (!tool) {
    throw new Error(`Unsupported tool: ${name}`);
  }

  const preflight = await checkTool(name);
  const brewArgs = preflight.installed ? ['upgrade', tool.name] : ['install', tool.name];

  if (dryRun) {
    return {
      tool: name,
      action: preflight.installed ? 'upgrade' : 'install',
      command: `brew ${brewArgs.join(' ')}`
    };
  }

  const result = await execTool('brew', brewArgs);
  const postCheck = await checkTool(name);

  return {
    tool: name,
    action: preflight.installed ? 'upgrade' : 'install',
    command: `brew ${brewArgs.join(' ')}`,
    exitCode: result.exitCode,
    stdout: result.stdout,
    stderr: result.stderr,
    installed: postCheck.installed,
    version: postCheck.version
  };
}

module.exports = {
  id: 'macos-core',
  platform: 'darwin',
  actions: {
    checkTools,
    preflightTool,
    runTool,
    updateTool
  }
};
