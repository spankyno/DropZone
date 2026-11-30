# Drop Zone — Hoja de ruta (correcciones y mejoras)

## Estado actual (tras revisión)

Aplicación **P2P de transferencia de archivos** (WebRTC + Socket.io como señalización) con UI tipo Linear, salas por código/QR y tema claro/oscuro.

### Correcciones ya aplicadas

1. **Cierre obsoleto (stale closure)** en `App.tsx` (`transfersRef`).
2. **`package.json`** alineado; sin dependencias de IA.
3. **Señalización externa** vía `VITE_SIGNALING_URL`.
4. **`disconnect()` / `leave-room` / `switchRoom`**.
5. **Tipos**: `fileUrl?`, `SignalingStatus`.
6. **Health check** `/health`.
7. **Indicador de cold start** (rojo/ámbar/verde) en Navbar + banner.
8. **Prioridad 1 estabilización**:
   - TURN públicos (Open Relay) + STUN extra
   - CORS configurable (`CORS_ORIGIN`)
   - Leave/join de sala limpio en servidor y cliente
   - Reconexión Socket.io infinita + re-join automático
   - Recepción multi-transfer (mapa peer → transferId activo)
   - Envío por `file.slice` (sin cargar el archivo entero en RAM)
9. **`render.yaml`** para Web Service free en Render.
10. **P2/P3**: broadcast, límites, historial, PWA, tests, CI, logs JSON, `/metrics`.

---

## Despliegue en Vercel (importante)

**Vercel no es adecuado como host único** de este stack: Socket.io necesita conexiones WebSocket persistentes y estado en memoria de salas. Las serverless functions de Vercel no mantienen ese estado.

### Opción recomendada (híbrida)

| Pieza | Dónde |
|--------|--------|
| Frontend (Vite/React) | **Vercel** |
| Señalización (Express + Socket.io) | **Railway / Render / Fly.io / VPS** |

Pasos:

1. Desplegar `server.ts` (o el `server.js` del `npm run build`) en Railway/Render/Fly. Anotar la URL pública (HTTPS).
2. En Vercel, variable de entorno: `VITE_SIGNALING_URL=https://tu-servidor-signaling.example.com`
3. Build en Vercel: usa `vercel.json` (`npm run build:client`).
4. CORS: el servidor ya tiene `origin: '*'`. En producción conviene restringir al dominio de Vercel.

### Opción monolítica (no Vercel)

Un solo host Node: `npm run build && npm start` (sirve `dist` + Socket.io). Railway/Render/Fly/DigitalOcean.

---

## Recomendación de hosting (cuentas gratuitas)

Para **Socket.io + WebRTC** hace falta un proceso Node **siempre en marcha** (o que despierte rápido). Los free tiers de 2026:

| Plataforma | Free real | Problema para Drop Zone |
|------------|-----------|-------------------------|
| **Render** | Web service gratis (750 h/mes), duerme a los **15 min** sin tráfico entrante | Cold start ~30–60 s: la señalización tarda o falla al abrir la app |
| **Railway** | Trial $5, luego **$1/mes** de crédito | Con $1 no cubre un mes always-on; duerme sin tráfico saliente |
| **Fly.io** | Trial corto / crédito limitado; always-on desde ~**$2–5/mes** | Excelente con WebSockets, pero no es gratis de verdad |

### Qué te recomiendo

1. **Solo gratis y para demos / uso ocasional → Render (free)**  
   Despliega **monolítico** (`npm run build && npm start`) como un Web Service.  
   Acepta que tras 15 min de inactividad el primer visitante espera ~1 minuto.  
   Front + signaling en el mismo origen → no hace falta `VITE_SIGNALING_URL`.

2. **Uso real con poco dinero → Railway Hobby (~$5/mes) o Fly.io (máquina 256 MB ~$2–5/mes)**  
   - **Railway**: DX muy simple (GitHub → deploy). Bueno si quieres poco mantenimiento.  
   - **Fly.io**: mejor para WebSockets y regiones; un poco más de CLI.

