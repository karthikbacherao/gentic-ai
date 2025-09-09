const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Website Agent seed data for Gentic company
const WEBSITE_AGENT_DATA = {
  // Demo company and user
  tenantId: "gentic",
  userId: "demo-user-123",
  
  // Sample agents
  agents: [
    {
      id: "agent-customer-support",
      name: "Customer Support Agent",
      description: "A helpful customer support agent for handling common inquiries and support tickets",
      type: "customer-support",
      status: "active",
      configuration: {
        personality: "Helpful and professional",
        tone: "professional",
        language: "en",
        maxResponseLength: 500,
        enableVoice: true,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-company-info", "ks-faq", "ks-policies"],
      workflowIds: ["wf-customer-support", "wf-escalation"],
      deploymentSettings: {
        embedCode: '<div id="gentic-support-widget"></div>',
        hostedUrl: "https://gentic-support.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      }
    },
    {
      id: "agent-lead-generation",
      name: "Lead Generation Agent",
      description: "An intelligent agent for qualifying leads and capturing sales opportunities",
      type: "lead-generation",
      status: "active",
      configuration: {
        personality: "Friendly and persuasive",
        tone: "conversational",
        language: "en",
        maxResponseLength: 300,
        enableVoice: true,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-product-catalog", "ks-pricing", "ks-case-studies"],
      workflowIds: ["wf-lead-qualification", "wf-appointment-booking"],
      deploymentSettings: {
        embedCode: '<div id="gentic-lead-widget"></div>',
        hostedUrl: "https://gentic-lead.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      }
    },
    {
      id: "agent-hr-assistant",
      name: "HR Assistant Agent",
      description: "A professional HR agent for handling employee inquiries and policy questions",
      type: "hr-assistant",
      status: "active",
      configuration: {
        personality: "Professional and empathetic",
        tone: "formal",
        language: "en",
        maxResponseLength: 400,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-hr-policies", "ks-employee-handbook", "ks-benefits"],
      workflowIds: ["wf-hr-inquiry", "wf-policy-lookup"],
      deploymentSettings: {
        embedCode: '<div id="gentic-hr-widget"></div>',
        hostedUrl: "https://gentic-hr.vercel.app",
        isPublic: false,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      }
    },
    {
      id: "agent-sales-assistant",
      name: "Sales Assistant Agent",
      description: "A knowledgeable sales agent for product demos and sales inquiries",
      type: "sales-assistant",
      status: "active",
      configuration: {
        personality: "Enthusiastic and knowledgeable",
        tone: "sales-oriented",
        language: "en",
        maxResponseLength: 600,
        enableVoice: true,
        enableVideo: true
      },
      knowledgeSourceIds: ["ks-product-catalog", "ks-pricing", "ks-demos", "ks-competitors"],
      workflowIds: ["wf-sales-inquiry", "wf-demo-scheduling", "wf-competitor-analysis"],
      deploymentSettings: {
        embedCode: '<div id="gentic-sales-widget"></div>',
        hostedUrl: "https://gentic-sales.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      }
    }
  ],

  // Knowledge sources
  knowledgeSources: [
    {
      id: "ks-company-info",
      name: "Company Information",
      type: "website",
      status: "active",
      source: {
        url: "https://gentic.com",
        contentType: "website",
        language: "en"
      },
      metadata: {
        fileSize: 0,
        fileType: "website",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "content", "meta"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-faq",
      name: "Frequently Asked Questions",
      type: "document",
      status: "active",
      source: {
        filePath: "faq-document.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 1024000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["question", "answer", "category"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-policies",
      name: "Company Policies",
      type: "document",
      status: "active",
      source: {
        filePath: "policies.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 2048000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["policy", "section", "effectiveDate"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-product-catalog",
      name: "Product Catalog",
      type: "database",
      status: "active",
      source: {
        databaseConnection: "products-db",
        contentType: "database",
        language: "en"
      },
      metadata: {
        fileSize: 0,
        fileType: "database",
        lastCrawled: new Date(),
        totalDocuments: 100,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["name", "description", "features", "category"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-pricing",
      name: "Pricing Information",
      type: "document",
      status: "active",
      source: {
        filePath: "pricing-guide.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 1536000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["plan", "price", "features", "billing"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-case-studies",
      name: "Case Studies",
      type: "document",
      status: "active",
      source: {
        filePath: "case-studies.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 3072000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["company", "industry", "challenge", "solution", "results"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-hr-policies",
      name: "HR Policies",
      type: "document",
      status: "active",
      source: {
        filePath: "hr-policies.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 2560000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["policy", "procedure", "effectiveDate", "department"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["hr-team"],
        allowedRoles: ["hr", "manager"]
      }
    },
    {
      id: "ks-employee-handbook",
      name: "Employee Handbook",
      type: "document",
      status: "active",
      source: {
        filePath: "employee-handbook.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 4096000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["section", "topic", "policy", "procedure"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["all-employees"],
        allowedRoles: ["employee", "manager"]
      }
    },
    {
      id: "ks-benefits",
      name: "Employee Benefits",
      type: "document",
      status: "active",
      source: {
        filePath: "benefits-guide.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 1792000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["benefit", "plan", "coverage", "cost"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["all-employees"],
        allowedRoles: ["employee", "manager"]
      }
    },
    {
      id: "ks-demos",
      name: "Product Demos",
      type: "video",
      status: "active",
      source: {
        filePath: "product-demos",
        contentType: "video",
        language: "en"
      },
      metadata: {
        fileSize: 51200000,
        fileType: "video",
        lastCrawled: new Date(),
        totalDocuments: 5,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "description", "product", "duration"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-competitors",
      name: "Competitor Analysis",
      type: "document",
      status: "active",
      source: {
        filePath: "competitor-analysis.pdf",
        contentType: "pdf",
        language: "en"
      },
      metadata: {
        fileSize: 3584000,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["competitor", "strengths", "weaknesses", "positioning"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["sales-team", "marketing-team"],
        allowedRoles: ["sales", "marketing", "manager"]
      }
    }
  ],

  // Workflows
  workflows: [
    {
      id: "wf-customer-support",
      name: "Customer Support Flow",
      description: "Standard customer support conversation flow",
      type: "conversation-flow",
      status: "active",
      triggers: [
        { type: "intent", value: "support-request" },
        { type: "intent", value: "complaint" },
        { type: "intent", value: "question" }
      ],
      steps: [
        { id: "step-1", type: "greeting", action: "greet" },
        { id: "step-2", type: "identification", action: "identify-issue" },
        { id: "step-3", type: "resolution", action: "provide-solution" },
        { id: "step-4", type: "followup", action: "follow-up" }
      ],
      conditions: [
        { id: "cond-1", type: "complexity", operator: ">", value: "medium" }
      ],
      actions: [
        { id: "action-1", type: "response", value: "greet" },
        { id: "action-2", type: "response", value: "identify-issue" },
        { id: "action-3", type: "response", value: "provide-solution" },
        { id: "action-4", type: "response", value: "follow-up" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-escalation",
      name: "Human Escalation",
      description: "Workflow for escalating complex issues to human agents",
      type: "support-escalation",
      status: "active",
      triggers: [
        { type: "intent", value: "complex-issue" },
        { type: "intent", value: "escalation-request" },
        { type: "timeout", value: 300 }
      ],
      steps: [
        { id: "step-1", type: "notification", action: "notify-human" },
        { id: "step-2", type: "transfer", action: "transfer-chat" },
        { id: "step-3", type: "update", action: "update-ticket" }
      ],
      conditions: [
        { id: "cond-1", type: "complexity", operator: ">", value: "high" }
      ],
      actions: [
        { id: "action-1", type: "notification", value: "notify-human" },
        { id: "action-2", type: "transfer", value: "transfer-chat" },
        { id: "action-3", type: "update", value: "update-ticket" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-lead-qualification",
      name: "Lead Qualification",
      description: "Automated lead qualification and scoring workflow",
      type: "lead-qualification",
      status: "active",
      triggers: [
        { type: "intent", value: "pricing-inquiry" },
        { type: "intent", value: "demo-request" },
        { type: "intent", value: "product-question" }
      ],
      steps: [
        { id: "step-1", type: "assessment", action: "assess-intent" },
        { id: "step-2", type: "scoring", action: "score-lead" },
        { id: "step-3", type: "routing", action: "route-to-sales" },
        { id: "step-4", type: "scheduling", action: "schedule-followup" }
      ],
      conditions: [
        { id: "cond-1", type: "company-size", operator: ">", value: "50" },
        { id: "cond-2", type: "budget", operator: ">", value: "10000" }
      ],
      actions: [
        { id: "action-1", type: "assessment", value: "assess-intent" },
        { id: "action-2", type: "scoring", value: "score-lead" },
        { id: "action-3", type: "routing", value: "route-to-sales" },
        { id: "action-4", type: "scheduling", value: "schedule-followup" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-appointment-booking",
      name: "Appointment Booking",
      description: "Automated appointment scheduling workflow",
      type: "data-collection",
      status: "active",
      triggers: [
        { type: "intent", value: "booking-request" },
        { type: "intent", value: "availability-inquiry" }
      ],
      steps: [
        { id: "step-1", type: "availability", action: "check-availability" },
        { id: "step-2", type: "suggestion", action: "suggest-times" },
        { id: "step-3", type: "confirmation", action: "confirm-booking" },
        { id: "step-4", type: "calendar", action: "send-calendar" }
      ],
      conditions: [
        { id: "cond-1", type: "availability", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "availability", value: "check-availability" },
        { id: "action-2", type: "suggestion", value: "suggest-times" },
        { id: "action-3", type: "confirmation", value: "confirm-booking" },
        { id: "action-4", type: "calendar", value: "send-calendar" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-hr-inquiry",
      name: "HR Inquiry Handling",
      description: "Standard HR inquiry response workflow",
      type: "conversation-flow",
      status: "active",
      triggers: [
        { type: "intent", value: "policy-question" },
        { type: "intent", value: "benefits-inquiry" },
        { type: "intent", value: "procedure-request" }
      ],
      steps: [
        { id: "step-1", type: "identification", action: "identify-topic" },
        { id: "step-2", type: "response", action: "provide-policy" },
        { id: "step-3", type: "routing", action: "route-to-hr" },
        { id: "step-4", type: "documentation", action: "document-inquiry" }
      ],
      conditions: [
        { id: "cond-1", type: "sensitivity", operator: "==", value: "high" }
      ],
      actions: [
        { id: "action-1", type: "identification", value: "identify-topic" },
        { id: "action-2", type: "response", value: "provide-policy" },
        { id: "action-3", type: "routing", value: "route-to-hr" },
        { id: "action-4", type: "documentation", value: "document-inquiry" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-policy-lookup",
      name: "Policy Lookup",
      description: "Automated policy and procedure lookup workflow",
      type: "data-collection",
      status: "active",
      triggers: [
        { type: "intent", value: "policy-search" },
        { type: "intent", value: "procedure-request" }
      ],
      steps: [
        { id: "step-1", type: "search", action: "search-policies" },
        { id: "step-2", type: "extraction", action: "extract-relevant" },
        { id: "step-3", type: "formatting", action: "format-response" },
        { id: "step-4", type: "logging", action: "log-query" }
      ],
      conditions: [
        { id: "cond-1", type: "policy-exists", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "search", value: "search-policies" },
        { id: "action-2", type: "extraction", value: "extract-relevant" },
        { id: "action-3", type: "formatting", value: "format-response" },
        { id: "action-4", type: "logging", value: "log-query" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-sales-inquiry",
      name: "Sales Inquiry Processing",
      description: "Comprehensive sales inquiry handling workflow",
      type: "conversation-flow",
      status: "active",
      triggers: [
        { type: "intent", value: "product-inquiry" },
        { type: "intent", value: "pricing-question" },
        { type: "intent", value: "feature-request" }
      ],
      steps: [
        { id: "step-1", type: "needs", action: "identify-needs" },
        { id: "step-2", type: "presentation", action: "present-solution" },
        { id: "step-3", type: "objections", action: "handle-objections" },
        { id: "step-4", type: "closing", action: "close-opportunity" }
      ],
      conditions: [
        { id: "cond-1", type: "budget", operator: ">", value: "5000" },
        { id: "cond-2", type: "timeline", operator: "<", value: "90" }
      ],
      actions: [
        { id: "action-1", type: "needs", value: "identify-needs" },
        { id: "action-2", type: "presentation", value: "present-solution" },
        { id: "action-3", type: "objections", value: "handle-objections" },
        { id: "action-4", type: "closing", value: "close-opportunity" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-demo-scheduling",
      name: "Demo Scheduling",
      description: "Product demonstration scheduling workflow",
      type: "data-collection",
      status: "active",
      triggers: [
        { type: "intent", value: "demo-request" },
        { type: "intent", value: "trial-request" }
      ],
      steps: [
        { id: "step-1", type: "assessment", action: "assess-readiness" },
        { id: "step-2", type: "availability", action: "check-availability" },
        { id: "step-3", type: "scheduling", action: "schedule-demo" },
        { id: "step-4", type: "preparation", action: "send-preparation" }
      ],
      conditions: [
        { id: "cond-1", type: "readiness", operator: ">", value: "medium" }
      ],
      actions: [
        { id: "action-1", type: "assessment", value: "assess-readiness" },
        { id: "action-2", type: "availability", value: "check-availability" },
        { id: "action-3", type: "scheduling", value: "schedule-demo" },
        { id: "action-4", type: "preparation", value: "send-preparation" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-competitor-analysis",
      name: "Competitor Analysis",
      description: "Competitive analysis and positioning workflow",
      type: "conversation-flow",
      status: "active",
      triggers: [
        { type: "intent", value: "competitor-question" },
        { type: "intent", value: "comparison-request" }
      ],
      steps: [
        { id: "step-1", type: "identification", action: "identify-competitor" },
        { id: "step-2", type: "analysis", action: "analyze-positioning" },
        { id: "step-3", type: "presentation", action: "present-advantages" },
        { id: "step-4", type: "logging", action: "log-interest" }
      ],
      conditions: [
        { id: "cond-1", type: "competitor-known", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "identification", value: "identify-competitor" },
        { id: "action-2", type: "analysis", value: "analyze-positioning" },
        { id: "action-3", type: "presentation", value: "present-advantages" },
        { id: "action-4", type: "logging", value: "log-interest" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    }
  ]
};

async function seedDatabase() {
  try {
    console.log('🌱 Starting comprehensive database seeding...');
    
    // Step 1: Create company first
    console.log('🏢 Creating company...');
    const createdCompany = await prisma.wACompany.upsert({
      where: { id: 'company-gentic' },
      update: {
        name: 'Gentic',
        description: 'Leading AI company specializing in website agents and conversational AI solutions',
        domain: 'gentic.com',
        logo: 'https://gentic.com/logo.png',
        settings: {
          timezone: 'America/Los_Angeles',
          language: 'en',
          currency: 'USD',
          features: ['website-agents', 'conversational-ai', 'analytics', 'rbac']
        },
        status: 'active',
        metadata: {
          industry: 'Technology',
          founded: '2023',
          employees: '25-50',
          headquarters: 'San Francisco, CA'
        },
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      },
      create: {
        id: 'company-gentic',
        name: 'Gentic',
        description: 'Leading AI company specializing in website agents and conversational AI solutions',
        domain: 'gentic.com',
        logo: 'https://gentic.com/logo.png',
        settings: {
          timezone: 'America/Los_Angeles',
          language: 'en',
          currency: 'USD',
          features: ['website-agents', 'conversational-ai', 'analytics', 'rbac']
        },
        status: 'active',
        metadata: {
          industry: 'Technology',
          founded: '2023',
          employees: '25-50',
          headquarters: 'San Francisco, CA'
        },
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      }
    });
    console.log(`✅ Company created: ${createdCompany.name}`);

    // Step 2: Create user
    console.log('👤 Creating user...');
    const createdUser = await prisma.wAUser.upsert({
      where: { id: 'user-demo-admin' },
      update: {
        email: 'demo@gentic.com',
        name: 'Demo Administrator',
        role: 'admin',
        status: 'active',
        department: 'Engineering',
        avatar: 'https://gentic.com/avatars/demo-admin.png',
        preferences: {
          theme: 'dark',
          notifications: true,
          language: 'en'
        },
        lastLogin: new Date(),
        metadata: {
          title: 'Senior Software Engineer',
          skills: ['AI', 'Machine Learning', 'Full Stack Development'],
          timezone: 'America/Los_Angeles'
        },
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        userId: WEBSITE_AGENT_DATA.userId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      },
      create: {
        id: 'user-demo-admin',
        email: 'demo@gentic.com',
        name: 'Demo Administrator',
        role: 'admin',
        status: 'active',
        department: 'Engineering',
        avatar: 'https://gentic.com/avatars/demo-admin.png',
        preferences: {
          theme: 'dark',
          notifications: true,
          language: 'en'
        },
        lastLogin: new Date(),
        metadata: {
          title: 'Senior Software Engineer',
          skills: ['AI', 'Machine Learning', 'Full Stack Development'],
          timezone: 'America/Los_Angeles'
        },
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        userId: WEBSITE_AGENT_DATA.userId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      }
    });
    console.log(`✅ User created: ${createdUser.name}`);
    
    // Step 3: Create knowledge sources
    console.log('📚 Creating knowledge sources...');
    for (const ks of WEBSITE_AGENT_DATA.knowledgeSources) {
      await prisma.wAKnowledgeSource.upsert({
        where: { id: ks.id },
        update: {
          ...ks,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        },
        create: {
          ...ks,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        }
      });
      console.log(`✅ Created knowledge source: ${ks.name}`);
    }
    
    // Step 4: Create workflows
    console.log('🔄 Creating workflows...');
    for (const wf of WEBSITE_AGENT_DATA.workflows) {
      await prisma.wAWorkflow.upsert({
        where: { id: wf.id },
        update: {
          ...wf,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        },
        create: {
          ...wf,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        }
      });
      console.log(`✅ Created workflow: ${wf.name}`);
    }
    
    // Step 5: Create agents (without updatedBy field)
    console.log('🤖 Creating agents...');
    for (const agent of WEBSITE_AGENT_DATA.agents) {
      // Remove updatedBy from agent data since WAAgent doesn't have this field
      const { updatedBy, ...agentData } = agent;
      await prisma.wAAgent.upsert({
        where: { id: agent.id },
        update: {
          ...agentData,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        },
        create: {
          ...agentData,
          tenantId: WEBSITE_AGENT_DATA.tenantId,
          userId: WEBSITE_AGENT_DATA.userId
        }
      });
      console.log(`✅ Created agent: ${agent.name}`);
    }
    
    console.log('🎉 All seed data created successfully!');
    
    // Verify the data
    const companyCount = await prisma.wACompany.count();
    const userCount = await prisma.wAUser.count();
    const agentCount = await prisma.wAAgent.count();
    const ksCount = await prisma.wAKnowledgeSource.count();
    const wfCount = await prisma.wAWorkflow.count();
    
    console.log(`\n📊 Database Summary:`);
    console.log(`   Companies: ${companyCount}`);
    console.log(`   Users: ${userCount}`);
    console.log(`   Agents: ${agentCount}`);
    console.log(`   Knowledge Sources: ${ksCount}`);
    console.log(`   Workflows: ${wfCount}`);
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      meta: error.meta
    });
  } finally {
    await prisma.$disconnect();
  }
}

seedDatabase(); 