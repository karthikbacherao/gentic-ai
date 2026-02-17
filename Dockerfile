# Step 1: Base image
FROM node:20-alpine AS base
WORKDIR /app

## Build-time args
#ARG _NEXT_PUBLIC_SUPABASE_URL
#ARG _NEXT_PUBLIC_SUPABASE_ANON_KEY
#
## Set as env for build
#ENV NEXT_PUBLIC_SUPABASE_URL=$_NEXT_PUBLIC_SUPABASE_URL
#ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$_NEXT_PUBLIC_SUPABASE_ANON_KEY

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

# Install all deps (include dev) so Next.js build has typescript + @types/* for type-check
RUN npm ci --legacy-peer-deps 

# Copy full source to build
COPY --from=pruner /app/out/full/ ./
# Ensure askable src is present (turbo prune can omit files when .git is not in context)
COPY --from=pruner /app/apps/askable/src ./apps/askable/src
COPY packages/database/prisma ./packages/database/prisma
RUN ls -la /app/packages/database/prisma

RUN ls -la /app/apps/askable/
COPY apps/askable/.env.production ./apps/askable/.env.production
RUN ls -la apps/askable/
#COPY /app/apps/askable/.env.production ./apps/askable/.env.production

# Generate Prisma client (schema path is prisma/schema.prisma relative to packages/database)
#WORKDIR /app/packages/database
#ENV PRISMA_CLIENT_ENGINE_TYPE=library
#RUN npx prisma generate

# Build Next.js app from app dir so path aliases (@/*) resolve correctly
WORKDIR /app
ENV PRISMA_CLIENT_ENGINE_TYPE=library
RUN npm run build -w @repo/database

# 2. THE BRIDGE: Force the engine into the app's local node_modules
# Next.js 15's worker thread looks here during "Collecting page data"
RUN mkdir -p /app/apps/askable/node_modules/.prisma/client && \
    cp /app/node_modules/.prisma/client/libquery_engine-linux-*.node \
       /app/apps/askable/node_modules/.prisma/client/ 2>/dev/null || true

# Build Next.js app from app dir so path aliases (@/*) resolve correctly
WORKDIR /app/apps/askable
ENV PRISMA_CLIENT_ENGINE_TYPE=library
RUN npm run build
WORKDIR /app

# Step 4: Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Copy production deps + built app
COPY --from=installer /app ./

# Start Next.js
CMD ["npm", "run", "start:next", "--workspace=askable"]

