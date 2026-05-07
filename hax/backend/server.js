const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { randomUUID } = require('crypto');
const { writeAudit } = require('./src/services/audit');
const { apiRateLimiter } = require('./src/middleware/rateLimit');

const reconRoutes = require('./src/routes/recon');
const webRoutes = require('./src/routes/web');
const networkRoutes = require('./src/routes/network');
const toolsRoutes = require('./src/routes/tools');
const metaRoutes = require('./src/routes/meta');

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '127.0.0.1';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
const API_TOKEN = process.env.HAX_API_TOKEN || '';

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || origin === ALLOWED_ORIGIN) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    }
  })
);
app.use(express.json());

app.use((req, res, next) => {
  req.startTime = Date.now();
  req.requestId = randomUUID();
  res.setHeader('x-request-id', req.requestId);
  next();
});

app.get('/health', (_, res) => {
  res.json({ ok: true, service: 'hax-backend' });
});

app.use('/api', (req, res, next) => {
  if (!API_TOKEN) {
    next();
    return;
  }

  const token = req.header('x-hax-token');
  if (!token || token !== API_TOKEN) {
    res.status(401).json({ error: 'Unauthorized', details: 'Missing or invalid API token' });
    return;
  }

  next();
});
app.use('/api', apiRateLimiter);

app.use('/api/recon', reconRoutes);
app.use('/api/web', webRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/tools', toolsRoutes);
app.use('/api/meta', metaRoutes);

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: ALLOWED_ORIGIN }
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

app.use((req, res, next) => {
  res.on('finish', () => {
    const elapsedMs = Date.now() - req.startTime;
    const entry = { requestId: req.requestId, method: req.method, path: req.path, status: res.statusCode, elapsedMs };
    console.log(JSON.stringify(entry));
    if (req.path.startsWith('/api/')) {
      writeAudit('api-request', entry);
    }
  });
  next();
});

const server = httpServer.listen(PORT, HOST, () => {
  console.log(`HAX Backend running on ${HOST}:${PORT}`);
});

process.on('SIGTERM', () => {
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  server.close(() => {
    process.exit(0);
  });
});
