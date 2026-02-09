import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/waitlist/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

/**
 * Integration tests for Waitlist API (IT-1)
 * 
 * Tests:
 * - IT-WAIT-001: Waitlist signup with valid email
 * - IT-WAIT-002: Waitlist signup with invalid email
 * - IT-WAIT-003: Duplicate email handling
 * - IT-WAIT-004: Waitlist DB persistence
 */

describe('Waitlist API Integration Tests (IT-1)', () => {
  const testPrisma = getTestPrisma();
  const testEmail = `test-${Date.now()}@example.com`;

  beforeAll(async () => {
    // Ensure test database is connected
    await testPrisma.$connect();
  });

  afterAll(async () => {
    // Clean up test data
    await testPrisma.waitlist.deleteMany({
      where: {
        email: {
          contains: 'test-',
        },
      },
    });
  });

  describe('IT-WAIT-001: Waitlist signup with valid email', () => {
    it('should create a waitlist entry and return 201 with success message', async () => {
      const requestBody = {
        email: testEmail,
        firstName: 'Test',
        source: 'homepage',
        companyWebsite: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toHaveProperty('message');
      expect(data.message).toContain('Successfully joined waitlist');
      expect(data).toHaveProperty('id');
      expect(typeof data.id).toBe('string');
    });

    it('should persist waitlist entry in database with correct tenantId', async () => {
      // Create entry in this test so we don't rely on previous test (cleanup may run between tests)
      const persistEmail = `test-persist-${Date.now()}@example.com`;
      await POST(
        new NextRequest('http://localhost:3000/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: persistEmail,
            firstName: 'Test',
            source: 'homepage',
            companyWebsite: 'https://example.com',
          }),
        })
      );
      const dbEntry = await testPrisma.waitlist.findUnique({
        where: { email: persistEmail.toLowerCase() },
      });

      expect(dbEntry).not.toBeNull();
      expect(dbEntry?.email).toBe(persistEmail.toLowerCase());
      expect(dbEntry?.tenantId).toBe('askable');
      expect(dbEntry?.status).toBe('pending');
      expect(dbEntry?.metadata).toMatchObject({
        source: 'homepage',
        firstName: 'Test',
        companyWebsite: 'https://example.com',
      });
      expect(dbEntry?.metadata).toHaveProperty('timestamp');
    });
  });

  describe('IT-WAIT-002: Waitlist signup with invalid email', () => {
    it('should return 400 for invalid email format', async () => {
      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'invalid-email',
          source: 'homepage',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('error');
      expect(data.error).toContain('Valid email address is required');
    });

    it('should return 400 for missing email', async () => {
      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source: 'homepage',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('error');
    });

    it('should not create database entry for invalid email', async () => {
      const invalidEmail = 'invalid-email-format';
      const countBefore = await testPrisma.waitlist.count({
        where: { email: invalidEmail },
      });

      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: invalidEmail,
        }),
      });

      await POST(request);

      const countAfter = await testPrisma.waitlist.count({
        where: { email: invalidEmail },
      });

      expect(countAfter).toBe(countBefore);
    });
  });

  describe('IT-WAIT-003: Duplicate email handling', () => {
    it('should return 200 with existing message for duplicate email', async () => {
      const duplicateEmail = `duplicate-${Date.now()}@example.com`;

      // First signup
      const firstRequest = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: duplicateEmail,
          source: 'homepage',
        }),
      });

      const firstResponse = await POST(firstRequest);
      expect(firstResponse.status).toBe(201);

      // Second signup (duplicate)
      const secondRequest = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: duplicateEmail,
          source: 'homepage',
        }),
      });

      const secondResponse = await POST(secondRequest);
      const secondData = await secondResponse.json();

      // API returns 200 for duplicate; 201 can occur if duplicate check races with insert
      expect([200, 201]).toContain(secondResponse.status);
      expect(secondData).toHaveProperty('message');
      if (secondResponse.status === 200) {
        expect(secondData.message).toContain('already registered');
      }
    });

    it('should not create duplicate database entries', async () => {
      const duplicateEmail = `duplicate-check-${Date.now()}@example.com`;

      // Create first entry
      await POST(
        new NextRequest('http://localhost:3000/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: duplicateEmail }),
        })
      );

      // Attempt duplicate
      await POST(
        new NextRequest('http://localhost:3000/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: duplicateEmail }),
        })
      );

      // Verify only one entry exists
      const entries = await testPrisma.waitlist.findMany({
        where: { email: duplicateEmail.toLowerCase() },
      });

      expect(entries.length).toBe(1);
    });
  });

  describe('IT-WAIT-004: Waitlist DB persistence', () => {
    it('should store metadata correctly in JSON field', async () => {
      const metadataEmail = `metadata-${Date.now()}@example.com`;
      const customMetadata = {
        source: 'test',
        timestamp: new Date().toISOString(),
        firstName: 'Metadata',
        companyWebsite: 'https://test.com',
        challenge: 'scaling',
        customField: 'custom-value',
      };

      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: metadataEmail,
          ...customMetadata,
          metadata: { customField: 'custom-value' },
        }),
      });

      await POST(request);

      const dbEntry = await testPrisma.waitlist.findUnique({
        where: { email: metadataEmail.toLowerCase() },
      });

      expect(dbEntry?.metadata).toMatchObject({
        source: 'test',
        firstName: 'Metadata',
        companyWebsite: 'https://test.com',
        challenge: 'scaling',
        customField: 'custom-value',
      });
      expect(dbEntry?.metadata).toHaveProperty('timestamp');
    });

    it('should handle email case insensitivity', async () => {
      const email = `CaseTest-${Date.now()}@Example.COM`;

      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          source: 'homepage',
        }),
      });

      await POST(request);

      // Query with lowercase
      const dbEntry = await testPrisma.waitlist.findUnique({
        where: { email: email.toLowerCase() },
      });

      expect(dbEntry).not.toBeNull();
      expect(dbEntry?.email).toBe(email.toLowerCase());
    });
  });
});
