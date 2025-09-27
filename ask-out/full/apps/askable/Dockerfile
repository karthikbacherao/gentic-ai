# Step 1: Base image
FROM node:20-alpine AS base
WORKDIR /app

# Install turbo globally
RUN npm install -g turbo

# Copy manifests needed for pruning
COPY package.json package-lock.json turbo.json ./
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

# Generate prisma client
RUN npx prisma generate --schema=packages/database/prisma/schema.prisma

# Build Next.js app
RUN npm run build --workspace=askable

# Step 4: Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Copy production deps + built app
COPY --from=installer /app ./

# Start Next.js
CMD ["npm", "run", "start", "--workspace=askable"]

