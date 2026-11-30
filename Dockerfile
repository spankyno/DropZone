# Drop Zone — production image for Render (or any Docker host)
# Multi-stage: build client + server bundle, run slim Node image.

# ---------- build ----------
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies first (better layer cache)
COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps

COPY . .

# Vite client → dist/  +  esbuild server.ts → server.js
RUN npm run build

# ---------- runtime ----------
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Only production dependencies (express, socket.io, …)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --legacy-peer-deps && npm cache clean --force

# Built artifacts
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.js ./server.js

# Non-root user (Render runs as non-root-friendly)
RUN addgroup -S app && adduser -S app -G app \
  && chown -R app:app /app
USER app

EXPOSE 3000

# Render injects PORT; server.ts already uses process.env.PORT
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
