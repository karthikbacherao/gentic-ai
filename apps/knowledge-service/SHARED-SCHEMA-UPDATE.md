# Knowledge Service - Shared Schema Integration

## Overview

The knowledge-service has been updated to use the shared database schema from `/packages/database` instead of maintaining its own separate schema. This integration allows the knowledge-service to work seamlessly with the askable app and other applications in the monorepo.

## Changes Made

### 1. Database Schema Updates

#### Added to `/packages/database/prisma/schema.prisma`:

- **Updated `AskbWebsite` model**: Added relations for knowledge-service functionality
- **Updated `AskbDiscoveredUrl` model**: Added indexing status enum and relations
- **Added `AskbDocument` model**: New table for storing vector embeddings and chunks
- **Added `IndexingStatus` enum**: Status tracking for URL processing

#### Key Features:
- Multi-tenancy support with `tenantId` and `userId`
- Vector embeddings support with `Unsupported("vector(1536)")`
- AI provider tracking with `provider` field
- Proper foreign key relationships and cascading deletes
- Comprehensive indexing for performance

### 2. Knowledge Service Updates

#### Database Client:
- Updated to use shared Prisma client from `@prisma/client`
- All database operations now use `Askb` prefixed table names:
  - `db.askbWebsite` (was `db.website`)
  - `db.askbDiscoveredUrl` (was `db.discoveredUrl`)
  - `db.askbDocument` (new table)

#### API Routes Updated:
- `/api/websites/route.ts` - Website CRUD operations
- `/api/websites/[websiteId]/reindex/route.ts` - Website reindexing
- `/api/urls/[urlId]/toggle/route.ts` - URL enable/disable
- `/api/urls/[urlId]/reindex/route.ts` - URL reindexing

#### Services Updated:
- `src/lib/services/search.ts` - Vector search with new table names
- `src/lib/services/bm25-search.ts` - BM25 search integration
- `src/lib/services/firecrawl.ts` - URL discovery and storage
- `src/lib/supabase.ts` - Document upsert operations

#### Trigger.dev Jobs Updated:
- `src/jobs/workflows/processSingleUrl.ts` - URL processing
- `src/jobs/workflows/weeklyRescan.ts` - Weekly rescanning
- `src/jobs/workflows/indexWebsite.ts` - Website indexing

### 3. Package Configuration

#### Updated `package.json`:
- Changed `@prisma/client` to use `workspace:*` for shared package
- Updated database scripts to use shared schema location
- Removed separate Prisma schema file

#### Database Scripts:
```json
{
  "db:generate": "cd ../../packages/database && prisma generate",
  "db:push": "cd ../../packages/database && prisma db push",
  "db:migrate": "cd ../../packages/database && prisma migrate dev",
  "db:studio": "cd ../../packages/database && prisma studio",
  "db:reset": "cd ../../packages/database && prisma migrate reset"
}
```

## Database Schema Details

### AskbWebsite Table
```prisma
model AskbWebsite {
  id        String   @id @default(cuid())
  url       String
  tenantId  String
  userId    String
  status    String   @default("active")
  metadata  Json?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  discoveredUrls AskbDiscoveredUrl[]
  documents      AskbDocument[]

  @@index([tenantId])
  @@index([userId])
  @@index([status])
  @@unique([tenantId, url])
}
```

### AskbDiscoveredUrl Table
```prisma
model AskbDiscoveredUrl {
  id            String         @id @default(cuid())
  url           String
  websiteId     String?
  tenantId      String
  userId        String
  status        IndexingStatus @default(DISCOVERED)
  isEnabled     Boolean        @default(true)
  lastIndexed   DateTime?
  firstSeen     DateTime       @default(now())
  lastSeen      DateTime       @updatedAt
  metadata      Json?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  // Relations
  website       AskbWebsite?   @relation(fields: [websiteId], references: [id], onDelete: Cascade)
  documents     AskbDocument[]

  @@unique([tenantId, url])
  @@index([tenantId])
  @@index([userId])
  @@index([websiteId])
  @@index([status])
  @@index([isEnabled])
}
```

