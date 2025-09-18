# Development Guide

This guide covers setting up the Knowledge Service for local development and contributing to the project.

## Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL database (local or Supabase)
- Git

## Local Development Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd apps/knowledge-service

# Install dependencies
npm install
```

### 2. Environment Configuration

Create `.env.local`:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/knowledge_service_dev"
DIRECT_URL="postgresql://username:password@localhost:5432/knowledge_service_dev"

# Trigger.dev (use development keys)
TRIGGER_API_KEY="your_dev_trigger_api_key"
TRIGGER_SECRET_KEY="your_dev_trigger_secret_key"

# Firecrawl
FIRECRAWL_API_KEY="your_firecrawl_api_key"

# Supabase
SUPABASE_URL="your_supabase_url"
SUPABASE_SERVICE_KEY="your_supabase_service_key"

# OpenAI
OPENAI_API_KEY="your_openai_api_key"

# Gentic Scraper API
GENTIC_SCRAPER_URL="https://gentic.in/scrape-page"

# Development
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Database Setup

#### Using Local PostgreSQL

```bash
# Install PostgreSQL (macOS)
brew install postgresql
brew services start postgresql

# Create database
createdb knowledge_service_dev

# Enable vector extension
psql knowledge_service_dev -c "CREATE EXTENSION vector;"
```

#### Using Supabase

1. Create a new Supabase project
2. Enable the vector extension in the SQL editor
3. Use the connection string from Supabase

#### Run Migrations

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Create RPC function
psql $DATABASE_URL -f scripts/create-rpc-function.sql
```

### 4. Trigger.dev Setup

#### Install Trigger.dev CLI

```bash
npm install -g @trigger.dev/cli
```

#### Initialize Project

```bash
npx trigger.dev@beta init
```

#### Start Dev Server

```bash
npx trigger.dev@beta dev
```

### 5. Start Development Servers

#### Terminal 1: Next.js App
```bash
npm run dev
```

#### Terminal 2: Trigger.dev Dev Server
```bash
npx trigger.dev@beta dev
```

The application will be available at `http://localhost:3000`

## Project Structure

```
apps/knowledge-service/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   │   ├── trigger/       # Trigger.dev webhook
│   │   │   ├── websites/      # Website management
│   │   │   └── urls/          # URL management
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Dashboard page
│   ├── jobs/                  # Background jobs
│   │   ├── index.ts           # Job registration
│   │   └── workflows/         # Job definitions
│   └── lib/                   # Shared utilities
│       ├── db.ts              # Database client
│       ├── supabase.ts        # Supabase client
│       └── services/          # External services
├── prisma/
│   └── schema.prisma          # Database schema
├── public/                    # Static assets
├── package.json
├── next.config.js
├── trigger.config.ts
└── README.md
```

## Development Workflow

### 1. Feature Development

```bash
# Create feature branch
git checkout -b feature/new-feature

# Make changes
# ... edit files ...

# Test changes
npm run dev
npm run test

# Commit changes
git add .
git commit -m "feat: add new feature"

# Push branch
git push origin feature/new-feature
```

### 2. Database Changes

```bash
# Edit schema.prisma
# ... make changes ...

# Generate migration
npx prisma migrate dev --name describe-changes

# Update Prisma client
npx prisma generate
```

### 3. API Development

#### Create New Endpoint

```typescript
// src/app/api/example/route.ts
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // Implementation
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
```

#### Test Endpoint

```bash
curl -X GET http://localhost:3000/api/example
```

### 4. Background Job Development

#### Create New Job

```typescript
// src/jobs/workflows/exampleJob.ts
import { task } from '@trigger.dev/sdk'

export const exampleJob = task({
  id: 'example-job',
  run: async (payload: { message: string }) => {
    console.log('Example job running:', payload.message)
    // Implementation
  },
})
```

#### Register Job

```typescript
// src/jobs/index.ts
import './workflows/exampleJob'
```

#### Test Job

```typescript
// In your API route or test
import { tasks } from '@trigger.dev/sdk'
import { exampleJob } from '@/jobs/workflows/exampleJob'

await tasks.trigger(exampleJob, { message: 'Hello World' })
```

## Testing

### 1. Unit Tests

```bash
# Run tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### 2. API Testing

```bash
# Test website creation
curl -X POST http://localhost:3000/api/websites \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","tenantId":"test-tenant"}'

# Test website listing
curl -X GET "http://localhost:3000/api/websites?tenantId=test-tenant"
```

### 3. Integration Testing

```bash
# Test full workflow
npm run test:integration
```

### 4. End-to-End Testing

```bash
# Run E2E tests
npm run test:e2e
```

## Code Quality

### 1. Linting

```bash
# Run linter
npm run lint

# Fix linting issues
npm run lint:fix
```

### 2. Type Checking

```bash
# Check TypeScript
npm run type-check
```

### 3. Formatting

```bash
# Format code
npm run format

# Check formatting
npm run format:check
```

## Debugging

### 1. Application Debugging

#### Next.js Debug Mode
```bash
NODE_OPTIONS='--inspect' npm run dev
```

#### VS Code Debug Configuration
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
      "console": "integratedTerminal"
    }
  ]
}
```

