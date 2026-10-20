# Askable — Cloud Run (build from repo root):
#   cp apps/askable/Dockerfile ./Dockerfile
#   gcloud run deploy askable-app \
#     --source . \
#     --project=gentic-451209 \
#     --region=us-central1 \
#     --timeout=3600 \
#     --allow-unauthenticated \
#     --set-build-env-vars=GCP_PROJECT_ID=gentic-451209,INTEGRATION_GCP_PROJECT_ID=gentic-451209,GOOGLE_CLOUD_PROJECT=gentic-451209,REDIS_HOST=<redis-host>,REDIS_PORT=6379 \
#     --update-env-vars=GCP_PROJECT_ID=gentic-451209,INTEGRATION_GCP_PROJECT_ID=gentic-451209,GOOGLE_CLOUD_PROJECT=gentic-451209,REDIS_HOST=<redis-host>,REDIS_PORT=6379
#
# Or: ./scripts/deploy/askable-cloud-run.sh
#
# `gcloud run deploy --source` maps --set-build-env-vars → Dockerfile ARG names.
# Runtime secrets (DATABASE_URL, SUPABASE_*, etc.) stay on the Cloud Run service.

# Step 1: Base image
FROM node:20-alpine AS base
WORKDIR /app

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

# These args replace the previously checked-in `apps/askable/.env.production` file.
# Cloud builds can inject the values via `docker build --build-arg ...` / CI secrets.
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG APP_URL
ARG NEXT_PUBLIC_CALENDLY_BOOKING_URL
ARG NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION

# Prisma needs DB connection strings during `prisma generate` (schema uses env()).
ARG DATABASE_URL
ARG DIRECT_URL
ARG SHADOW_DATABASE_URL

# Redis connection for build-time route evaluation and runtime APIs
ARG REDIS_HOST
ARG REDIS_PORT
ARG REDIS_PASSWORD

# GCP / integrations — required when Next.js imports integration worker routes at build time
# Cloud Build example: --build-arg GCP_PROJECT_ID=$PROJECT_ID --build-arg INTEGRATION_GCP_PROJECT_ID=$PROJECT_ID
ARG GCP_PROJECT_ID
ARG INTEGRATION_GCP_PROJECT_ID
ARG GOOGLE_CLOUD_PROJECT
ARG INTEGRATION_SECRET_BACKEND

# Expose to Next.js build/runtime
ENV SUPABASE_URL=$SUPABASE_URL
ENV SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV APP_URL=$APP_URL
ENV NEXT_PUBLIC_APP_URL=$APP_URL
ENV NEXT_PUBLIC_CALENDLY_BOOKING_URL=$NEXT_PUBLIC_CALENDLY_BOOKING_URL
ENV NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION=$NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION

# Expose to Prisma generate
ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL
ENV SHADOW_DATABASE_URL=$SHADOW_DATABASE_URL

# Expose Redis envs to build/runtime
ENV REDIS_HOST=$REDIS_HOST
ENV REDIS_PORT=$REDIS_PORT
ENV REDIS_PASSWORD=$REDIS_PASSWORD

# Expose GCP / integration envs to build/runtime
ENV GCP_PROJECT_ID=$GCP_PROJECT_ID
ENV INTEGRATION_GCP_PROJECT_ID=$INTEGRATION_GCP_PROJECT_ID
ENV GOOGLE_CLOUD_PROJECT=$GOOGLE_CLOUD_PROJECT
ENV INTEGRATION_SECRET_BACKEND=$INTEGRATION_SECRET_BACKEND

# Optional: build RNNoise native addon during image build (ship rnnoise.node in the image).
# Cloud Run typically runs linux/amd64, so this must happen in the container build environment.
ARG ENABLE_RNNOISE_BUILD=false
# RNNoise model tarball must match the RNNoise source revision you clone.
# Example values (pick the one matching your RNNoise commit/version):
#   rnnoise_data-0a8755f8e2d834eff6a54714ecc7d75f9932e845df35f8b59bc52a7cfe6e8b37.tar.gz
#   rnnoise_data-0b50c45.tar.gz
# For the RNNoise checkout currently present in this repo at `apps/askable/vendor/rnnoise`:
#   RNNoise source commit: 70f1d256acd4b34a572f999a05c87bf00b67730d (v0.2-22-g70f1d25)
#   model_version:        0a8755f8e2d834eff6a54714ecc7d75f9932e845df35f8b59bc52a7cfe6e8b37
#   tarball:              rnnoise_data-0a8755f8e2d834eff6a54714ecc7d75f9932e845df35f8b59bc52a7cfe6e8b37.tar.gz
# To fetch the matching tarball during Docker build:
# - The Docker build uses `curl` against:
#   https://media.xiph.org/rnnoise/models/<RNNOISE_DATA_TARBALL>
# - You can derive <RNNOISE_DATA_TARBALL> locally as:
#   RNNOISE_DATA_TARBALL=rnnoise_data-$(cat apps/askable/vendor/rnnoise/model_version).tar.gz
ARG RNNOISE_DATA_TARBALL=rnnoise_data-0a8755f8e2d834eff6a54714ecc7d75f9932e845df35f8b59bc52a7cfe6e8b37.tar.gz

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

