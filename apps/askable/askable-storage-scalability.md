# Askable Storage & Scalability Documentation

| Version | Status | Last Updated |
|---------|--------|--------------|
| 0.1.0 | ⚠️ Partial | January 2025 |

---

## Executive Summary

The Askable platform is currently at version 0.1.0 with partial storage and scalability implementation. Core storage systems including Redis (Upstash) for session management, Supabase PostgreSQL with pgvector extension for vector embeddings, Prisma ORM for database access, and Trigger.dev for background job processing are implemented and operational. The platform features a robust multi-tenant architecture with tenant isolation at both database and application levels, ensuring data security and separation. However, significant scalability enhancements remain to be implemented including horizontal scaling for WebSocket servers with load balancing, data partitioning strategies for large-scale deployments, database connection pooling and read replicas, and comprehensive data archival and lifecycle management. These improvements are essential for supporting enterprise-scale deployments with thousands of concurrent users and millions of conversations.

---

## Detailed Overview

| Component | Status | Version | Key Features |
|-----------|--------|---------|--------------|
| **Session Storage** | ✅ Production | 0.1.0 | Redis (Upstash), 1-hour TTL, quota management, session isolation |
| **Vector Storage** | ✅ Production | 0.1.0 | Supabase PostgreSQL with pgvector, semantic search, multi-tenant |
| **Primary Database** | ✅ Production | 0.1.0 | Supabase PostgreSQL, Prisma ORM, multi-tenant schema, ACID compliance |
| **Background Jobs** | ✅ Production | 0.1.0 | Trigger.dev integration, reliable job processing, scheduled tasks, retry logic |
| **Multi-tenant Architecture** | ✅ Production | 0.1.0 | Tenant isolation, tenantId scoping, RBAC, data separation |
| **Horizontal Scaling** | ❌ Not Started | - | No load balancing, single WebSocket server instance, no connection distribution |
| **Data Partitioning** | ❌ Not Started | - | No partitioning strategies, single database instance, no sharding |
| **Connection Pooling** | ❌ Not Started | - | No database connection pooling, no connection reuse, potential connection exhaustion |
| **Read Replicas** | ❌ Not Started | - | No read replicas, all queries to primary database, no read/write splitting |
| **Data Archival** | ❌ Not Started | - | No archival system, no lifecycle management, data accumulates indefinitely |
| **Backup & Recovery** | ⚠️ Partial | 0.1.0 | Supabase automated backups, no custom backup strategy, no point-in-time recovery |

---

## Features Roadmap

### Version 0.2.0 (Next Release)

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-STOR-2-1** | **Horizontal Scaling** | High | ❌ Not Started | Implement load balancing and connection distribution for WebSocket servers | Load balancer setup, session affinity, health checks, failover |
| **AS-STOR-2-2** | **Data Partitioning** | High | ❌ Not Started | Implement data partitioning strategies for large-scale deployments | Partitioning by tenantId, date-based partitioning, table partitioning |
| **AS-STOR-2-3** | **Database Connection Pooling** | High | ❌ Not Started | Implement connection pooling for improved performance and resource management | Pool configuration, connection reuse, pool monitoring, pool sizing |
| **AS-STOR-2-4** | **Read Replicas** | Medium | ❌ Not Started | Implement read replicas for improved read performance | Replica setup, read/write splitting, replication lag monitoring |
| **AS-STOR-2-5** | **Data Archival** | Medium | ❌ Not Started | Implement data archival and lifecycle management for old data | Archival policies, automated archival, cold storage, data retention |

