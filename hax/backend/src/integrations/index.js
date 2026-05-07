const { IntegrationManager } = require('./manager');
const macosAdapter = require('./adapters/macos');

const integrationManager = new IntegrationManager();
integrationManager.register(macosAdapter);

module.exports = { integrationManager };
