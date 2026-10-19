# Gentic Studio migrations (`gentic_studio` schema)

## Apply

```bash
cd apps/gentic-studio
# Set DATABASE_URL / DIRECT_URL in .env.local (shared Postgres)
npm run db:migrate
```

## Dev (create new migrations)

```bash
npm run db:migrate:dev -- --name describe_change
```

Memory mode (`STUDIO_DB_MODE=memory`) does not need migrations.
