# syntax=docker/dockerfile:1

# ── Stage 0: Install & generate Prisma client ──
FROM node:22-bullseye AS deps
RUN npm install -g npm@11.6.4
WORKDIR /app

# Copy manifests & schema
COPY package.json package-lock.json ./
COPY prisma ./prisma

# Install everything & generate
RUN npm ci
# Force rebuild sharp for the current platform
RUN npm rebuild sharp
RUN npx prisma generate

# ── Stage 1: Build your app ──
FROM node:22-bullseye AS builder
RUN npm install -g npm@11.6.4
WORKDIR /app

# Bring in deps and source
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build step (e.g. Next.js, CRA, etc.)
RUN npm run build

# ── Stage 2: Production runtime ──
FROM node:22-bullseye AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy only what’s needed
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=deps    /app/node_modules ./node_modules
COPY package.json ./
COPY prisma           ./prisma         


EXPOSE 3000
CMD ["npm", "start"]