### 2. Database Debugging

#### Prisma Studio
```bash
npx prisma studio
```

#### Database Logs
```bash
# Check database connection
npx prisma db pull

# View migration status
npx prisma migrate status
```

### 3. Background Job Debugging

#### Trigger.dev Logs
```bash
# View job logs
npx trigger.dev@beta logs

# View specific job
npx trigger.dev@beta logs --job-id example-job
```

#### Local Job Testing
```typescript
// Test job locally
import { exampleJob } from '@/jobs/workflows/exampleJob'

// Run job directly
await exampleJob.run({ message: 'Test' })
```

## Performance Optimization

### 1. Database Optimization

#### Query Optimization
```typescript
// Use select to limit fields
const websites = await db.website.findMany({
  select: {
    id: true,
    url: true,
    tenantId: true
  },
  where: { tenantId }
})

// Use include carefully
const website = await db.website.findUnique({
  where: { id },
  include: {
    discoveredUrls: {
      select: {
        id: true,
        url: true,
        status: true
      }
    }
  }
})
```

#### Indexing
```sql
-- Add indexes for performance
CREATE INDEX CONCURRENTLY "Website_tenantId_idx" ON "Website"("tenantId");
CREATE INDEX CONCURRENTLY "DiscoveredUrl_tenantId_idx" ON "DiscoveredUrl"("tenantId");
```

### 2. API Optimization

#### Response Caching
```typescript
// Add caching headers
export async function GET() {
  const data = await fetchData()
  
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
    }
  })
}
```

#### Request Batching
```typescript
// Batch database operations
const websites = await db.website.findMany({
  where: { tenantId: { in: tenantIds } }
})
```

### 3. Background Job Optimization

#### Job Batching
```typescript
// Use batch processing
const runs = await Promise.all(
  urls.map(url => tasks.trigger('process-url', { url }))
)
```

#### Error Handling
```typescript
// Implement retry logic
export const processUrl = task({
  id: 'process-url',
  run: async (payload) => {
    try {
      // Process URL
    } catch (error) {
      if (error.retryable) {
        throw error // Let Trigger.dev handle retry
      }
      // Log non-retryable errors
      console.error('Non-retryable error:', error)
    }
  },
})
```

## Contributing

### 1. Code Style

#### TypeScript
- Use strict type checking
- Prefer interfaces over types
- Use meaningful variable names
- Add JSDoc comments for public APIs

#### React/Next.js
- Use functional components
- Prefer hooks over class components
- Use proper error boundaries
- Implement proper loading states

#### Database
- Use Prisma for all database operations
- Add proper indexes
- Use transactions for related operations
- Validate input data

### 2. Commit Convention

```
feat: add new feature
fix: fix bug
docs: update documentation
style: code formatting
refactor: code refactoring
test: add tests
chore: maintenance tasks
```

### 3. Pull Request Process

1. Create feature branch
2. Make changes
3. Add tests
4. Update documentation
5. Create pull request
6. Address review comments
7. Merge after approval

### 4. Code Review Checklist

- [ ] Code follows style guidelines
- [ ] Tests are included
- [ ] Documentation is updated
- [ ] No breaking changes
- [ ] Performance considerations
- [ ] Security implications
- [ ] Error handling

## Troubleshooting

### Common Issues

#### 1. Database Connection Issues
```bash
# Check connection string
echo $DATABASE_URL

# Test connection
npx prisma db pull

# Reset database
npx prisma migrate reset
```

#### 2. Trigger.dev Issues
```bash
# Check API key
echo $TRIGGER_API_KEY

# Restart dev server
npx trigger.dev@beta dev

# Check job registration
npx trigger.dev@beta list
```

#### 3. Build Issues
```bash
# Clear Next.js cache
rm -rf .next

# Clear node_modules
rm -rf node_modules
npm install

# Rebuild
npm run build
```

#### 4. TypeScript Issues
```bash
# Check types
npm run type-check

# Regenerate Prisma client
npx prisma generate

# Restart TypeScript server
# In VS Code: Cmd+Shift+P -> "TypeScript: Restart TS Server"
```

### Debug Commands

```bash
# Check environment variables
npm run env:check

# Test database connection
npm run db:test

# Test API endpoints
npm run api:test

# Check job status
npm run jobs:status
```

## Resources

### Documentation
- [Next.js Documentation](https://nextjs.org/docs)
- [Trigger.dev Documentation](https://trigger.dev/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Documentation](https://supabase.com/docs)

### Tools
- [Prisma Studio](https://www.prisma.io/studio)
- [Trigger.dev Dashboard](https://cloud.trigger.dev)
- [Supabase Dashboard](https://supabase.com/dashboard)

### Community
- [Next.js Discord](https://discord.gg/nextjs)
- [Trigger.dev Discord](https://discord.gg/trigger-dev)
- [Prisma Discord](https://discord.gg/prisma)

---

## Support

For development questions:
- Check the troubleshooting section
- Review the documentation
- Create an issue in the repository
- Contact the development team

---

**Last Updated:** 2024-01-15  
**Version:** 1.0.0
