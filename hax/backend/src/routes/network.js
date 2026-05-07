const express = require('express');
const router = express.Router();
const { execTool, isRoot } = require('../services/executor');

function isSafeRange(range) {
  return typeof range === 'string' && /^[a-zA-Z0-9\.\-\/:]+$/.test(range);
}

router.get('/interfaces', async (req, res) => {
  try {
    const result = await execTool('networksetup', ['-listallhardwareports']);
    const output = result.stdout;
    const interfaces = [];

    const blocks = output.split('\n\n').filter(Boolean);
    for (const block of blocks) {
      const typeMatch = block.match(/Hardware Port:\s*(.+)/);
      const deviceMatch = block.match(/Device:\s*(.+)/);
      const macMatch = block.match(/Ethernet Address:\s*(.+)/);

      if (deviceMatch) {
        interfaces.push({
          name: deviceMatch[1].trim(),
          type: typeMatch ? typeMatch[1].trim() : 'Unknown',
          mac: macMatch ? macMatch[1].trim() : null
        });
      }
    }

    res.json({ interfaces });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list interfaces', details: err.message });
  }
});

router.post('/discover', async (req, res) => {
  try {
    const { range, interface: iface } = req.body;
    if (!range) return res.status(400).json({ error: 'Range is required', details: 'Provide a network range like 192.168.1.0/24' });
    if (!isSafeRange(range)) return res.status(400).json({ error: 'Invalid range format', details: 'Use safe CIDR or hostname values' });

    const nmapCheck = await execTool('which', ['nmap']);
    if (nmapCheck.exitCode !== 0) {
      return res.status(503).json({ error: 'nmap not found', details: 'Install nmap using: brew install nmap' });
    }

    const args = ['-sn', range];
    if (iface) args.push('-e', iface);

    const result = await execTool('nmap', args);
    const output = result.stdout;
    const hosts = [];

    const hostBlocks = output.split('Nmap scan report for').filter((_, i) => i > 0);
    for (const block of hostBlocks) {
      const lines = block.trim().split('\n');
      const firstLine = lines[0].trim();
      const hostnameMatch = firstLine.match(/^(.+?)\s+\(([^)]+)\)/);
      const ipOnly = firstLine.match(/^(\d+\.\d+\.\d+\.\d+)/);

      let hostname = null;
      let ip = null;

      if (hostnameMatch) {
        hostname = hostnameMatch[1].trim();
        ip = hostnameMatch[2].trim();
      } else if (ipOnly) {
        ip = ipOnly[1];
      }

      const macMatch = block.match(/MAC Address:\s*([A-F0-9:]+)\s*(?:\(([^)]+)\))?/i);
      const latencyMatch = block.match(/Host is up \(([^)]+)\)/);

      hosts.push({
        ip,
        mac: macMatch ? macMatch[1] : null,
        hostname,
        vendor: macMatch && macMatch[2] ? macMatch[2] : null,
        latency: latencyMatch ? latencyMatch[1] : null
      });
    }

    res.json({ hosts, total: hosts.length });
  } catch (err) {
    res.status(500).json({ error: 'Host discovery failed', details: err.message });
  }
});

router.post('/wifi', async (req, res) => {
  try {
    const airportPath = '/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport';
    const result = await execTool(airportPath, ['-s']);

    if (result.exitCode !== 0) {
      return res.status(503).json({ error: 'airport command failed', details: result.stderr });
    }

    const lines = result.stdout.split('\n').filter(Boolean);
    const networks = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(/^\s*(.+?)\s{2,}([0-9A-Fa-f:]{17})\s+(-\d+)\s+(\d+,\d+|\d+)\s+(\w+)\s+(\w+)\s+(.+)$/);
      if (match) {
        networks.push({
          ssid: match[1].trim(),
          bssid: match[2].trim(),
          rssi: parseInt(match[3]),
          channel: match[4].trim(),
          ht: match[5].trim(),
          cc: match[6].trim(),
          security: match[7].trim()
        });
      }
    }

    res.json({ networks });
  } catch (err) {
    res.status(500).json({ error: 'WiFi scan failed', details: err.message });
  }
});

router.post('/capture', async (req, res) => {
  try {
    const { interface: iface, filter, duration } = req.body;
    if (!iface) return res.status(400).json({ error: 'Interface is required', details: 'Provide a network interface name' });

    if (!isRoot()) {
      return res.status(403).json({
        error: 'Root privileges required',
        details: 'tcpdump requires root access. Run the backend with sudo or grant tcpdump elevated permissions with: sudo chmod u+s $(which tcpdump)'
      });
    }

    const tcpdumpCheck = await execTool('which', ['tcpdump']);
    if (tcpdumpCheck.exitCode !== 0) {
      return res.status(503).json({ error: 'tcpdump not found', details: 'Install tcpdump using: brew install tcpdump' });
    }

    const args = ['-i', iface, '-c', '1000', '-nn'];
    if (filter) {
      if (!/^[a-zA-Z0-9\s\.\-:()/]+$/.test(filter)) {
        return res.status(400).json({ error: 'Invalid filter', details: 'Filter includes unsupported characters' });
      }
      args.push(filter);
    }

    const timeout = Math.min(Math.max(duration || 10, 5), 60) * 1000;

    const result = await Promise.race([
      execTool('tcpdump', args),
      new Promise((resolve) => setTimeout(() => resolve({ stdout: '', stderr: 'Timeout', exitCode: 1 }), timeout))
    ]);

    const lines = (result.stdout + result.stderr).split('\n').filter(Boolean);
    const packetLines = lines.filter(l => !l.startsWith('tcpdump') && !l.includes('captured') && l.trim());
    const summaryLine = lines.find(l => l.includes('captured'));

    res.json({
      packetCount: packetLines.length,
      summary: summaryLine || null,
      raw: lines.join('\n')
    });
  } catch (err) {
    res.status(500).json({ error: 'Packet capture failed', details: err.message });
  }
});

router.post('/arp', async (req, res) => {
  try {
    const { range } = req.body;

    const arpResult = await execTool('arp', ['-a']);
    const hosts = [];

    const lines = arpResult.stdout.split('\n').filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^(\S+)\s+\((\d+\.\d+\.\d+\.\d+)\)\s+at\s+([0-9a-f:]+)\s+on\s+(\S+)/i);
      if (match) {
        hosts.push({
          ip: match[2],
          mac: match[3],
          interface: match[4],
          type: 'arp'
        });
      }
    }

    if (range) {
      const nmapCheck = await execTool('which', ['nmap']);
      if (nmapCheck.exitCode === 0) {
        const nmapResult = await execTool('nmap', ['-sn', '-PR', range]);
        const nmapLines = nmapResult.stdout.split('\n');
        for (let i = 0; i < nmapLines.length; i++) {
          const ipMatch = nmapLines[i].match(/Nmap scan report for.*?(\d+\.\d+\.\d+\.\d+)/);
          if (ipMatch) {
            const ip = ipMatch[1];
            if (!hosts.find(h => h.ip === ip)) {
              const macLine = nmapLines[i + 1] || '';
              const macMatch = macLine.match(/MAC Address:\s*([A-F0-9:]+)/i);
              hosts.push({
                ip,
                mac: macMatch ? macMatch[1] : null,
                interface: null,
                type: 'nmap'
              });
            }
          }
        }
      }
    }

    res.json({ hosts });
  } catch (err) {
    res.status(500).json({ error: 'ARP scan failed', details: err.message });
  }
});

module.exports = router;
