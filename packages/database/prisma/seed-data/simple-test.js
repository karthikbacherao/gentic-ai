#!/usr/bin/env node

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function simpleTest() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test 1: Check if we can connect
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test 2: Check if WACompany table exists and is accessible
    console.log('🏢 Testing WACompany table...');
    const companyCount = await prisma.wACompany.count();
    console.log(`✅ WACompany table accessible, current count: ${companyCount}`);
    
    // Test 3: Check if WAUser table exists and is accessible
    console.log('👤 Testing WAUser table...');
    const userCount = await prisma.wAUser.count();
    console.log(`✅ WAUser table accessible, current count: ${userCount}`);
    
    // Test 4: Check if WAAgent table exists and is accessible
    console.log('🤖 Testing WAAgent table...');
    const agentCount = await prisma.wAAgent.count();
    console.log(`✅ WAAgent table accessible, current count: ${agentCount}`);
    
    // Test 5: Try to create a simple company record
    console.log('🏢 Testing company creation...');
    const testCompany = await prisma.wACompany.upsert({
      where: { id: 'test-company-123' },
      update: {
        name: 'Test Company Updated',
        tenantId: 'test-tenant',
        updatedBy: 'test-user'
      },
      create: {
        id: 'test-company-123',
        name: 'Test Company',
        tenantId: 'test-tenant',
        description: 'A test company for database testing',
        settings: {},
        status: 'active',
        metadata: {},
        updatedBy: 'test-user'
      }
    });
    console.log(`✅ Company created/updated: ${testCompany.name}`);
    
    // Test 6: Try to create a simple user record
    console.log('👤 Testing user creation...');
    const testUser = await prisma.wAUser.upsert({
      where: { id: 'test-user-123' },
      update: {
        name: 'Test User Updated',
        email: 'test@example.com',
        tenantId: 'test-tenant',
        userId: 'test-user',
        updatedBy: 'test-user'
      },
      create: {
        id: 'test-user-123',
        name: 'Test User',
        email: 'test@example.com',
        tenantId: 'test-tenant',
        userId: 'test-user',
        role: 'user',
        status: 'active',
        preferences: {},
        metadata: {},
        updatedBy: 'test-user'
      }
    });
    console.log(`✅ User created/updated: ${testUser.name}`);
    
    // Test 7: Try to create a simple agent record
    console.log('🤖 Testing agent creation...');
    const testAgent = await prisma.wAAgent.upsert({
      where: { id: 'test-agent-123' },
      update: {
        name: 'Test Agent Updated',
        tenantId: 'test-tenant',
        userId: 'test-user'
      },
      create: {
        id: 'test-agent-123',
        name: 'Test Agent',
        description: 'A test agent for database testing',
        type: 'customer-support',
        status: 'draft',
        tenantId: 'test-tenant',
        userId: 'test-user',
        configuration: {
          personality: 'Helpful',
          tone: 'professional',
          language: 'en',
          maxResponseLength: 500,
          enableVoice: false,
          enableVideo: false
        },
        knowledgeSourceIds: [],
        workflowIds: [],
        deploymentSettings: {
          embedCode: '',
          isPublic: false,
          allowedDomains: []
        },
        performanceMetrics: {
          totalConversations: 0,
          averageResponseTime: 0,
          satisfactionScore: 0,
          lastActive: new Date()
        }
      }
    });
    console.log(`✅ Agent created/updated: ${testAgent.name}`);
    
    // Test 8: Clean up test data
    console.log('🧹 Cleaning up test data...');
    await prisma.wAAgent.delete({ where: { id: 'test-agent-123' } });
    await prisma.wAUser.delete({ where: { id: 'test-user-123' } });
    await prisma.wACompany.delete({ where: { id: 'test-company-123' } });
    console.log('✅ Test data cleaned up');
    
    console.log('\n🎉 All tests passed! Database is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      meta: error.meta
    });
  } finally {
    await prisma.$disconnect();
  }
}

simpleTest();
