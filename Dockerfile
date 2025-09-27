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
COPY apps/knowledge-source/package.json apps/knowledge-source/
COPY packages/database/package.json packages/database/
#COPY packages/lib/package.json packages/lib/
#COPY packages/ui/package.json packages/ui/
#COPY packages/themes/package.json packages/themes/

# Step 2: Prune monorepo for only knowledge-source and deps
FROM base AS pruner
COPY . .
RUN turbo prune --scope=knowledge-source --docker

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

RUN ls -la /app/apps/knowledge-source/
COPY apps/knowledge-source/.env.production ./apps/knowledge-source/.env.production
RUN ls -la apps/knowledge-source/
#COPY /app/apps/knowledge-source/.env.production ./apps/askable/.env.production

WORKDIR /app/packages/database
# Generate prisma client
RUN npx prisma generate 

WORKDIR /app
# Build Next.js app
RUN npm run build --workspace=knowledge-source

# Step 4: Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Copy production deps + built app
COPY --from=installer /app ./

# Start Next.js
CMD ["npm", "run", "start", "--workspace=knowledge-source"]

