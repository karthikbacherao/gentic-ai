# Troubleshooting Guide

This guide helps you diagnose and resolve common issues with the Knowledge Service.

## Quick Diagnostics

### Health Check Commands

```bash
# Check application health
curl http://localhost:3000/api/health

# Check database connection
npx prisma db pull

# Check Trigger.dev status
npx trigger.dev@beta status

# Check environment variables
npm run env:check
```

## Common Issues

### 1. Database Issues

#### Connection Refused
**Symptoms:**
- Error: `Connection refused`
- Error: `ECONNREFUSED`
- Application fails to start

**Solutions:**
```bash
# Check if PostgreSQL is running
brew services list | grep postgresql
# or
sudo systemctl status postgresql

# Start PostgreSQL
brew services start postgresql
# or
sudo systemctl start postgresql

# Check connection string format
echo $DATABASE_URL
# Should be: postgresql://username:password@host:port/database
```

#### Authentication Failed
**Symptoms:**
- Error: `Authentication failed`
- Error: `password authentication failed`

**Solutions:**
```bash
# Check credentials
psql $DATABASE_URL

# Reset password
sudo -u postgres psql
ALTER USER postgres PASSWORD 'newpassword';

# Update environment variable
export DATABASE_URL="postgresql://postgres:newpassword@localhost:5432/knowledge_service"
```

#### Database Does Not Exist
**Symptoms:**
- Error: `database "knowledge_service" does not exist`
- Error: `relation "Website" does not exist`

**Solutions:**
```bash
# Create database
createdb knowledge_service

# Run migrations
npx prisma migrate dev

# Push schema
npx prisma db push
```

#### Vector Extension Missing
**Symptoms:**
- Error: `type "vector" does not exist`
- Error: `extension "vector" does not exist`

**Solutions:**
```sql
-- Enable vector extension
CREATE EXTENSION vector;

-- Verify extension
\dx
```

### 2. Trigger.dev Issues

#### Jobs Not Running
**Symptoms:**
- Jobs created but not executing
- No logs in Trigger.dev dashboard
- Webhook not receiving calls

**Solutions:**
```bash
# Check API key
echo $TRIGGER_API_KEY

# Verify webhook URL
curl -X POST http://localhost:3000/api/trigger

# Check job registration
npx trigger.dev@beta list

# Restart dev server
npx trigger.dev@beta dev
```

#### Webhook Not Working
**Symptoms:**
- Error: `Webhook not found`
- Error: `Invalid signature`
- Jobs not triggering

**Solutions:**
```bash
# Check webhook URL in Trigger.dev dashboard
# Should be: https://your-domain.com/api/trigger

# Test webhook locally
curl -X POST http://localhost:3000/api/trigger \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'

# Check webhook configuration
npx trigger.dev@beta webhooks
```

#### Job Registration Failed
**Symptoms:**
- Error: `Job not found`
- Error: `Task not registered`
- Jobs not appearing in dashboard

**Solutions:**
```typescript
// Ensure job is exported
export const myJob = task({
  id: 'my-job',
  run: async (payload) => {
    // Implementation
  }
})

// Import in jobs/index.ts
import './workflows/myJob'
```

### 3. API Issues

#### 500 Internal Server Error
**Symptoms:**
- API returns 500 status
- Error in server logs
- Application crashes

**Solutions:**
```bash
# Check server logs
npm run dev

# Check environment variables
npm run env:check

# Test database connection
npx prisma db pull

# Check external service APIs
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

#### CORS Errors
**Symptoms:**
- Error: `CORS policy`
- Error: `Access-Control-Allow-Origin`
- Frontend can't call API

**Solutions:**
```typescript
// Add CORS headers
export async function GET() {
  return NextResponse.json(data, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    }
  })
}
```

#### Validation Errors
**Symptoms:**
- Error: `Validation error`
- Error: `Invalid input`
- 400 Bad Request

**Solutions:**
```typescript
// Check Zod schema
const schema = z.object({
  url: z.string().url(),
  tenantId: z.string().min(1)
})

// Validate input
const result = schema.safeParse(data)
if (!result.success) {
  console.error('Validation errors:', result.error.errors)
}
```

### 4. External Service Issues

#### Firecrawl API Errors
**Symptoms:**
- Error: `Firecrawl API error`
- Error: `Invalid API key`
- No URLs discovered

**Solutions:**
```bash
# Check API key
echo $FIRECRAWL_API_KEY

