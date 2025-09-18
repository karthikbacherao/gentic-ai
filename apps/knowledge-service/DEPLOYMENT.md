# Deployment Guide

This guide covers deploying the Knowledge Service to production environments.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database (Supabase recommended)
- Trigger.dev account
- Vercel account (or preferred hosting platform)
- Domain name (optional)

## Environment Setup

### 1. Production Environment Variables

Create a `.env.production` file with production values:

```env
# Database
DATABASE_URL="postgresql://username:password@host:5432/knowledge_service_prod"
DIRECT_URL="postgresql://username:password@host:5432/knowledge_service_prod"

# Trigger.dev
TRIGGER_API_KEY="your_production_trigger_api_key"
TRIGGER_SECRET_KEY="your_production_trigger_secret_key"

# Firecrawl
FIRECRAWL_API_KEY="your_production_firecrawl_api_key"

# Supabase
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_KEY="your_production_supabase_service_key"

# OpenAI
OPENAI_API_KEY="your_production_openai_api_key"

# Gentic Scraper API
GENTIC_SCRAPER_URL="https://gentic.in/scrape-page"

# Application
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://your-domain.com"
```

### 2. Database Setup

#### Enable Vector Extension
```sql
CREATE EXTENSION vector;
```

#### Run Migrations
```bash
npx prisma migrate deploy
```

#### Create RPC Function
```sql
CREATE OR REPLACE FUNCTION upsert_documents(documents jsonb)
RETURNS void AS $$
BEGIN
  INSERT INTO "Document" (id, content, embedding, metadata, "tenantId", "urlId", "websiteId", provider, "createdAt", "updatedAt")
  SELECT 
    gen_random_uuid()::text,
    doc->>'content',
    (doc->'embedding')::vector(1536),
    doc->'metadata',
    doc->>'tenant_id',
    doc->>'url_id',
    doc->>'website_id',
    doc->>'provider',
    NOW(),
    NOW()
  FROM jsonb_array_elements(documents) AS doc
  ON CONFLICT ("urlId", "content") DO UPDATE SET
    embedding = EXCLUDED.embedding,
    metadata = EXCLUDED.metadata,
    provider = EXCLUDED.provider,
    "updatedAt" = NOW();
END;
$$ LANGUAGE plpgsql;
```

## Deployment Options

### Option 1: Vercel (Recommended)

#### 1. Install Vercel CLI
```bash
npm install -g vercel
```

#### 2. Configure Vercel
Create `vercel.json`:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "env": {
    "DATABASE_URL": "@database_url",
    "DIRECT_URL": "@direct_url",
    "TRIGGER_API_KEY": "@trigger_api_key",
    "TRIGGER_SECRET_KEY": "@trigger_secret_key",
    "FIRECRAWL_API_KEY": "@firecrawl_api_key",
    "SUPABASE_URL": "@supabase_url",
    "SUPABASE_SERVICE_KEY": "@supabase_service_key",
    "OPENAI_API_KEY": "@openai_api_key",
    "GENTIC_SCRAPER_URL": "@gentic_scraper_url"
  },
  "functions": {
    "src/app/api/trigger/route.ts": {
      "maxDuration": 30
    }
  }
}
```

#### 3. Deploy
```bash
vercel --prod
```

#### 4. Set Environment Variables
```bash
vercel env add DATABASE_URL
vercel env add TRIGGER_API_KEY
# ... add all other variables
```

### Option 2: Docker

#### 1. Create Dockerfile
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
# Uncomment the following line in case you want to disable telemetry during runtime.
# ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
# set hostname to localhost
ENV HOSTNAME "0.0.0.0"

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD ["node", "server.js"]
```

#### 2. Create docker-compose.yml
```yaml
version: '3.8'

services:
  knowledge-service:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - DIRECT_URL=${DIRECT_URL}
      - TRIGGER_API_KEY=${TRIGGER_API_KEY}
      - TRIGGER_SECRET_KEY=${TRIGGER_SECRET_KEY}
      - FIRECRAWL_API_KEY=${FIRECRAWL_API_KEY}
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - GENTIC_SCRAPER_URL=${GENTIC_SCRAPER_URL}
    depends_on:
      - postgres
    restart: unless-stopped

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=knowledge_service
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

volumes:
  postgres_data:
```

#### 3. Deploy with Docker
```bash
docker-compose up -d
```

### Option 3: AWS/GCP/Azure

#### 1. Build for Production
```bash
npm run build
```

#### 2. Deploy to Cloud Provider
Follow your cloud provider's documentation for deploying Next.js applications.

## Trigger.dev Deployment

### 1. Install Trigger.dev CLI
```bash
npm install -g @trigger.dev/cli
```

### 2. Configure Trigger.dev
Create `trigger.config.ts`:

