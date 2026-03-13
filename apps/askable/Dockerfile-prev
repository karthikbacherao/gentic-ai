# Step 1: Base image
FROM node:20-alpine AS base
WORKDIR /app


# Define build-time args
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG APP_URL

# Set them as environment variables for build and runtime
ENV SUPABASE_URL=$SUPABASE_URL
ENV SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV APP_URL=$APP_URL
ENV NEXT_PUBLIC_APP_URL=$APP_URL

# Install turbo globally
RUN npm install -g turbo

# Copy manifests needed for pruning
COPY package.json turbo.json ./
COPY apps/askable/package.json apps/askable/
COPY packages/lib/package.json packages/lib/
COPY packages/ui/package.json packages/ui/
COPY packages/themes/package.json packages/themes/
COPY packages/database/package.json packages/database/

# Step 2: Prune monorepo for only askable and deps
FROM base AS pruner
COPY . .
RUN turbo prune --scope=askable --docker

# Step 3: Install dependencies & build
FROM node:20-alpine AS installer
WORKDIR /app

# Copy pruned lockfile + manifests
COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/package-lock.json ./package-lock.json

# Install dependencies (prod only)
RUN npm ci --omit=dev

# Copy full source to build
COPY --from=pruner /app/out/full/ ./
COPY packages/database/prisma ./packages/database/prisma
RUN ls -la /app/packages/database/prisma

WORKDIR /app/packages/database
# Generate prisma client
RUN npx prisma generate 

WORKDIR /app
# Build Next.js app
RUN npm run build --workspace=askable

# Step 4: Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Copy production deps + built app
COPY --from=installer /app ./

# Start Next.js with WebSocket support (both on same port for Cloudflare compatibility)
# Cloudflare can only proxy to one origin, so both HTTP and WebSocket must be on same port
WORKDIR /app
CMD ["npm", "run", "start", "--workspace=askable"]