### Version 0.3.0 (Future Release)

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-STOR-3-1** | **Database Sharding** | High | ❌ Not Started | Implement database sharding for extreme scale | Shard key selection, shard routing, cross-shard queries, shard rebalancing |
| **AS-STOR-3-2** | **Auto-scaling** | High | ❌ Not Started | Implement automatic scaling based on load | Auto-scaling policies, metrics-based scaling, predictive scaling |
| **AS-STOR-3-3** | **Distributed Caching** | Medium | ❌ Not Started | Implement distributed caching layer | Cache distribution, cache coherence, cache invalidation, cache warming |
| **AS-STOR-3-4** | **Data Compression** | Medium | ❌ Not Started | Implement data compression for storage optimization | Compression algorithms, compression ratios, decompression performance |
| **AS-STOR-3-5** | **Disaster Recovery** | Medium | ❌ Not Started | Implement comprehensive disaster recovery | Backup strategies, recovery procedures, RTO/RPO targets, failover testing |

---

## Detailed Feature Specifications

### Version 0.2.0 Features

#### AS-STOR-2-1: Horizontal Scaling

**Objective**: Implement horizontal scaling for WebSocket servers with load balancing and connection distribution to support thousands of concurrent connections.

**Current State**: 
- Single WebSocket server instance
- No load balancing
- No connection distribution
- Limited to single server capacity
- No failover mechanism

**Implementation Requirements**:
- **Load Balancer Setup**:
  - Choose load balancer (Nginx, HAProxy, AWS ALB, Cloudflare)
  - Configure WebSocket protocol support (HTTP/1.1 Upgrade)
  - Set up SSL termination
  - Configure health checks
  - Set up multiple backend servers
  
- **Session Affinity (Sticky Sessions)**:
  - Implement session affinity for WebSocket connections
  - Use consistent hashing or IP-based routing
  - Handle session migration on server failure
  - Maintain connection state during failover
  - Session affinity configuration
  
- **Health Checks**:
  - Implement health check endpoints
  - Monitor server health (CPU, memory, connections)
  - Automatic unhealthy server removal
  - Health check intervals and thresholds
  - Recovery detection and server re-addition
  
- **Connection Distribution**:
  - Distribute connections across servers
  - Load balancing algorithms (round-robin, least connections, weighted)
  - Connection count monitoring per server
  - Automatic rebalancing
  - Connection limit per server
  
- **Failover & High Availability**:
  - Automatic failover on server failure
  - Graceful server shutdown
  - Connection migration strategies
  - Zero-downtime deployments
  - Disaster recovery procedures

**Success Criteria**:
- Support 10,000+ concurrent connections across servers
- Zero connection loss during failover
- Load balanced across all servers
- Health checks functional
- Automatic failover operational

**Files to Create/Modify**:
- `apps/askable/ws-server.js` - Add health check endpoint
- `apps/askable/src/lib/websocket/health-check.ts` - Health check implementation
- `apps/askable/nginx.conf` or load balancer configuration
- `apps/askable/src/lib/websocket/session-affinity.ts` - Session affinity logic
- Deployment configuration for multiple server instances
- Monitoring and alerting for server health

**Load Balancer Configuration Example**:
```nginx
# nginx.conf
upstream websocket_backend {
    least_conn;
    server ws1.example.com:8080;
    server ws2.example.com:8080;
    server ws3.example.com:8080;
}

server {
    location /ws {
        proxy_pass http://websocket_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 3600s;
    }
}
```

---

#### AS-STOR-2-2: Data Partitioning

**Objective**: Implement data partitioning strategies to support large-scale deployments with millions of records and improve query performance.

**Current State**: 
- Single database instance
- No partitioning
- All data in single tables
- Potential performance degradation with large datasets
- No data distribution

**Implementation Requirements**:
- **Partitioning Strategy Design**:
  - Choose partitioning method (range, hash, list, composite)
  - Identify partition key (tenantId, date, or composite)
  - Design partition schema
  - Plan partition maintenance
  - Design partition pruning for queries
  
- **Tenant-based Partitioning**:
  - Partition by tenantId for multi-tenant isolation
  - Hash partitioning for even distribution
  - Partition key in all queries
  - Tenant data isolation maintained
  - Cross-partition query handling
  
