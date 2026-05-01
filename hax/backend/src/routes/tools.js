const express = require('express');
const router = express.Router();
const { checkTool } = require('../services/executor');

const TOOLS = [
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

router.get('/check', async (req, res) => {
  try {
    const results = await Promise.all(
      TOOLS.map(async ({ name, installCmd }) => {
        const { installed, path, version } = await checkTool(name);
        return { name, installed, path, version, installCmd };
      })
    );

    res.json({ tools: results });
  } catch (err) {
    res.status(500).json({ error: 'Tool check failed', details: err.message });
  }
});

module.exports = router;
