class IntegrationManager {
  constructor() {
    this.adapters = new Map();
    this.auditEnabled = true;
  }

  register(adapter) {
    this.adapters.set(adapter.id, adapter);
  }

  capabilities() {
    return Array.from(this.adapters.values()).map((adapter) => ({
      id: adapter.id,
      platform: adapter.platform,
      actions: Object.keys(adapter.actions)
    }));
  }

  get(adapterId) {
    const adapter = this.adapters.get(adapterId);
    if (!adapter) {
      throw new Error(`Adapter ${adapterId} not found`);
    }
    return adapter;
  }

  async execute(adapterId, actionName, payload = {}) {
    const adapter = this.get(adapterId);
    const action = adapter.actions[actionName];
    if (!action) {
      throw new Error(`Action ${actionName} not found for adapter ${adapterId}`);
    }

    const startedAt = Date.now();
    const result = await action(payload);

    if (this.auditEnabled) {
      console.log(
        JSON.stringify({
          event: 'integration-action',
          adapterId,
          actionName,
          elapsedMs: Date.now() - startedAt
        })
      );
    }

    return result;
  }
}

module.exports = { IntegrationManager };