3. **Híbrido Vercel (front) + Render free (signaling)**  
   Funciona, pero el cold start del signaling en Render empeora la primera conexión P2P. Solo si te da igual esperar.

**Resumen:** con **cero presupuesto**, usa **Render free monolítico**. Si puedes gastar **~5 €/mes**, **Railway** es la opción más cómoda; **Fly.io** si priorizas latencia/WebSockets.

---

## Prioridad 1 — Errores y estabilidad ✅ (aplicada)

| # | Ítem | Estado |
|---|------|--------|
| 1.1 | **TURN servers** | ✅ Open Relay (TURN) + STUN Google/Cloudflare |
| 1.2 | **CORS y origen** | ✅ `CORS_ORIGIN` env (default `*`) |
| 1.3 | **Salida de sala** | ✅ `leave-room` + `switchRoom` |
| 1.4 | **Reconexión Socket.io** | ✅ `reconnection: true`, re-join en `connect`/`reconnect` |
| 1.5 | **Múltiples transfers** | ✅ `activeReceiveByPeer` map |
| 1.6 | **Memoria en envío** | ✅ `file.slice` + chunks |
| 1.7 | **Build** | `npm install && npm run build` / `render.yaml` |

---

## Prioridad 2 — Producto y UX

| # | Ítem | Estado |
|---|------|--------|
| 2.1 | **Broadcast real** | ✅ “Enviar a todos (N)” itera todos los peers |
| 2.2 | **Cifrado E2E de aplicación** | Pendiente (WebRTC ya cifra el canal) |
| 2.3 | **Pausa / reanudación** | Pendiente |
| 2.4 | **Límite de tamaño** | ✅ 500 MB/archivo, 1.5 GB lote, avisos >100 MB |
| 2.5 | **Historial local** | ✅ Metadatos en `localStorage` + UI en Ajustes |
| 2.6 | **i18n** | Pendiente |
| 2.7 | **Accesibilidad** | Pendiente |

También: rate limit de joins y tope 20 peers/sala en el servidor.

---

## Prioridad 3 — Infra y calidad ✅ (base aplicada)

| # | Ítem | Estado |
|---|------|--------|
| 3.1 | **Tests** | ✅ Vitest: `deviceUtils`, `fileLimits` (`npm test`) |
| 3.2 | **CI** | ✅ `.github/workflows/ci.yml` (lint + test + build) |
| 3.3 | **Observabilidad** | ✅ Logs JSON (`slog`) + `/health` y `/metrics` |
| 3.4 | **Rate limit / abuso** | ✅ Joins/IP + máx. 20 peers/sala |
| 3.5 | **PWA** | ✅ Manifest, iconos, SW, install prompt |
| 3.6 | **Alternativa a Socket.io** | Documentado abajo (opcional, no urgente en free tier) |

### Nota 3.6 — Alternativas a Socket.io

Para un tier gratuito monolítico en Render, Socket.io es suficiente. Si en el futuro el coste o la latencia lo piden:

- **PartyKit / Cloudflare Durable Objects**: salas con estado edge, buen fit WebSocket.
- **WebSocket nativo + Redis adapter**: multi-instancia (no aplica a free single-node).
- **Liveblocks / Ably**: señalización managed (de pago).

Mantener Socket.io mientras el deploy sea un solo proceso Node.

---

## Checklist rápido pre-build Vercel

- [ ] `npm install` sin errores de peer dependency.
- [ ] `npm run build:client` genera `dist/` correctamente.
- [ ] Servidor de señalización desplegado y `/health` responde.
- [ ] `VITE_SIGNALING_URL` configurada en Vercel.
- [ ] Probar dos navegadores (o móvil + desktop) en la misma sala y transferir un archivo pequeño.
- [ ] Verificar que con solo STUN funciona en la misma red; planificar TURN si falla entre redes distintas.

---

## Comandos útiles

```bash
# Desarrollo (cliente + signaling juntos)
npm run dev

# Solo frontend (útil si el signaling ya corre en otro puerto)
npm run build:client && npm run preview

# Producción monolítica
npm run build && npm start

# Comprobar tipos
npm run lint
```
