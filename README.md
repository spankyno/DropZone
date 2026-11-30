# Drop Zone

Transferencia de archivos P2P (WebRTC + Socket.io), salas por código/QR y UI tipo Linear.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre http://localhost:3000

## Deploy en Render Free (recomendado, monolítico)

1. Sube el repo a GitHub.
2. En [Render](https://render.com) → **New → Blueprint** y selecciona este repo (usa `render.yaml`),  
   o **New → Web Service** con:
   - **Build:** `npm install && npm run build`
   - **Start:** `npm start`
   - **Plan:** Free
3. Variables: `NODE_ENV=production`, `CORS_ORIGIN=*`
4. La app muestra el estado de señalización:
   - 🟢 **Activo** — conectado
   - 🟡 **Conectando…** — cold start de Render (~30–60 s) o reconexión
   - 🔴 **Desconectado** — sin servidor

Tras 15 min sin tráfico el servicio free se duerme; el siguiente visitante verá “Conectando…” hasta que despierte.

## PWA

La app es instalable (manifest + service worker). En móvil: “Añadir a pantalla de inicio”. En Chrome/Edge aparece el prompt de instalación.



## Docker (Render u otro host)

```bash
# Build local
docker build -t drop-zone .

# Run (mapea el puerto)
docker run --rm -p 3000:3000 -e NODE_ENV=production -e CORS_ORIGIN=* drop-zone
```

En **Render**: New → Web Service → conectar el repo → runtime **Docker** (usa `Dockerfile` y `render.yaml`). Plan Free. Health check: `/health`.

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Desarrollo (Vite + Socket.io) |
| `npm run build` | Cliente + servidor para Node |
| `npm start` | Producción |
| `npm run lint` | Typecheck |
| `npm test` | Tests unitarios (Vitest) |
| `npm run ci` | lint + test + build cliente |

Más detalle: [ROADMAP.md](./ROADMAP.md)
