import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { verifyAccessToken } from './services/token.service.js';
import { WorkspaceMember } from './models/WorkspaceMember.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });
  app.set('io', io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      next(new Error('Unauthorized'));
      return;
    }
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('workspace:join', async (workspaceId: string) => {
      const member = await WorkspaceMember.findOne({
        workspaceId,
        userId: socket.data.userId,
      }).lean();
      if (member) {
        await socket.join(`workspace:${workspaceId}`);
      }
    });
  });

  server.listen(env.API_PORT, () => {
    console.log(`[tracemind-api] listening on http://localhost:${env.API_PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[tracemind-api] fatal startup error:', err);
  process.exit(1);
});