# Generate Prisma client (from packages/database so schema path is default)
WORKDIR /app/packages/database
ENV PRISMA_CLIENT_ENGINE_TYPE=library
RUN npx prisma generate --schema=./prisma/schema.prisma

# Verify Prisma client was generated successfully in the new location
RUN test -d /app/packages/database/generated/client && echo "Prisma client generated successfully" || (echo "ERROR: Prisma client not found in generated/client" && exit 1)
RUN ls -la /app/packages/database/generated/client/ | head -20 || echo "Cannot list Prisma client directory"

# Test that Prisma client can be imported from the generated location
WORKDIR /app/packages/database
RUN node -e "try { const { PrismaClient } = require('./generated/client'); console.log('PrismaClient imported from generated/client successfully'); } catch(e) { console.error('PrismaClient import error:', e.message); process.exit(1); }"
WORKDIR /app

# Build RNNoise native addon (analysis-only) and keep only the compiled rnnoise.node.
# - Generates apps/askable/src/lib/native/rnnoise/build/Release/rnnoise.node
# - Removes apps/askable/vendor/rnnoise after build to keep the runtime image small.
RUN if [ "${ENABLE_RNNOISE_BUILD}" = "true" ]; then \
      set -e; \
      if [ -z "${RNNOISE_DATA_TARBALL}" ]; then \
        echo "RNNOISE_DATA_TARBALL build arg is required when ENABLE_RNNOISE_BUILD=true"; \
        exit 1; \
      fi; \
      apk add --no-cache git curl build-base python3 autoconf automake libtool; \
      mkdir -p /app/apps/askable/vendor; \
      # `turbo prune`/COPY may have already brought `vendor/rnnoise` into the image.
      # Ensure the target directory is empty before cloning again.
      rm -rf /app/apps/askable/vendor/rnnoise; \
      git clone https://github.com/xiph/rnnoise.git /app/apps/askable/vendor/rnnoise; \
      cd /app/apps/askable/vendor/rnnoise; \
      # Fetch the RNNoise model tarball version.
      # The tarball name must match the RNNoise checkout’s model_version.
      # From a local checkout you can find it at: `cat model_version`
      # Example:
      #   model_version=0a8755f8e2d834eff6a54714ecc7d75f9932e845df35f8b59bc52a7cfe6e8b37
      #   RNNOISE_DATA_TARBALL=rnnoise_data-${model_version}.tar.gz
      curl -L -o /tmp/${RNNOISE_DATA_TARBALL} "https://media.xiph.org/rnnoise/models/${RNNOISE_DATA_TARBALL}"; \
      tar xzf /tmp/${RNNOISE_DATA_TARBALL}; \
      ./autogen.sh; \
      ./configure; \
      make -j$(getconf _NPROCESSORS_ONLN || echo 2); \
      cd /app/apps/askable; \
      npx node-gyp rebuild --directory src/lib/native/rnnoise; \
      rm -rf /app/apps/askable/vendor/rnnoise; \
    else \
      echo "Skipping RNNoise native build (ENABLE_RNNOISE_BUILD=${ENABLE_RNNOISE_BUILD})"; \
    fi

# Build Next.js app from app dir so path aliases (@/*) resolve correctly
# Set NODE_PATH to ensure module resolution includes root node_modules
WORKDIR /app/apps/askable
ENV NODE_PATH=/app/node_modules
RUN npm run build
WORKDIR /app

# Step 4: Runner
FROM node:20-alpine AS runner
WORKDIR /app

# Re-declare build args so runtime env can inherit Cloud Build substitutions
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG APP_URL
ARG NEXT_PUBLIC_CALENDLY_BOOKING_URL
ARG NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION
ARG DATABASE_URL
ARG DIRECT_URL
ARG REDIS_HOST
ARG REDIS_PORT
ARG REDIS_PASSWORD
ARG GCP_PROJECT_ID
ARG INTEGRATION_GCP_PROJECT_ID
ARG GOOGLE_CLOUD_PROJECT
ARG INTEGRATION_SECRET_BACKEND

ENV NODE_ENV=production
ENV PORT=8080
ENV SUPABASE_URL=$SUPABASE_URL
ENV SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV APP_URL=$APP_URL
ENV NEXT_PUBLIC_APP_URL=$APP_URL
ENV NEXT_PUBLIC_CALENDLY_BOOKING_URL=$NEXT_PUBLIC_CALENDLY_BOOKING_URL
ENV NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION=$NEXT_PUBLIC_GOOGLE_ADS_BOOK_DEMO_CONVERSION
ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL
ENV REDIS_HOST=$REDIS_HOST
ENV REDIS_PORT=$REDIS_PORT
ENV REDIS_PASSWORD=$REDIS_PASSWORD
ENV GCP_PROJECT_ID=$GCP_PROJECT_ID
ENV INTEGRATION_GCP_PROJECT_ID=$INTEGRATION_GCP_PROJECT_ID
ENV GOOGLE_CLOUD_PROJECT=$GOOGLE_CLOUD_PROJECT
ENV INTEGRATION_SECRET_BACKEND=$INTEGRATION_SECRET_BACKEND

# Copy production deps + built app
COPY --from=installer /app ./

# Start Next.js
ENV NODE_PATH=/app/node_modules
CMD ["npm", "run", "start:next", "--workspace=askable"]

