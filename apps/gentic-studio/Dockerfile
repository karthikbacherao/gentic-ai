# Gentic Studio — Cloud Run (same shape as apps/dashboard/Dockerfile).
# Build from repo root:
#   cp apps/gentic-studio/Dockerfile ./Dockerfile
#   ./scripts/deploy/gentic-studio-cloud-run.sh
#
# Runtime secrets (DATABASE_URL, CURSOR_API_KEY, …) stay on the Cloud Run service.
#
# Node 22+: @cursor/sdk@1.0.28 requires engines.node >= 22.13.

FROM node:22-alpine

ARG DATABASE_URL=postgresql://prisma:prisma@localhost:5432/prisma?schema=gentic_studio
ARG DIRECT_URL=postgresql://prisma:prisma@localhost:5432/prisma?schema=gentic_studio

ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL
ENV PRISMA_CLIENT_ENGINE_TYPE=library
ENV NEXT_TELEMETRY_DISABLED=1

# git is required to auto-resolve Cloud Agent PR conflicts before merge.
RUN apk add --no-cache git

WORKDIR /app

COPY . .

# Full monorepo install so @cursor/sdk resolves like local/dev (no standalone tracing).
RUN npm install --legacy-peer-deps

RUN npm run db:generate --workspace=gentic-studio
RUN npm run build --workspace=gentic-studio

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=8080
ENV NODE_OPTIONS=--max-old-space-size=768

EXPOSE 8080
CMD ["npm", "run", "start", "--workspace=gentic-studio"]
