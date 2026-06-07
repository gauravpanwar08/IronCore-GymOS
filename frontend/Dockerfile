# ── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install deps first (layer cache)
COPY package.json package-lock.json ./
RUN npm ci --silent

# Copy source and build
COPY . .

# In Docker, the frontend talks to the backend via Nginx proxy
# so VITE_API_BASE_URL is intentionally empty — Nginx rewrites /api
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ── Stage 2: Serve ────────────────────────────────────────────
FROM nginx:1.27-alpine AS runner

# Copy build output
COPY --from=builder /app/dist /usr/share/nginx/html

# Custom Nginx config (SPA routing + API proxy)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
