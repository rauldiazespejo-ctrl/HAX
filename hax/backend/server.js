const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');

const reconRoutes = require('./src/routes/recon');
const webRoutes = require('./src/routes/web');
const networkRoutes = require('./src/routes/network');
const toolsRoutes = require('./src/routes/tools');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/recon', reconRoutes);
app.use('/api/web', webRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/tools', toolsRoutes);

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

const server = httpServer.listen(PORT, () => {
  console.log(`HAX Backend running on port ${PORT}`);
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