### AskbDocument Table
```prisma
model AskbDocument {
  id          String   @id @default(cuid())
  content     String
  embedding   Unsupported("vector(1536)")?
  metadata    Json?
  tenantId    String
  urlId       String
  websiteId   String
  provider    String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  url         AskbDiscoveredUrl @relation(fields: [urlId], references: [id], onDelete: Cascade)
  website     AskbWebsite       @relation(fields: [websiteId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@index([urlId])
  @@index([websiteId])
  @@index([provider])
}
```

### IndexingStatus Enum
```prisma
enum IndexingStatus {
  DISCOVERED  // URL discovered but not yet processed
  PROCESSING  // URL is currently being processed
  INDEXED     // URL has been successfully indexed
  ERROR       // URL processing failed
  DISABLED    // URL indexing is disabled
}
```

## Integration Benefits

1. **Unified Data Model**: Both askable and knowledge-service now use the same database schema
2. **Shared Resources**: No duplicate database connections or schema management
3. **Consistent Multi-tenancy**: Both apps use the same tenant isolation patterns
4. **Simplified Maintenance**: Single source of truth for database schema
5. **Better Performance**: Shared connection pooling and optimized queries

## Migration Notes

### For Existing Deployments:
1. Run database migration to add new tables and update existing ones
2. Update environment variables to point to shared database
3. Regenerate Prisma client from shared schema
4. Test all functionality to ensure proper integration

### For Development:
1. Use `npm run db:generate` to generate Prisma client from shared schema
2. Use `npm run db:push` to push schema changes to database
3. Use `npm run db:studio` to view database with Prisma Studio

## Next Steps

1. **Fix SearchInterface Component**: Resolve remaining linting errors in the UI component
2. **Update Documentation**: Update API documentation to reflect new table names
3. **Integration Testing**: Test the integration between askable and knowledge-service
4. **Performance Optimization**: Monitor and optimize database queries across both apps

## Files Modified

### Database Schema:
- `/packages/database/prisma/schema.prisma`

### Knowledge Service:
- `src/lib/db.ts` (no changes needed - already using shared client)
- `src/jobs/workflows/processSingleUrl.ts`
- `src/jobs/workflows/weeklyRescan.ts`
- `src/app/api/websites/route.ts`
- `src/app/api/websites/[websiteId]/reindex/route.ts`
- `src/app/api/urls/[urlId]/toggle/route.ts`
- `src/app/api/urls/[urlId]/reindex/route.ts`
- `src/lib/services/search.ts`
- `src/lib/services/bm25-search.ts`
- `src/lib/services/firecrawl.ts`
- `src/lib/supabase.ts`
- `package.json`

This integration ensures that the knowledge-service can seamlessly work with the askable app while maintaining proper data isolation and multi-tenancy support.

## Notes / TODO

- Table prefix naming: consider migrating from `Askb*` to `Ks*` (knowledge-service) for clearer ownership and future decoupling. Plan a backward-compatible migration with views or aliases, followed by Prisma schema and code updates.
- Add API to list discovered URLs by tenant/website to aid dashboards and integrations.
  - Suggested route: `GET /api/urls?tenantId=TENANT_ID&websiteId=WEBSITE_ID`
  - Query params:
    - `tenantId` (required)
    - `websiteId` (optional; when omitted, returns for all websites in tenant)
    - `status` (optional; filter by `DISCOVERED|PROCESSING|INDEXED|ERROR|DISABLED`)
    - `limit`, `cursor` (optional; pagination)
  - Example 200 response:
    ```json
    {
      "success": true,
      "items": [
        {
          "id": "url_123",
          "url": "https://example.com/docs/intro",
          "websiteId": "site_abc",
          "tenantId": "tenant-123",
          "status": "INDEXED",
          "isEnabled": true,
          "lastIndexed": "2025-09-18T10:00:00.000Z"
        }
      ],
      "nextCursor": null
    }
    ```