# Test API
curl -X POST https://api.firecrawl.dev/v0/crawl \
  -H "Authorization: Bearer $FIRECRAWL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Check rate limits
curl -X GET https://api.firecrawl.dev/v0/usage \
  -H "Authorization: Bearer $FIRECRAWL_API_KEY"
```

#### OpenAI API Errors
**Symptoms:**
- Error: `OpenAI API error`
- Error: `Invalid API key`
- Embeddings not generated

**Solutions:**
```bash
# Check API key
echo $OPENAI_API_KEY

# Test API
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"

# Check usage limits
curl https://api.openai.com/v1/usage \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

#### Supabase Errors
**Symptoms:**
- Error: `Supabase error`
- Error: `Invalid API key`
- Documents not stored

**Solutions:**
```bash
# Check API key
echo $SUPABASE_SERVICE_KEY

# Test connection
curl -X GET "$SUPABASE_URL/rest/v1/" \
  -H "apikey: $SUPABASE_SERVICE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_KEY"

# Check RPC function
curl -X POST "$SUPABASE_URL/rest/v1/rpc/upsert_documents" \
  -H "apikey: $SUPABASE_SERVICE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"documents": []}'
```

### 5. Performance Issues

#### Slow Database Queries
**Symptoms:**
- API responses are slow
- Database queries timeout
- High CPU usage

**Solutions:**
```sql
-- Check slow queries
SELECT query, mean_time, calls 
FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;

-- Add indexes
CREATE INDEX CONCURRENTLY "Website_tenantId_idx" ON "Website"("tenantId");
CREATE INDEX CONCURRENTLY "DiscoveredUrl_tenantId_idx" ON "DiscoveredUrl"("tenantId");

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM "Website" WHERE "tenantId" = 'tenant-123';
```

#### Memory Issues
**Symptoms:**
- Application crashes
- Error: `Out of memory`
- Slow performance

**Solutions:**
```bash
# Check memory usage
node --max-old-space-size=4096 npm run dev

# Monitor memory
htop
# or
top -p $(pgrep node)

# Optimize queries
# Use select to limit fields
const websites = await db.website.findMany({
  select: { id: true, url: true }
})
```

#### High CPU Usage
**Symptoms:**
- Slow response times
- High CPU usage
- Application freezes

**Solutions:**
```bash
# Check CPU usage
top -p $(pgrep node)

# Profile application
node --prof npm run dev

# Optimize code
# Use batch processing
const results = await Promise.all(
  items.map(item => processItem(item))
)
```

## Debugging Tools

### 1. Application Debugging

#### Next.js Debug Mode
```bash
# Enable debug mode
DEBUG=* npm run dev

# Specific debug namespaces
DEBUG=next:* npm run dev
```

#### VS Code Debugging
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: debug server-side",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/next",
      "args": ["dev"],
      "cwd": "${workspaceFolder}",
      "console": "integratedTerminal",
      "env": {
        "NODE_OPTIONS": "--inspect"
      }
    }
  ]
}
```

### 2. Database Debugging

#### Prisma Studio
```bash
# Open Prisma Studio
npx prisma studio

# View data in browser
# http://localhost:5555
```

#### Database Logs
```bash
# Enable query logging
export DEBUG="prisma:query"

# Run application
npm run dev
```

#### Query Analysis
```sql
-- Enable query statistics
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- View query performance
SELECT query, mean_time, calls, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

### 3. Background Job Debugging

#### Trigger.dev Logs
```bash
# View all logs
npx trigger.dev@beta logs

# View specific job logs
npx trigger.dev@beta logs --job-id process-single-url

# View run logs
npx trigger.dev@beta logs --run-id run1234567890
```

#### Local Job Testing
```typescript
// Test job locally
import { processSingleUrl } from '@/jobs/workflows/processSingleUrl'

// Run job directly
await processSingleUrl.run({
  urlId: 'test-url-id',
  url: 'https://example.com',
  tenantId: 'test-tenant'
})
```

### 4. Network Debugging

#### API Testing
```bash
# Test API endpoints
curl -X GET http://localhost:3000/api/health
curl -X POST http://localhost:3000/api/websites \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","tenantId":"test"}'

# Test with verbose output
curl -v -X GET http://localhost:3000/api/health
```

