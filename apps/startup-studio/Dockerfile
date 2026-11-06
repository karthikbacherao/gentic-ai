# LaunchOS / startup-studio — Cloud Run (same shape as apps/gentic-studio/Dockerfile).
# Build from repo root:
#   cp apps/startup-studio/Dockerfile ./Dockerfile
#   ./scripts/deploy/cloud-run.sh startup-studio
#
# Runtime secrets (DATABASE_URL, …) stay on the Cloud Run service / env:update.

FROM node:22-alpine

ARG DATABASE_URL=postgresql://prisma:prisma@localhost:5432/prisma?schema=gentic_startup_studio
ARG DIRECT_URL=postgresql://prisma:prisma@localhost:5432/prisma?schema=gentic_startup_studio
ARG NEXT_PUBLIC_SITE_URL=https://launchos.gentic.in
ARG NEXT_PUBLIC_APP_TENANT_ID=gentic-startup-studio
ARG STARTUP_STUDIO_PG_SCHEMA=gentic_startup_studio
ARG STARTUP_STUDIO_DB_MODE=prisma

ENV DATABASE_URL=$DATABASE_URL
ENV DIRECT_URL=$DIRECT_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_APP_TENANT_ID=$NEXT_PUBLIC_APP_TENANT_ID
ENV STARTUP_STUDIO_PG_SCHEMA=$STARTUP_STUDIO_PG_SCHEMA
ENV STARTUP_STUDIO_DB_MODE=$STARTUP_STUDIO_DB_MODE
ENV PRISMA_CLIENT_ENGINE_TYPE=library
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

COPY . .

RUN npm install --legacy-peer-deps

RUN npm run db:generate --workspace=startup-studio
RUN npm run build --workspace=startup-studio

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=8080
ENV NODE_OPTIONS=--max-old-space-size=768

EXPOSE 8080
CMD ["npm", "run", "start", "--workspace=startup-studio"]