- **Date-based Partitioning**:
  - Partition by date (monthly, quarterly, yearly)
  - Automatic partition creation
  - Old partition archival
  - Time-based query optimization
  - Partition maintenance jobs
  
- **Table Partitioning**:
  - Partition large tables (Conversations, Analytics, AuditLogs)
  - PostgreSQL native partitioning
  - Partition indexes
  - Partition statistics
  - Query optimization for partitioned tables
  
- **Partition Management**:
  - Automatic partition creation
  - Partition archival and deletion
  - Partition monitoring
  - Partition rebalancing
  - Partition maintenance scripts

**Success Criteria**:
- Support 100+ tenants with millions of records
- Query performance improvement > 50% for partitioned tables
- Automatic partition management operational
- Zero data loss during partitioning
- Partition maintenance automated

**Files to Create/Modify**:
- Database migration scripts for partitioning
- `apps/askable/src/lib/db/partition-manager.ts` - Partition management utilities
- `apps/askable/src/lib/db/partition-utils.ts` - Partition utility functions
- Prisma schema updates for partitioned tables
- Partition maintenance jobs (Trigger.dev)
- Query optimization for partitioned tables

**Partitioning Example**:
```sql
-- PostgreSQL native partitioning
CREATE TABLE conversations (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    sessionId TEXT NOT NULL,
    createdAt TIMESTAMP NOT NULL,
    -- other columns
) PARTITION BY RANGE (createdAt);

-- Create monthly partitions
CREATE TABLE conversations_2025_01 PARTITION OF conversations
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE conversations_2025_02 PARTITION OF conversations
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
```

---

#### AS-STOR-2-3: Database Connection Pooling

**Objective**: Implement database connection pooling to improve performance, reduce connection overhead, and prevent connection exhaustion.

**Current State**: 
- No connection pooling
- New connection for each request
- Potential connection exhaustion
- High connection overhead
- No connection reuse

**Implementation Requirements**:
- **Pool Configuration**:
  - Configure pool size (min, max)
  - Set connection timeout
  - Configure idle timeout
  - Set up connection retry logic
  - Configure pool monitoring
  
- **Connection Management**:
  - Acquire connection from pool
  - Return connection to pool
  - Handle connection failures
  - Connection health checks
  - Connection cleanup
  
- **Pool Monitoring**:
  - Monitor pool size and utilization
  - Track connection wait times
  - Monitor connection failures
  - Alert on pool exhaustion
  - Pool performance metrics
  
- **Prisma Connection Pooling**:
  - Configure Prisma connection pool
  - Use connection string with pool parameters
  - Optimize pool for read/write workloads
  - Handle connection errors gracefully
  - Pool configuration per environment

**Success Criteria**:
- Connection pool operational
- Connection reuse > 90%
- Connection wait time < 10ms (p95)
- Zero connection exhaustion errors
- Pool utilization optimized

**Files to Create/Modify**:
- `apps/askable/src/lib/db/pool-manager.ts` - Connection pool manager
- `apps/askable/src/lib/db/connection-pool.ts` - Pool implementation
- Prisma client configuration
- Environment variables for pool configuration
- Pool monitoring and alerting

**Connection Pool Configuration**:
```typescript
// Prisma connection string with pool parameters
DATABASE_URL="postgresql://user:password@host:5432/db?connection_limit=20&pool_timeout=10"

// Or use Prisma connection pooling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  // Connection pool configuration
  log: ['query', 'error', 'warn'],
});
```

---

#### 4. Read Replicas

**Objective**: Implement read replicas to improve read performance, distribute database load, and enable read/write splitting.

**Current State**: 
- Single database instance
- All queries (read/write) to primary database
- No read/write splitting
- Limited read capacity
- No replication

**Implementation Requirements**:
- **Replica Setup**:
  - Configure database replication (PostgreSQL streaming replication)
  - Set up read replicas
  - Configure replication lag monitoring
  - Set up automatic failover
  - Configure replica health checks
  
