import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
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

/** Room codes: A-Z, 0-9, hyphen; max 64 chars. */
function sanitizeRoomId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const id = raw.trim().toUpperCase().slice(0, 64);
  if (!id || !/^[A-Z0-9][A-Z0-9-]{0,63}$/.test(id)) return null;
  return id;
}

function sanitizeDevice(device: unknown, socketId: string, roomId: string): Record<string, unknown> | null {
  if (!device || typeof device !== 'object') return null;
  const d = device as Record<string, unknown>;
  const name =
    typeof d.name === 'string'
      ? d.name.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 40) || 'Dispositivo'
      : 'Dispositivo';
  const deviceType =
    typeof d.deviceType === 'string' && ['desktop', 'mobile', 'tablet', 'laptop'].includes(d.deviceType)
      ? d.deviceType
      : 'desktop';
  const avatarColor =
    typeof d.avatarColor === 'string' ? d.avatarColor.replace(/[^\w\s\-/#.,]/g, '').slice(0, 80) : '';
  return {
    socketId,
    roomId,
    name,
    deviceType,
    avatarColor,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  const corsOriginEnv = process.env.CORS_ORIGIN?.trim();
  const corsOrigin =
    !corsOriginEnv || corsOriginEnv === '*'
      ? '*'
      : corsOriginEnv.split(',').map((s) => s.trim()).filter(Boolean);

  const METRICS_TOKEN = process.env.METRICS_TOKEN?.trim() || '';
  const MAX_PEERS_PER_ROOM = Number(process.env.MAX_PEERS_PER_ROOM) || 20;
  const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 500;
  const JOIN_WINDOW_MS = 60_000;
  const JOIN_MAX_PER_WINDOW = 20;
  const SIGNAL_WINDOW_MS = 10_000;
  const SIGNAL_MAX_PER_WINDOW = 60;

  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
    maxHttpBufferSize: 64 * 1024,
    allowEIO3: false,
  });

  app.use(express.json({ limit: '16kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://aitors-hub-dashboard.asanchezgu.workers.dev",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob:",
        "connect-src 'self' https: wss: ws:",
        "worker-src 'self' blob:",
        "media-src 'self' blob:",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    }
    next();
  });

  type PeerInfo = Record<string, unknown>;
  const rooms = new Map<string, Map<string, PeerInfo>>();
  const socketRoom = new Map<string, string>();
  const joinRate = new Map<string, number[]>();
  const signalRate = new Map<string, number[]>();

  function clientIp(socket: Socket): string {
    const xf = socket.handshake.headers['x-forwarded-for'];
    if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim().slice(0, 64);
    return socket.handshake.address || 'unknown';
  }

  function allowRate(map: Map<string, number[]>, key: string, windowMs: number, max: number): boolean {
    const now = Date.now();
    const list = (map.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) {
      map.set(key, list);
      return false;
    }
    list.push(now);
    map.set(key, list);
    return true;
  }

  function sameRoom(a: string, b: string): boolean {
    const ra = socketRoom.get(a);
    const rb = socketRoom.get(b);
    return !!ra && ra === rb;
  }

  function removeSocketFromRooms(socketId: string, ioServer: Server) {
    const roomId = socketRoom.get(socketId);
    socketRoom.delete(socketId);
    if (!roomId || !rooms.has(roomId)) return;
    const roomPeers = rooms.get(roomId)!;
    roomPeers.delete(socketId);
    if (roomPeers.size === 0) {
      rooms.delete(roomId);
    } else {
      ioServer.to(roomId).emit('room-peers', Array.from(roomPeers.values()));
    }
  }

  function metricsSnapshot(includeRoomIds: boolean) {
    let peers = 0;
    const sizes: number[] = [];
    rooms.forEach((m) => {
      peers += m.size;
      sizes.push(m.size);
    });
    return {
      status: 'ok' as const,
      rooms: rooms.size,
      peers,
      maxPeersPerRoom: MAX_PEERS_PER_ROOM,
      roomSizes: includeRoomIds
        ? Object.fromEntries([...rooms.entries()].map(([id, m]) => [id, m.size]))
        : undefined,
      peerCounts: includeRoomIds ? undefined : sizes,
      uptime: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    };
  }

  function authorizeMetrics(req: express.Request): boolean {
    if (!METRICS_TOKEN) return false;
    const hdr = req.headers.authorization;
    const token =
      (typeof hdr === 'string' && hdr.startsWith('Bearer ') ? hdr.slice(7) : null) ||
      (typeof req.query.token === 'string' ? req.query.token : null);
    return token === METRICS_TOKEN;
  }

  app.get('/health', (_req, res) => {
    res.json(metricsSnapshot(false));
  });

  app.get('/metrics', (req, res) => {
    if (!authorizeMetrics(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    res.json(metricsSnapshot(true));
  });

  setInterval(() => {
    const now = Date.now();
    for (const [ip, list] of joinRate) {
      const next = list.filter((t) => now - t < JOIN_WINDOW_MS);
      if (next.length) joinRate.set(ip, next);
      else joinRate.delete(ip);
    }
    for (const [k, list] of signalRate) {
      const next = list.filter((t) => now - t < SIGNAL_WINDOW_MS);
      if (next.length) signalRate.set(k, next);
      else signalRate.delete(k);
    }
  }, 60_000);

  io.on('connection', (socket) => {
    slog('info', 'socket_connected', { socketId: socket.id, ip: clientIp(socket) });

    socket.on('join-room', ({ roomId, device }) => {
      const ip = clientIp(socket);
      if (!allowRate(joinRate, ip, JOIN_WINDOW_MS, JOIN_MAX_PER_WINDOW)) {
        slog('warn', 'join_rate_limited', { ip });
        socket.emit('error-message', { message: 'Demasiadas conexiones. Espera un momento.' });
        return;
      }

      const id = sanitizeRoomId(roomId);
      if (!id) {
        socket.emit('error-message', { message: 'Código de sala no válido.' });
        return;
      }

      if (!rooms.has(id) && rooms.size >= MAX_ROOMS) {
        socket.emit('error-message', { message: 'Servidor lleno. Inténtalo más tarde.' });
        return;
      }

      if (!rooms.has(id)) rooms.set(id, new Map());
      const roomPeers = rooms.get(id)!;

      if (roomPeers.size >= MAX_PEERS_PER_ROOM && !roomPeers.has(socket.id)) {
        slog('warn', 'room_full', { roomId: id, ip });
        socket.emit('error-message', { message: `Sala llena (máx. ${MAX_PEERS_PER_ROOM} dispositivos).` });
        return;
      }

      const prev = socketRoom.get(socket.id);
      if (prev && prev !== id) {
        socket.leave(prev);
        const prevRoom = rooms.get(prev);
        if (prevRoom) {
          prevRoom.delete(socket.id);
          if (prevRoom.size === 0) rooms.delete(prev);
          else io.to(prev).emit('room-peers', Array.from(prevRoom.values()));
        }
      }

      const safeDevice = sanitizeDevice(device, socket.id, id);
      if (!safeDevice) {
        socket.emit('error-message', { message: 'Datos de dispositivo no válidos.' });
        return;
      }

      roomPeers.set(socket.id, safeDevice);
      socketRoom.set(socket.id, id);
      socket.join(id);

      const peersList = Array.from(roomPeers.values());
      socket.emit('room-peers', peersList);
      socket.to(id).emit('room-peers', peersList);

      slog('info', 'room_joined', {
        roomId: id,
        socketId: socket.id,
        name: safeDevice.name,
        peers: peersList.length,
      });
    });

    socket.on('leave-room', ({ roomId }) => {
      const id = sanitizeRoomId(roomId) || socketRoom.get(socket.id);
      if (!id) return;
      socket.leave(id);
      if (socketRoom.get(socket.id) === id) socketRoom.delete(socket.id);
      if (rooms.has(id)) {
        const roomPeers = rooms.get(id)!;
        roomPeers.delete(socket.id);
        if (roomPeers.size === 0) rooms.delete(id);
        else io.to(id).emit('room-peers', Array.from(roomPeers.values()));
      }
    });

    socket.on('update-device', ({ roomId, device }) => {
      const id = sanitizeRoomId(roomId) || socketRoom.get(socket.id);
      if (!id || !rooms.has(id)) return;
      const roomPeers = rooms.get(id)!;
      if (!roomPeers.has(socket.id)) return;
      const safeDevice = sanitizeDevice(device, socket.id, id);
      if (!safeDevice) return;
      roomPeers.set(socket.id, safeDevice);
      io.to(id).emit('room-peers', Array.from(roomPeers.values()));
    });

    const relay = (event: string, payload: unknown) => {
      if (!allowRate(signalRate, socket.id, SIGNAL_WINDOW_MS, SIGNAL_MAX_PER_WINDOW)) {
        slog('warn', 'signal_rate_limited', { socketId: socket.id, event });
        return;
      }
      if (!isPlainObject(payload)) return;
      const targetSocketId = payload.targetSocketId;
      if (typeof targetSocketId !== 'string' || !targetSocketId) return;
      if (targetSocketId === socket.id) return;
      if (!sameRoom(socket.id, targetSocketId)) {
        slog('warn', 'relay_cross_room_blocked', {
          event,
          from: socket.id,
          to: targetSocketId,
        });
        return;
      }
      const rest = { ...payload };
      delete rest.targetSocketId;
      delete rest.senderId;
      io.to(targetSocketId).emit(event, { ...rest, senderId: socket.id });
    };

    socket.on('webrtc-offer', (payload) => relay('webrtc-offer', payload));
    socket.on('webrtc-answer', (payload) => relay('webrtc-answer', payload));
    socket.on('webrtc-ice-candidate', (payload) => relay('webrtc-ice-candidate', payload));
    socket.on('transfer-request', (payload) => {
      if (!isPlainObject(payload)) return;
      if (Array.isArray(payload.files) && payload.files.length > 50) return;
      relay('transfer-request', payload);
    });
    socket.on('transfer-response', (payload) => relay('transfer-response', payload));
    socket.on('transfer-cancel', (payload) => relay('transfer-cancel', payload));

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
      app.use(
        express.static(distPath, {
          setHeaders(res, filePath) {
            if (filePath.endsWith('.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    slog('info', 'server_listen', {
      port: PORT,
      nodeEnv: process.env.NODE_ENV || 'development',
      cors: corsOrigin === '*' ? '*' : 'restricted',
      metricsProtected: Boolean(METRICS_TOKEN),
    });
  });
}

startServer().catch((err) => {
  slog('error', 'server_start_failed', { error: String(err) });
});
