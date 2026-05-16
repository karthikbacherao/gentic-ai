# Workflow Manager — Cloud Run (build from repo root after copy):
#   cp apps/workflow-manager/Dockerfile ./Dockerfile
#   gcloud run deploy askable-wm --source . --project=gentic-451209 --region=us-central1 --allow-unauthenticated
#
# Set runtime env on the service: DATABASE_URL, WORKFLOW_MANAGER_REDIS_URL,
# WORKFLOW_MANAGER_API_TOKEN, WORKFLOW_MANAGER_WM_TENANT_ID, etc. (see README).

FROM node:20-alpine AS base
WORKDIR /app
RUN npm install -g turbo

COPY package.json turbo.json ./
COPY apps/workflow-manager/package.json apps/workflow-manager/
COPY packages/database/package.json packages/database/
COPY packages/lib/package.json packages/lib/
COPY packages/typescript-config/package.json packages/typescript-config/

FROM base AS pruner
COPY . .
RUN turbo prune --scope=workflow-manager --docker

FROM node:20-alpine AS installer
WORKDIR /app

ARG DATABASE_URL
ARG DIRECT_URL
ARG SHADOW_DATABASE_URL

ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL
ENV SHADOW_DATABASE_URL=$SHADOW_DATABASE_URL
ENV PRISMA_CLIENT_ENGINE_TYPE=library

COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/package-lock.json ./package-lock.json
RUN npm ci --legacy-peer-deps

COPY --from=pruner /app/out/full/ ./
COPY --from=pruner /app/apps/workflow-manager/src ./apps/workflow-manager/src
COPY --from=pruner /app/apps/workflow-manager/content ./apps/workflow-manager/content
COPY packages/database/prisma ./packages/database/prisma

WORKDIR /app/packages/database
RUN npx prisma generate --schema=./prisma/schema.prisma
RUN test -d /app/packages/database/generated/client

WORKDIR /app/apps/workflow-manager
ENV NODE_PATH=/app/node_modules
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_PATH=/app/node_modules

COPY --from=installer /app ./

WORKDIR /app/apps/workflow-manager
EXPOSE 8080
CMD ["sh", "-c", "exec next start -p ${PORT:-8080}"]
