import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function slog(level: 'info' | 'warn' | 'error', msg: string, meta: Record<string, unknown> = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, ...meta });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}


async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  // CORS: comma-separated origins in CORS_ORIGIN, or * for free/demo (Render)
  const corsOriginEnv = process.env.CORS_ORIGIN?.trim();
  const corsOrigin =
    !corsOriginEnv || corsOriginEnv === '*'
      ? '*'
      : corsOriginEnv.split(',').map((s) => s.trim()).filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  app.use(express.json());

  const rooms = new Map<string, Map<string, Record<string, unknown>>>();
  const MAX_PEERS_PER_ROOM = 20;
  // Simple join rate limit: IP → timestamps
  const joinRate = new Map<string, number[]>();
  const JOIN_WINDOW_MS = 60_000;
  const JOIN_MAX_PER_WINDOW = 30;

  function clientIp(socket: { handshake: { address?: string; headers: Record<string, unknown> } }): string {
    const xf = socket.handshake.headers['x-forwarded-for'];
    if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim();
    return socket.handshake.address || 'unknown';
  }

  function allowJoin(ip: string): boolean {
    const now = Date.now();
    const list = (joinRate.get(ip) || []).filter((t) => now - t < JOIN_WINDOW_MS);
    if (list.length >= JOIN_MAX_PER_WINDOW) {
      joinRate.set(ip, list);
      return false;
    }
    list.push(now);
    joinRate.set(ip, list);
    return true;
  }

  function metricsSnapshot() {
    const roomSizes: Record<string, number> = {};
    let peers = 0;
    rooms.forEach((m, id) => {
      roomSizes[id] = m.size;
      peers += m.size;
    });
    return {
      status: 'ok' as const,
      rooms: rooms.size,
      peers,
      roomSizes,
      uptime: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    };
  }

  app.get('/health', (_req, res) => {
    res.json(metricsSnapshot());
  });

  app.get('/metrics', (_req, res) => {
    res.json(metricsSnapshot());
  });

  function removeSocketFromRooms(socketId: string, ioServer: Server) {
    rooms.forEach((roomPeers, roomId) => {
      if (roomPeers.has(socketId)) {
        roomPeers.delete(socketId);
        if (roomPeers.size === 0) {
          rooms.delete(roomId);
        } else {
          ioServer.to(roomId).emit('room-peers', Array.from(roomPeers.values()));
        }
      }
    });
  }

  io.on('connection', (socket) => {
    slog('info', 'socket_connected', { socketId: socket.id, ip: clientIp(socket) });

    socket.on('join-room', ({ roomId, device }) => {
      if (!roomId || typeof roomId !== 'string') return;
      const id = roomId.toUpperCase().slice(0, 64);

      const ip = clientIp(socket);
      if (!allowJoin(ip)) {
        slog('warn', 'join_rate_limited', { ip, roomId: id });
        socket.emit('error-message', { message: 'Demasiadas conexiones. Espera un momento.' });
        return;
      }

      const existing = rooms.get(id);
      if (existing && existing.size >= MAX_PEERS_PER_ROOM && !existing.has(socket.id)) {
        slog('warn', 'room_full', { roomId: id, ip });
        socket.emit('error-message', { message: 'Sala llena (máx. 20 dispositivos).' });
        return;
      }

      removeSocketFromRooms(socket.id, io);
      for (const r of socket.rooms) {
        if (r !== socket.id) socket.leave(r);
      }

      socket.join(id);

      if (!rooms.has(id)) {
        rooms.set(id, new Map());
      }

      const roomPeers = rooms.get(id)!;
      roomPeers.set(socket.id, {
        socketId: socket.id,
        ...device,
        roomId: id,
      });

      const peersList = Array.from(roomPeers.values());
      io.to(id).emit('room-peers', peersList);
      slog('info', 'room_joined', { roomId: id, socketId: socket.id, name: device?.name, peers: peersList.length });
    });

    socket.on('leave-room', ({ roomId }) => {
      if (!roomId) return;
      const id = String(roomId).toUpperCase();
      socket.leave(id);
      if (rooms.has(id)) {
        const roomPeers = rooms.get(id)!;
        roomPeers.delete(socket.id);
        if (roomPeers.size === 0) {
          rooms.delete(id);
        } else {
          io.to(id).emit('room-peers', Array.from(roomPeers.values()));
        }
      }
    });

    socket.on('update-device', ({ roomId, device }) => {
      if (!roomId || !rooms.has(roomId)) return;
      const roomPeers = rooms.get(roomId)!;
      if (roomPeers.has(socket.id)) {
        const existing = roomPeers.get(socket.id);
        roomPeers.set(socket.id, { ...existing, ...device, socketId: socket.id, roomId });
        io.to(roomId).emit('room-peers', Array.from(roomPeers.values()));
      }
    });

    socket.on('webrtc-offer', ({ targetSocketId, offer, senderId }) => {
      io.to(targetSocketId).emit('webrtc-offer', { offer, senderId });
    });

    socket.on('webrtc-answer', ({ targetSocketId, answer, senderId }) => {
      io.to(targetSocketId).emit('webrtc-answer', { answer, senderId });
    });

    socket.on('webrtc-ice-candidate', ({ targetSocketId, candidate, senderId }) => {
      io.to(targetSocketId).emit('webrtc-ice-candidate', { candidate, senderId });
    });

    socket.on('transfer-request', ({ targetSocketId, transferId, files, senderId }) => {
      io.to(targetSocketId).emit('transfer-request', { transferId, files, senderId });
    });

    socket.on('transfer-response', ({ targetSocketId, transferId, accepted, senderId }) => {
      io.to(targetSocketId).emit('transfer-response', { transferId, accepted, senderId });
    });

    socket.on('transfer-cancel', ({ targetSocketId, transferId, senderId }) => {
      io.to(targetSocketId).emit('transfer-cancel', { transferId, senderId });
    });

    socket.on('disconnect', () => {
      slog('info', 'socket_disconnected', { socketId: socket.id });
      removeSocketFromRooms(socket.id, io);
    });
  });

  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    slog('info', 'server_listen', { port: PORT, nodeEnv: process.env.NODE_ENV || 'development' });
  });
}

startServer().catch((err) => {
  slog('error', 'server_start_failed', { error: String(err) });
});
