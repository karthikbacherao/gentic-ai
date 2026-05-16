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
# Packaged registry YAML (gitignore previously dropped `skills/` from context)
COPY packages/lib/src/gentic/registry/agents/defs ./packages/lib/src/gentic/registry/agents/defs
COPY packages/lib/src/gentic/registry/skills ./packages/lib/src/gentic/registry/skills
COPY packages/lib/src/gentic/registry/models/defs ./packages/lib/src/gentic/registry/models/defs
RUN npm run build --workspace=agent-runtime

FROM node:20-alpine AS runner
WORKDIR /repo
ENV NODE_ENV=production
ENV GENTIC_REGISTRY_DEFS_ROOT=/repo/packages/lib/src/gentic/registry

COPY --from=pruner /repo/out/json/ ./
COPY --from=pruner /repo/out/package-lock.json ./package-lock.json
RUN npm ci --omit=dev
COPY --from=builder /repo/apps/agent-runtime/dist ./apps/agent-runtime/dist
COPY --from=builder /repo/packages/lib/src/gentic/registry/agents/defs ./packages/lib/src/gentic/registry/agents/defs
COPY --from=builder /repo/packages/lib/src/gentic/registry/skills ./packages/lib/src/gentic/registry/skills
COPY --from=builder /repo/packages/lib/src/gentic/registry/models/defs ./packages/lib/src/gentic/registry/models/defs

CMD ["node", "apps/agent-runtime/dist/super.js"]