- **Read/Write Splitting**:
  - Route reads to replicas
  - Route writes to primary
  - Handle replication lag
  - Automatic failover to primary if replica fails
  - Load balancing across replicas
  
- **Replication Lag Monitoring**:
  - Monitor replication lag
  - Alert on high lag
  - Handle stale read scenarios
  - Replication lag thresholds
  - Automatic replica replacement
  
- **Prisma Read Replica Support**:
  - Configure Prisma for read replicas
  - Use separate connection strings
  - Implement read/write splitting logic
  - Handle replica failures
  - Optimize query routing

**Success Criteria**:
- Read replicas operational
- Read performance improvement > 40%
- Replication lag < 1 second
- Automatic failover working
- Read/write splitting functional

**Files to Create/Modify**:
- `apps/askable/src/lib/db/replica-manager.ts` - Replica management
- `apps/askable/src/lib/db/read-write-split.ts` - Read/write splitting logic
- Prisma client configuration for replicas
- Replication lag monitoring
- Replica health checks

**Read Replica Configuration**:
```typescript
// Prisma with read replicas
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL, // Primary (writes)
    },
  },
});

const readReplica = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_READ_REPLICA_URL, // Replica (reads)
    },
  },
});

// Read/write splitting
async function queryWithReplica<T>(
  query: (client: PrismaClient) => Promise<T>,
  useReplica: boolean = true
): Promise<T> {
  const client = useReplica ? readReplica : prisma;
  return query(client);
}
```

---

#### AS-STOR-2-5: Data Archival

**Objective**: Implement data archival and lifecycle management to automatically archive old data, reduce database size, and maintain performance.

**Current State**: 
- No archival system
- Data accumulates indefinitely
- No lifecycle management
- Database size grows continuously
- No data retention policies

**Implementation Requirements**:
- **Archival Strategy Design**:
  - Define archival policies (retention periods)
  - Identify data to archive (conversations, sessions, analytics, audit logs)
  - Design archival format (compressed, structured)
  - Plan archival storage (S3, cold storage)
  - Design data retrieval for archived data
  
- **Automated Archival**:
  - Scheduled archival jobs (Trigger.dev)
  - Automatic archival based on age
  - Batch archival for efficiency
  - Archival progress tracking
  - Archival error handling and retry
  
- **Cold Storage**:
  - Move archived data to cold storage (S3 Glacier, etc.)
  - Compress archived data
  - Index archived data for retrieval
  - Archive metadata storage
  - Archive retrieval API
  
- **Data Retention Policies**:
  - Define retention periods per data type
  - Automatic deletion after retention period
  - Compliance with data retention requirements
  - Data deletion workflows
  - Audit trail for deletions
  
- **Lifecycle Management**:
  - Hot data (recent, frequently accessed)
  - Warm data (older, less frequently accessed)
  - Cold data (archived, rarely accessed)
  - Automatic data tiering
  - Data lifecycle monitoring

**Success Criteria**:
- Automated archival operational
- Database size reduction > 50% for old data
- Archival jobs run successfully
- Archived data retrievable
- Data retention policies enforced

**Files to Create/Modify**:
- `apps/askable/src/lib/archival/archival-manager.ts` - Archival manager
- `apps/askable/src/lib/archival/archival-policies.ts` - Retention policies
- `apps/askable/src/lib/archival/cold-storage.ts` - Cold storage integration
- `apps/askable/src/jobs/archival/archive-conversations.ts` - Archival job
- `apps/askable/src/jobs/archival/archive-sessions.ts` - Session archival
- `apps/askable/src/app/api/archives/retrieve/route.ts` - Archive retrieval API

**Archival Policy Example**:
```typescript
const archivalPolicies = {
  conversations: {
    retentionDays: 90, // Keep in hot storage for 90 days
    archiveAfterDays: 90, // Archive after 90 days
    deleteAfterDays: 365, // Delete after 1 year
  },
  sessions: {
    retentionDays: 30,
    archiveAfterDays: 30,
    deleteAfterDays: 180,
  },
  auditLogs: {
    retentionDays: 365, // Keep for compliance
    archiveAfterDays: 365,
    deleteAfterDays: 2555, // 7 years for compliance
  },
};
```

