FROM node:20-alpine AS base
WORKDIR /repo
RUN npm install -g turbo

FROM base AS pruner
COPY . .
RUN turbo prune --scope=agent-runtime --docker

FROM node:20-alpine AS installer
WORKDIR /repo
COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/package-lock.json ./package-lock.json
RUN npm ci

FROM installer AS builder
WORKDIR /repo
COPY --from=pruner /repo/out/full/ ./
RUN npm run build --workspace=agent-runtime

FROM node:20-alpine AS runner
WORKDIR /repo
ENV NODE_ENV=production

COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/package-lock.json ./package-lock.json
RUN npm ci --omit=dev
COPY --from=builder /repo/apps/agent-runtime/dist ./apps/agent-runtime/dist

CMD ["node", "apps/agent-runtime/dist/super.js"]
