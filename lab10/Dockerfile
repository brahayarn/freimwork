# syntax=docker/dockerfile:1.7

# ── Stage 1: builder ─ installs all deps (including dev) for tests/dev tooling
FROM node:20-alpine AS builder
WORKDIR /app

# Build deps for native modules (argon2)
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .

ENV NODE_ENV=development
EXPOSE 3000
CMD ["node", "--env-file=.env", "server.js"]

# ── Stage 2: deps ─ production-only node_modules, prebuilt
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ── Stage 3: runner ─ minimal production image
FROM node:20-alpine AS runner
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY app.js server.js drizzle.config.js ./
COPY config ./config
COPY constants ./constants
COPY controllers ./controllers
COPY db ./db
COPY drizzle ./drizzle
COPY repositories ./repositories
COPY routes ./routes
COPY schemas ./schemas
COPY services ./services
COPY src ./src
COPY utils ./utils

RUN addgroup -S app && adduser -S app -G app \
 && mkdir -p data uploads \
 && chown -R app:app /app
USER app

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