---

### Version 0.3.0 Features

#### AS-STOR-3-1: Database Sharding

**Objective**: Implement database sharding for extreme scale, distributing data across multiple database instances.

**Implementation Requirements**:
- **Shard Key Selection**:
  - Choose shard key (tenantId, geographic region, etc.)
  - Design shard distribution strategy
  - Plan shard routing logic
  - Handle cross-shard queries
  - Design shard rebalancing
  
- **Shard Routing**:
  - Implement shard router
  - Route queries to correct shard
  - Handle shard discovery
  - Cross-shard query aggregation
  - Shard failover
  
- **Shard Management**:
  - Shard creation and deletion
  - Shard rebalancing
  - Shard monitoring
  - Shard health checks
  - Automatic shard scaling

**Success Criteria**:
- Database sharding operational
- Support for 1000+ shards
- Shard routing functional
- Cross-shard queries working
- Shard rebalancing automated

---

#### AS-STOR-3-2: Auto-scaling

**Objective**: Implement automatic scaling based on load to optimize resource usage and costs.

**Implementation Requirements**:
- **Scaling Policies**:
  - Define scaling metrics (CPU, memory, connections, requests)
  - Set scaling thresholds
  - Configure scaling rules (scale up/down)
  - Set minimum and maximum instances
  - Configure cooldown periods
  
- **Metrics-based Scaling**:
  - Monitor key metrics
  - Trigger scaling based on metrics
  - Predictive scaling
  - Cost optimization
  - Scaling notifications
  
- **Scaling Implementation**:
  - Auto-scaling for WebSocket servers
  - Auto-scaling for API servers
  - Auto-scaling for background workers
  - Database auto-scaling
  - Storage auto-scaling

**Success Criteria**:
- Auto-scaling operational
- Automatic scale up/down working
- Cost optimization achieved
- Performance maintained
- Scaling notifications functional

---

#### AS-STOR-3-3: Distributed Caching

**Objective**: Implement distributed caching layer for improved performance and reduced database load.

**Implementation Requirements**:
- **Cache Distribution**:
  - Distributed cache setup (Redis Cluster, Memcached)
  - Cache node management
  - Cache replication
  - Cache failover
  - Cache load balancing
  
- **Cache Coherence**:
  - Cache invalidation strategies
  - Cache synchronization
  - Cache versioning
  - Cache consistency
  - Cache conflict resolution
  
- **Cache Optimization**:
  - Cache warming
  - Cache preloading
  - Cache analytics
  - Cache performance tuning
  - Cache capacity planning

**Success Criteria**:
- Distributed caching operational
- Cache hit rate > 85%
- Cache coherence maintained
- Performance improvement > 60%
- Cache failover working

---

#### AS-STOR-3-4: Data Compression

**Objective**: Implement data compression to optimize storage usage and reduce costs.

**Implementation Requirements**:
- **Compression Algorithms**:
  - Choose compression algorithms (gzip, zstd, lz4)
  - Implement compression for large data
  - Compression ratio optimization
  - Decompression performance
  - Compression level configuration
  
- **Storage Optimization**:
  - Compress archived data
  - Compress large text fields
  - Compress vector embeddings
  - Compress audit logs
  - Storage cost reduction

**Success Criteria**:
- Data compression operational
- Storage reduction > 50%
- Compression performance acceptable
- Decompression fast
- Cost reduction achieved

---

#### AS-STOR-3-5: Disaster Recovery

**Objective**: Implement comprehensive disaster recovery procedures to ensure business continuity.

**Implementation Requirements**:
- **Backup Strategies**:
  - Automated daily backups
  - Point-in-time recovery
  - Cross-region backups
  - Backup verification
  - Backup retention policies
  
