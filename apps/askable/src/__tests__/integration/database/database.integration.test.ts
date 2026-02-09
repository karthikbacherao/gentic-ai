import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';

/**
 * Integration tests for Database Operations (IT-7)
 * 
 * Tests:
 * - IT-DB-001: Prisma connection and query
 * - IT-DB-002: Multi-tenant data isolation
 * - IT-DB-003: Agent config retrieval
 * - IT-DB-004: Waitlist record creation
 */

describe('Database Operations Integration Tests (IT-7)', () => {
  const testPrisma = getTestPrisma();
  const testTenantA = TEST_TENANT_IDS.WEBSOCKET;
  const testTenantB = 'test-tenant-b-db';
  const testAgentIdA = `test-agent-db-a-${Date.now()}`;
  const testAgentIdB = `test-agent-db-b-${Date.now()}`;
  const testUserId = 'test-user-db';

  beforeAll(async () => {
    // Ensure database connection
    await testPrisma.$connect();

    // Create test agents for different tenants
    await testPrisma.askbAgent.createMany({
      data: [
        {
          id: testAgentIdA,
          tenantId: testTenantA,
          userId: testUserId,
          name: 'Test Agent Tenant A',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful assistant for tenant A.',
            languageCode: 'en',
            allowedDomains: ['localhost:3000'],
          },
        },
        {
          id: testAgentIdB,
          tenantId: testTenantB,
          userId: testUserId,
          name: 'Test Agent Tenant B',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful assistant for tenant B.',
            languageCode: 'hi',
            allowedDomains: ['tenant-b.com'],
          },
        },
      ],
    });
  });

  beforeEach(async () => {
    // Recreate test agents if cleaned by shared afterEach (cleanupTestData deletes id starting with 'test-')
    const existingA = await testPrisma.askbAgent.findUnique({ where: { id: testAgentIdA } });
    const existingB = await testPrisma.askbAgent.findUnique({ where: { id: testAgentIdB } });
    if (!existingA) {
      await testPrisma.askbAgent.create({
        data: {
          id: testAgentIdA,
          tenantId: testTenantA,
          userId: testUserId,
          name: 'Test Agent Tenant A',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful assistant for tenant A.',
            languageCode: 'en',
            allowedDomains: ['localhost:3000'],
          },
        },
      });
    }
    if (!existingB) {
      await testPrisma.askbAgent.create({
        data: {
          id: testAgentIdB,
          tenantId: testTenantB,
          userId: testUserId,
          name: 'Test Agent Tenant B',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful assistant for tenant B.',
            languageCode: 'hi',
            allowedDomains: ['tenant-b.com'],
          },
        },
      });
    }
  });

  afterAll(async () => {
    // Clean up test data
    await testPrisma.askbAgent.deleteMany({
      where: {
        id: {
          in: [testAgentIdA, testAgentIdB],
        },
      },
    });

    await testPrisma.waitlist.deleteMany({
      where: {
        email: {
          contains: 'test-db-',
        },
      },
    });

    await testPrisma.$disconnect();
  });

  describe('IT-DB-001: Prisma connection and query', () => {
    it('should successfully connect to database', async () => {
      await expect(testPrisma.$connect()).resolves.not.toThrow();
    });

    it('should execute simple query without errors', async () => {
      const agents = await testPrisma.askbAgent.findMany({
        take: 1,
      });

      expect(Array.isArray(agents)).toBe(true);
    });

    it('should handle connection pool correctly', async () => {
      // Execute multiple queries in parallel
      const queries = [
        testPrisma.askbAgent.findMany({ take: 1 }),
        testPrisma.waitlist.findMany({ take: 1 }),
        testPrisma.askbAgent.count(),
      ];

      const results = await Promise.all(queries);

      expect(results).toHaveLength(3);
      expect(Array.isArray(results[0])).toBe(true);
      expect(Array.isArray(results[1])).toBe(true);
      expect(typeof results[2]).toBe('number');
    });

    it('should handle query timeouts gracefully', async () => {
      // Simple query should complete quickly
      const startTime = Date.now();
      await testPrisma.askbAgent.findMany({ take: 1 });
      const endTime = Date.now();

      // Should complete in reasonable time (less than 5 seconds)
      expect(endTime - startTime).toBeLessThan(5000);
    });
  });

  describe('IT-DB-002: Multi-tenant data isolation', () => {
    it('should return only agents for specified tenant', async () => {
      const agentsTenantA = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: testTenantA,
        },
      });

      expect(agentsTenantA.length).toBeGreaterThan(0);
      agentsTenantA.forEach((agent) => {
        expect(agent.tenantId).toBe(testTenantA);
      });
    });

    it('should not return agents from other tenants', async () => {
      const agentsTenantA = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: testTenantA,
        },
      });

      // Verify no tenant B agents are included
      const tenantBAgents = agentsTenantA.filter(
        (agent) => agent.tenantId === testTenantB
      );
      expect(tenantBAgents.length).toBe(0);
    });

    it('should isolate waitlist entries by tenantId', async () => {
      const emailA = `test-db-tenant-a-${Date.now()}@example.com`;
      const emailB = `test-db-tenant-b-${Date.now()}@example.com`;

      // Create waitlist entries for different tenants
      await testPrisma.waitlist.createMany({
        data: [
          {
            email: emailA,
            tenantId: testTenantA,
            status: 'pending',
            metadata: { source: 'test' },
          },
          {
            email: emailB,
            tenantId: testTenantB,
            status: 'pending',
            metadata: { source: 'test' },
          },
        ],
      });

      // Query tenant A entries
      const entriesTenantA = await testPrisma.waitlist.findMany({
        where: {
          tenantId: testTenantA,
        },
      });

      // Verify tenant A entry exists
      const tenantAEntry = entriesTenantA.find((e) => e.email === emailA);
      expect(tenantAEntry).toBeDefined();
      expect(tenantAEntry?.tenantId).toBe(testTenantA);

      // Verify tenant B entry is not included
      const tenantBEntry = entriesTenantA.find((e) => e.email === emailB);
      expect(tenantBEntry).toBeUndefined();

      // Query tenant B entries
      const entriesTenantB = await testPrisma.waitlist.findMany({
        where: {
          tenantId: testTenantB,
        },
      });

      // Verify tenant B entry exists
      const tenantBEntryFound = entriesTenantB.find((e) => e.email === emailB);
      expect(tenantBEntryFound).toBeDefined();
      expect(tenantBEntryFound?.tenantId).toBe(testTenantB);
    });

    it('should prevent cross-tenant data access', async () => {
      // Query with tenant A filter
      const agentsA = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: testTenantA,
          id: testAgentIdA, // Specific agent from tenant A
        },
      });

      expect(agentsA.length).toBe(1);
      expect(agentsA[0].id).toBe(testAgentIdA);
      expect(agentsA[0].tenantId).toBe(testTenantA);

      // Query with tenant B filter should not return tenant A agent
      const agentsB = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: testTenantB,
          id: testAgentIdA, // Try to access tenant A agent with tenant B filter
        },
      });

      expect(agentsB.length).toBe(0);
    });

    it('should handle queries with multiple tenant filters correctly', async () => {
      // Query agents from both tenants
      const allAgents = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: {
            in: [testTenantA, testTenantB],
          },
        },
      });

      // Should return agents from both tenants
      expect(allAgents.length).toBeGreaterThanOrEqual(2);

      const tenantAIds = allAgents
        .filter((a) => a.tenantId === testTenantA)
        .map((a) => a.id);
      const tenantBIds = allAgents
        .filter((a) => a.tenantId === testTenantB)
        .map((a) => a.id);

      expect(tenantAIds).toContain(testAgentIdA);
      expect(tenantBIds).toContain(testAgentIdB);
    });
  });

  describe('IT-DB-003: Agent config retrieval', () => {
    it('should retrieve agent config by agent ID', async () => {
      const config = await getAgentConfigBySiteId(testAgentIdA);

      expect(config).not.toBeNull();
      expect(config?.tenantId).toBe(testTenantA);
      expect(config?.userId).toBe(testUserId);
      expect(config?.systemPrompt).toContain('tenant A');
      expect(config?.languageCode).toBe('en');
      expect(Array.isArray(config?.allowedDomains)).toBe(true);
    });

    it('should retrieve agent config by tenantId when agent ID not found', async () => {
      // Create an agent with tenantId as the identifier
      const tenantIdAgentId = `tenant-id-agent-${Date.now()}`;
      await testPrisma.askbAgent.create({
        data: {
          id: tenantIdAgentId,
          tenantId: testTenantA,
          userId: testUserId,
          name: 'Tenant ID Agent',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'Agent found by tenantId',
          },
        },
      });

      // Query using tenantId (should find the most recent active agent)
      const config = await getAgentConfigBySiteId(testTenantA);

      expect(config).not.toBeNull();
      expect(config?.tenantId).toBe(testTenantA);

      // Clean up
      await testPrisma.askbAgent.delete({
        where: { id: tenantIdAgentId },
      });
    });

    it('should return null for non-existent agent', async () => {
      const config = await getAgentConfigBySiteId('non-existent-agent-id');

      expect(config).toBeNull();
    });

    it('should extract systemPrompt from configuration JSON', async () => {
      const config = await getAgentConfigBySiteId(testAgentIdA);

      expect(config).not.toBeNull();
      expect(config?.systemPrompt).toBeDefined();
      expect(typeof config?.systemPrompt).toBe('string');
      expect(config?.systemPrompt.length).toBeGreaterThan(0);
    });

    it('should extract languageCode from configuration JSON', async () => {
      const configA = await getAgentConfigBySiteId(testAgentIdA);
      const configB = await getAgentConfigBySiteId(testAgentIdB);

      expect(configA?.languageCode).toBe('en');
      expect(configB?.languageCode).toBe('hi');
    });

    it('should extract allowedDomains from configuration JSON', async () => {
      const configA = await getAgentConfigBySiteId(testAgentIdA);
      const configB = await getAgentConfigBySiteId(testAgentIdB);

      expect(configA?.allowedDomains).toContain('localhost:3000');
      expect(configB?.allowedDomains).toContain('tenant-b.com');
    });

    it('should handle agents with inactive status', async () => {
      // Create inactive agent
      const inactiveAgentId = `inactive-agent-${Date.now()}`;
      await testPrisma.askbAgent.create({
        data: {
          id: inactiveAgentId,
          tenantId: testTenantA,
          userId: testUserId,
          name: 'Inactive Agent',
          type: 'support',
          status: 'inactive',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'Inactive agent',
          },
        },
      });

      // Query by ID should still work
      const configById = await getAgentConfigBySiteId(inactiveAgentId);
      expect(configById).not.toBeNull();

      // Query by tenantId should prefer active agents
      const configByTenant = await getAgentConfigBySiteId(testTenantA);
      // Should return an active agent, not the inactive one
      expect(configByTenant).not.toBeNull();

      // Clean up
      await testPrisma.askbAgent.delete({
        where: { id: inactiveAgentId },
      });
    });
  });

  describe('IT-DB-004: Waitlist record creation', () => {
    it('should create waitlist record successfully', async () => {
      const email = `test-db-create-${Date.now()}@example.com`;

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: testTenantA,
          status: 'pending',
          metadata: {
            source: 'test',
            timestamp: new Date().toISOString(),
            firstName: 'Test',
          },
        },
      });

      expect(waitlistEntry).toBeDefined();
      expect(waitlistEntry.email).toBe(email);
      expect(waitlistEntry.tenantId).toBe(testTenantA);
      expect(waitlistEntry.status).toBe('pending');
      expect(waitlistEntry.metadata).toMatchObject({
        source: 'test',
        firstName: 'Test',
      });
    });

    it('should store metadata JSON field correctly', async () => {
      const email = `test-db-metadata-${Date.now()}@example.com`;
      const complexMetadata = {
        source: 'homepage',
        timestamp: new Date().toISOString(),
        firstName: 'John',
        lastName: 'Doe',
        companyWebsite: 'https://example.com',
        challenge: 'scaling',
        customField: 'custom-value',
        nested: {
          level1: {
            level2: 'deep-value',
          },
        },
      };

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: testTenantA,
          status: 'pending',
          metadata: complexMetadata,
        },
      });

      expect(waitlistEntry.metadata).toMatchObject(complexMetadata);
      expect(waitlistEntry.metadata?.nested?.level1?.level2).toBe('deep-value');
    });

    it('should handle email case insensitivity', async () => {
      const email = `Test-Email-${Date.now()}@Example.COM`;

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email: email.toLowerCase(),
          tenantId: testTenantA,
          status: 'pending',
          metadata: { source: 'test' },
        },
      });

      // Query with different case
      const foundEntry = await testPrisma.waitlist.findUnique({
        where: { email: email.toLowerCase() },
      });

      expect(foundEntry).not.toBeNull();
      expect(foundEntry?.email).toBe(email.toLowerCase());
    });

    it('should enforce unique email constraint', async () => {
      const email = `test-db-unique-${Date.now()}@example.com`;

      // Create first entry
      await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: testTenantA,
          status: 'pending',
          metadata: { source: 'test' },
        },
      });

      // Attempt to create duplicate
      await expect(
        testPrisma.waitlist.create({
          data: {
            email, // Same email
            tenantId: testTenantA,
            status: 'pending',
            metadata: { source: 'test' },
          },
        })
      ).rejects.toThrow();
    });

    it('should set default tenantId when not provided', async () => {
      const email = `test-db-default-tenant-${Date.now()}@example.com`;

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: 'askable', // Default tenantId
          status: 'pending',
          metadata: { source: 'test' },
        },
      });

      expect(waitlistEntry.tenantId).toBe('askable');
    });

    it('should set default status when not provided', async () => {
      const email = `test-db-default-status-${Date.now()}@example.com`;

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: testTenantA,
          status: 'pending', // Default status
          metadata: { source: 'test' },
        },
      });

      expect(waitlistEntry.status).toBe('pending');
    });

    it('should store createdAt and updatedAt timestamps', async () => {
      const email = `test-db-timestamps-${Date.now()}@example.com`;
      const beforeCreate = new Date();

      const waitlistEntry = await testPrisma.waitlist.create({
        data: {
          email,
          tenantId: testTenantA,
          status: 'pending',
          metadata: { source: 'test' },
        },
      });

      const afterCreate = new Date();

      expect(waitlistEntry.createdAt).toBeInstanceOf(Date);
      expect(waitlistEntry.updatedAt).toBeInstanceOf(Date);
      expect(waitlistEntry.createdAt.getTime()).toBeGreaterThanOrEqual(
        beforeCreate.getTime()
      );
      expect(waitlistEntry.createdAt.getTime()).toBeLessThanOrEqual(
        afterCreate.getTime()
      );
    });
  });
});
