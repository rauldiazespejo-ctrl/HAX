const express = require('express');
const router = express.Router();
const { integrationManager } = require('../integrations');

router.get('/check', async (req, res) => {
  try {
    const toolName = typeof req.query.tool === 'string' ? req.query.tool : undefined;
    const result = await integrationManager.execute('macos-core', 'checkTools', { toolName });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Tool check failed', details: err.message });
  }
});

router.post('/update', async (req, res) => {
  try {
    const { name, dryRun } = req.body || {};
    if (typeof name !== 'string' || !name) {
      res.status(400).json({ error: 'Invalid payload', details: 'name is required' });
      return;
    }

    const result = await integrationManager.execute('macos-core', 'updateTool', {
      name,
      dryRun: Boolean(dryRun)
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Tool update failed', details: err.message });
  }
});

module.exports = router;