- **Recovery Procedures**:
  - Recovery time objectives (RTO)
  - Recovery point objectives (RPO)
  - Disaster recovery runbooks
  - Failover procedures
  - Data restoration procedures
  
- **Testing**:
  - Regular disaster recovery testing
  - Failover testing
  - Backup restoration testing
  - Recovery time measurement
  - Documentation updates

**Success Criteria**:
- Disaster recovery operational
- RTO < 4 hours
- RPO < 1 hour
- Regular testing completed
- Recovery procedures documented

---

## Storage Architecture

### Current Storage Stack

```
┌─────────────────────────────────────────────────────────┐
│                    Application Layer                     │
│  (Next.js API Routes, WebSocket Server, Widgets)       │
└────────────────────┬──────────────────────────────────┘
                      │
        ┌─────────────┼─────────────┐
        │             │             │
        ▼             ▼             ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Redis      │ │  PostgreSQL  │ │  Trigger.dev │
│  (Upstash)   │ │  (Supabase)   │ │  (Jobs)      │
│              │ │               │ │               │
│ - Sessions   │ │ - Primary DB  │ │ - Background │
│ - Quota      │ │ - Vector Store │ │   Jobs        │
│ - TTL: 1hr   │ │ - pgvector    │ │ - Scheduling │
└──────────────┘ └──────────────┘ └──────────────┘
```

### Target Storage Stack (v0.2.0)

```
┌─────────────────────────────────────────────────────────┐
│              Load Balancer (Nginx/HAProxy)               │
└────────────────────┬──────────────────────────────────┘
                      │
        ┌─────────────┼─────────────┐
        │             │             │
        ▼             ▼             ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Redis      │ │  PostgreSQL   │ │  Trigger.dev │
│  (Upstash)   │ │  (Supabase)   │ │  (Jobs)      │
│              │ │               │ │               │
│ - Sessions   │ │ - Primary DB  │ │ - Background │
│ - Quota      │ │ - Read Replica│ │   Jobs        │
│ - Cache      │ │ - Partitioned │ │ - Archival   │
│ - Pool       │ │ - Pooled      │ │   Jobs        │
└──────────────┘ └──────────────┘ └──────────────┘
                      │
                      ▼
              ┌──────────────┐
              │  Cold Storage │
              │  (S3/Glacier) │
              │               │
              │ - Archived    │
              │   Data        │
              └──────────────┘
```

---

## Scalability Targets

### Current Capacity

| Metric | Current | Target (v0.2.0) | Target (v0.3.0) |
|--------|---------|------------------|-----------------|
| **Concurrent Connections** | ~100 | 10,000+ | 100,000+ |
| **Database Size** | < 10GB | < 100GB | < 1TB |
| **Queries per Second** | ~100 | 1,000+ | 10,000+ |
| **Tenants Supported** | < 10 | 100+ | 1,000+ |
| **Conversations per Day** | < 1,000 | 100,000+ | 1,000,000+ |

### Performance Targets

| Metric | Current | Target (v0.2.0) | Target (v0.3.0) |
|--------|---------|------------------|-----------------|
| **Database Query Time (p95)** | ~150ms | < 50ms | < 30ms |
| **Connection Establishment** | 2-5s | < 1s | < 500ms |
| **Cache Hit Rate** | 0% | > 80% | > 90% |
| **Replication Lag** | N/A | < 1s | < 500ms |
| **Archival Job Duration** | N/A | < 1 hour | < 30 min |

---

## Implementation Notes

- All scalability improvements must maintain multi-tenant isolation
- Data partitioning should not compromise query performance
- Connection pooling should be optimized per environment
- Read replicas should handle replication lag gracefully
- Archival should be reversible for data retrieval
- All scalability features should be monitored and alertable
- Disaster recovery procedures should be tested regularly
- Performance should be measured before and after improvements
- Cost optimization should be considered in all scalability decisions

---

**Last Updated:** January 2025  
**Maintained By:** Askable Development Team