#### Webhook Testing
```bash
# Test webhook locally
curl -X POST http://localhost:3000/api/trigger \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'

# Test with ngrok for external access
ngrok http 3000
# Use ngrok URL in Trigger.dev webhook configuration
```

## Error Codes Reference

### Database Errors

| Error Code | Description | Solution |
|------------|-------------|----------|
| `ECONNREFUSED` | Connection refused | Check if PostgreSQL is running |
| `ENOTFOUND` | Host not found | Check DATABASE_URL format |
| `EAUTH` | Authentication failed | Check credentials |
| `42P01` | Relation does not exist | Run migrations |
| `42704` | Type does not exist | Enable vector extension |

### API Errors

| Status Code | Description | Solution |
|-------------|-------------|----------|
| `400` | Bad Request | Check request body format |
| `401` | Unauthorized | Check authentication |
| `403` | Forbidden | Check permissions |
| `404` | Not Found | Check endpoint URL |
| `429` | Too Many Requests | Implement rate limiting |
| `500` | Internal Server Error | Check server logs |

### Trigger.dev Errors

| Error | Description | Solution |
|-------|-------------|----------|
| `Job not found` | Job not registered | Check job export/import |
| `Webhook not found` | Webhook URL incorrect | Check webhook configuration |
| `Invalid signature` | Webhook signature invalid | Check secret key |
| `Rate limit exceeded` | Too many requests | Implement backoff |

## Performance Monitoring

### 1. Application Metrics

```typescript
// Add performance monitoring
console.time('database-query')
const result = await db.website.findMany()
console.timeEnd('database-query')

// Monitor memory usage
const used = process.memoryUsage()
console.log('Memory usage:', used)
```

### 2. Database Metrics

```sql
-- Monitor query performance
SELECT 
  query,
  mean_time,
  calls,
  total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Monitor table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### 3. Background Job Metrics

```typescript
// Monitor job performance
const startTime = Date.now()
await processUrl(payload)
const duration = Date.now() - startTime
console.log(`Job completed in ${duration}ms`)
```

## Recovery Procedures

### 1. Database Recovery

```bash
# Backup database
pg_dump $DATABASE_URL > backup.sql

# Restore database
psql $DATABASE_URL < backup.sql

# Reset migrations
npx prisma migrate reset
```

### 2. Application Recovery

```bash
# Clear cache
rm -rf .next
rm -rf node_modules
npm install

# Restart application
npm run dev
```

### 3. Job Recovery

```bash
# Retry failed jobs
npx trigger.dev@beta retry --run-id run1234567890

# Cancel running jobs
npx trigger.dev@beta cancel --run-id run1234567890
```

## Prevention

### 1. Monitoring Setup

```typescript
// Add health checks
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`
    return Response.json({ status: 'healthy' })
  } catch (error) {
    return Response.json({ status: 'unhealthy' }, { status: 500 })
  }
}
```

### 2. Error Handling

```typescript
// Implement proper error handling
try {
  const result = await riskyOperation()
  return result
} catch (error) {
  console.error('Operation failed:', error)
  // Log to monitoring service
  // Send alert if critical
  throw error
}
```

### 3. Rate Limiting

```typescript
// Implement rate limiting
const rateLimit = new Map()

export async function POST(request: NextRequest) {
  const ip = request.ip
  const now = Date.now()
  const windowMs = 60000 // 1 minute
  const maxRequests = 100

  if (!rateLimit.has(ip)) {
    rateLimit.set(ip, { count: 1, resetTime: now + windowMs })
  } else {
    const limit = rateLimit.get(ip)
    if (now > limit.resetTime) {
      limit.count = 1
      limit.resetTime = now + windowMs
    } else if (limit.count >= maxRequests) {
      return Response.json({ error: 'Rate limit exceeded' }, { status: 429 })
    } else {
      limit.count++
    }
  }

  // Process request
}
```

## Getting Help

### 1. Check Logs

```bash
# Application logs
npm run dev

# Database logs
tail -f /var/log/postgresql/postgresql.log

# Trigger.dev logs
npx trigger.dev@beta logs
```

### 2. Search Issues

- Check this troubleshooting guide
- Search the repository issues
- Check external service documentation

### 3. Create Issue

When creating an issue, include:
- Error messages
- Steps to reproduce
- Environment details
- Logs and screenshots

### 4. Contact Support

- Create GitHub issue
- Contact development team
- Check community forums

---

**Last Updated:** 2024-01-15  
**Version:** 1.0.0
