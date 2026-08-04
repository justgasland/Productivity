const path = require('path');
const fs = require('fs');

const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config();
}
const http = require('http');
const { Server } = require('socket.io');

const createApp = require('./app');
const connectDB = require('./config/db');
const initCollaborationSocket = require('./sockets/collaborationSocket');

async function start() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL || '*', credentials: true },
  });

  // Made available to REST controllers via req.app.get('io') so workflow
  // transitions (submit/approve/reject/archive) can push live notifications.
  app.set('io', io);

  initCollaborationSocket(io);

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`[server] Productivity Suite backend listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