```typescript
import type { TriggerConfig } from "@trigger.dev/sdk/v3";

export const config: TriggerConfig = {
  project: "knowledge-service-prod",
  logLevel: "info",
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
    },
  },
  dependenciesToBundle: [
    "firecrawl",
    "langchain",
    "@supabase/supabase-js",
  ],
};
```

### 3. Deploy Jobs
```bash
npx trigger.dev@beta deploy
```

### 4. Configure Webhook
Set the webhook URL in your Trigger.dev dashboard:
```
https://your-domain.com/api/trigger
```

## Database Migration

### 1. Create Migration
```bash
npx prisma migrate dev --name production-setup
```

### 2. Apply Migration
```bash
npx prisma migrate deploy
```

### 3. Generate Client
```bash
npx prisma generate
```

## Monitoring Setup

### 1. Application Monitoring

#### Vercel Analytics
```bash
npm install @vercel/analytics
```

#### Sentry (Optional)
```bash
npm install @sentry/nextjs
```

### 2. Database Monitoring

#### Supabase Dashboard
- Monitor database performance
- View query logs
- Check connection usage

#### Custom Monitoring
```typescript
// Add to your API routes
console.log('API Request:', {
  endpoint: req.url,
  method: req.method,
  timestamp: new Date().toISOString(),
  tenantId: req.headers['x-tenant-id']
});
```

### 3. Background Job Monitoring

#### Trigger.dev Dashboard
- Monitor job execution
- View logs and errors
- Retry failed jobs

## Security Configuration

### 1. Environment Variables
- Use secure secret management
- Rotate keys regularly
- Never commit secrets to version control

### 2. Database Security
- Use connection pooling
- Enable SSL/TLS
- Restrict database access

### 3. API Security
- Implement rate limiting
- Add authentication middleware
- Use HTTPS in production

### 4. CORS Configuration
```typescript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: 'https://your-domain.com' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },
};
```

## Performance Optimization

### 1. Database Optimization
- Add appropriate indexes
- Use connection pooling
- Monitor query performance

### 2. Caching
```typescript
// Add Redis for caching
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

// Cache website data
const cacheKey = `website:${websiteId}`;
await redis.setex(cacheKey, 3600, JSON.stringify(websiteData));
```

### 3. CDN Configuration
- Use Vercel's CDN
- Configure caching headers
- Optimize static assets

## Backup Strategy

### 1. Database Backups
- Enable automated backups in Supabase
- Test restore procedures
- Store backups securely

### 2. Application Backups
- Version control all code
- Document configuration
- Backup environment variables

## Health Checks

### 1. Application Health
```typescript
// app/api/health/route.ts
export async function GET() {
  try {
    // Check database connection
    await db.$queryRaw`SELECT 1`;
    
    // Check external services
    // ... other checks
    
    return Response.json({ status: 'healthy' });
  } catch (error) {
    return Response.json({ status: 'unhealthy', error: error.message }, { status: 500 });
  }
}
```

### 2. Monitoring Endpoints
- `/api/health` - Application health
- `/api/health/db` - Database health
- `/api/health/jobs` - Background job health

## Troubleshooting

### Common Issues

#### 1. Database Connection Issues
```bash
# Test database connection
npx prisma db pull

# Check connection string format
echo $DATABASE_URL
```

#### 2. Trigger.dev Jobs Not Running
- Check webhook URL configuration
- Verify API key permissions
- Check job registration

#### 3. Memory Issues
- Monitor memory usage
- Optimize database queries
- Scale resources as needed

### Debug Commands

```bash
# Check application logs
vercel logs

# Test API endpoints
curl -X GET https://your-domain.com/api/health

# Check database status
npx prisma db status
```

## Scaling

### 1. Horizontal Scaling
- Use multiple Vercel instances
- Implement load balancing
- Scale database connections

### 2. Vertical Scaling
- Increase memory allocation
- Optimize database queries
- Use faster hardware

### 3. Background Job Scaling
- Increase Trigger.dev workers
- Implement job queuing
- Monitor resource usage

## Maintenance

### 1. Regular Updates
- Update dependencies monthly
- Apply security patches
- Monitor for breaking changes

### 2. Database Maintenance
- Run regular VACUUM operations
- Monitor index usage
- Clean up old data

### 3. Performance Monitoring
- Set up alerts for errors
- Monitor response times
- Track resource usage

## Rollback Strategy

### 1. Application Rollback
```bash
# Vercel rollback
vercel rollback

# Docker rollback
docker-compose down
docker-compose up -d --scale app=0
docker-compose up -d --scale app=1
```

### 2. Database Rollback
```bash
# Revert migration
npx prisma migrate resolve --rolled-back <migration_name>
```

### 3. Configuration Rollback
- Revert environment variables
- Restore previous configuration
- Test functionality

---

## Support

For deployment issues:
- Check the troubleshooting section
- Review cloud provider documentation
- Contact the development team
- Create an issue in the repository

---

**Last Updated:** 2024-01-15  
**Version:** 1.0.0
