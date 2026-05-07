const { writeAudit } = require('../services/audit');

const buckets = new Map();

function getPolicy(pathname) {
  const isSensitive =
    pathname.startsWith('/api/web/') ||
    pathname.startsWith('/api/network/capture') ||
    pathname.startsWith('/api/recon/portscan');

  if (isSensitive) {
    return { limit: 20, windowMs: 60_000, name: 'sensitive' };
  }

  return { limit: 120, windowMs: 60_000, name: 'default' };
}

function apiRateLimiter(req, res, next) {
  const policy = getPolicy(req.path);
  const key = `${req.ip}:${policy.name}`;
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || now - current.windowStart >= policy.windowMs) {
    buckets.set(key, { count: 1, windowStart: now });
    next();
    return;
  }

  if (current.count >= policy.limit) {
    writeAudit('rate-limit-block', {
      ip: req.ip,
      policy: policy.name,
      path: req.path
    });
    res.status(429).json({
      error: 'Rate limit exceeded',
      details: `Too many requests for ${policy.name} endpoints`
    });
    return;
  }

  current.count += 1;
  next();
}

module.exports = { apiRateLimiter };
