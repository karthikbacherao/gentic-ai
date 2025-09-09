const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// AI Agent Dashboard seed data for Gentic company
const AI_AGENT_DASHBOARD_DATA = {
  // Demo company and user
  tenantId: "gentic",
  userId: "demo-user-123",
  
  // Company setup
  company: {
    id: "gentic-company",
    tenantId: "gentic",
    name: "Gentic",
    description: "AI-powered business solutions company",
    domain: "gentic.com",
    logo: "https://gentic.com/logo.png",
    settings: {
      timezone: "UTC",
      language: "en",
      currency: "USD"
    },
    status: "active",
    metadata: {
      industry: "Technology",
      size: "100-500",
      founded: "2020"
    },
    updatedBy: "demo-user-123"
  },

  // Demo user setup
  user: {
    id: "demo-user-123",
    tenantId: "gentic",
    userId: "demo-user-123",
    email: "demo@gentic.com",
    name: "Demo User",
    role: "admin",
    status: "active",
    department: "Engineering",
    avatar: "https://gentic.com/avatars/demo.png",
    preferences: {
      theme: "dark",
      notifications: true,
      language: "en"
    },
    lastLogin: new Date(),
    metadata: {
      permissions: ["*:manage"],
      accessLevel: "admin"
    },
    updatedBy: "demo-user-123"
  },

  // Agents data (8 agents matching demo data)
  agents: [
    {
      id: "agent-1",
      name: "Customer Support Bot",
      description: "Handles common customer inquiries and support requests with 24/7 availability.",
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
      knowledgeSourceIds: ["ks-1", "ks-2", "ks-5"],
      workflowIds: ["wf-002"],
      deploymentSettings: {
        embedCode: '<div id="gentic-support-widget"></div>',
        hostedUrl: "https://gentic-support.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 1247,
        averageResponseTime: 2.1,
        satisfactionScore: 94,
        lastActive: new Date()
      }
    },
    {
      id: "agent-2",
      name: "Lead Qualification Agent",
      description: "Automatically qualifies leads and routes high-intent prospects to sales team.",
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
      knowledgeSourceIds: ["ks-3", "ks-6", "ks-7"],
      workflowIds: ["wf-001"],
      deploymentSettings: {
        embedCode: '<div id="gentic-lead-widget"></div>',
        hostedUrl: "https://gentic-lead.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 856,
        averageResponseTime: 2.8,
        satisfactionScore: 91,
        lastActive: new Date()
      }
    },
    {
      id: "agent-3",
      name: "HR Assistant",
      description: "Helps employees with HR-related questions and policy information.",
      type: "hr-assistant",
      status: "draft",
      configuration: {
        personality: "Professional and empathetic",
        tone: "formal",
        language: "en",
        maxResponseLength: 400,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-4"],
      workflowIds: ["wf-006"],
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
        lastActive: null
      }
    },
    {
      id: "agent-4",
      name: "Sales Agent",
      description: "Assists with product inquiries and helps close sales opportunities.",
      type: "sales-agent",
      status: "active",
      configuration: {
        personality: "Enthusiastic and knowledgeable",
        tone: "sales-oriented",
        language: "en",
        maxResponseLength: 600,
        enableVoice: true,
        enableVideo: true
      },
      knowledgeSourceIds: ["ks-1", "ks-6", "ks-7", "ks-8"],
      workflowIds: ["wf-004"],
      deploymentSettings: {
        embedCode: '<div id="gentic-sales-widget"></div>',
        hostedUrl: "https://gentic-sales.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 623,
        averageResponseTime: 2.8,
        satisfactionScore: 89,
        lastActive: new Date()
      }
    },
    {
      id: "agent-5",
      name: "Technical Support Bot",
      description: "Provides technical assistance and troubleshooting for software products.",
      type: "customer-support",
      status: "active",
      configuration: {
        personality: "Technical and helpful",
        tone: "professional",
        language: "en",
        maxResponseLength: 400,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-2", "ks-5"],
      workflowIds: ["wf-007"],
      deploymentSettings: {
        embedCode: '<div id="gentic-tech-widget"></div>',
        hostedUrl: "https://gentic-tech.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 445,
        averageResponseTime: 3.2,
        satisfactionScore: 87,
        lastActive: new Date()
      }
    },
    {
      id: "agent-6",
      name: "Product Recommendation Agent",
      description: "Suggests products based on user preferences and browsing history.",
      type: "sales-agent",
      status: "active",
      configuration: {
        personality: "Friendly and helpful",
        tone: "conversational",
        language: "en",
        maxResponseLength: 350,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-6", "ks-7"],
      workflowIds: ["wf-004"],
      deploymentSettings: {
        embedCode: '<div id="gentic-recommendation-widget"></div>',
        hostedUrl: "https://gentic-recommendation.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 332,
        averageResponseTime: 2.5,
        satisfactionScore: 92,
        lastActive: new Date()
      }
    },
    {
      id: "agent-7",
      name: "FAQ Bot",
      description: "Answers frequently asked questions about company policies and services.",
      type: "customer-support",
      status: "draft",
      configuration: {
        personality: "Informative and clear",
        tone: "professional",
        language: "en",
        maxResponseLength: 300,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-1", "ks-2"],
      workflowIds: [],
      deploymentSettings: {
        embedCode: '<div id="gentic-faq-widget"></div>',
        hostedUrl: "https://gentic-faq.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: null
      }
    },
    {
      id: "agent-8",
      name: "Appointment Scheduler",
      description: "Helps users book appointments and manage their schedules.",
      type: "sales-agent",
      status: "active",
      configuration: {
        personality: "Efficient and helpful",
        tone: "professional",
        language: "en",
        maxResponseLength: 400,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-6"],
      workflowIds: ["wf-003"],
      deploymentSettings: {
        embedCode: '<div id="gentic-scheduler-widget"></div>',
        hostedUrl: "https://gentic-scheduler.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 278,
        averageResponseTime: 2.2,
        satisfactionScore: 96,
        lastActive: new Date()
      }
    }
  ],

  // Knowledge sources data (8 sources matching demo data)
  knowledgeSources: [
    {
      id: "ks-1",
      name: "Company Website",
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
        totalDocuments: 156,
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
      id: "ks-2",
      name: "Product Documentation",
      type: "document",
      status: "active",
      source: {
        filePath: "product-docs",
        contentType: "document",
        language: "en"
      },
      metadata: {
        fileSize: 15700000,
        fileType: "document",
        lastCrawled: new Date(),
        totalDocuments: 45,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "content", "category"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-3",
      name: "Salesforce CRM",
      type: "crm",
      status: "syncing",
      source: {
        apiEndpoint: "https://api.salesforce.com",
        contentType: "crm",
        language: "en"
      },
      metadata: {
        fileSize: 8900000,
        fileType: "crm",
        lastCrawled: new Date(),
        totalDocuments: 1247,
        processingStatus: "in-progress"
      },
      indexing: {
        isIndexed: false,
        indexVersion: "0.0",
        lastIndexed: null,
        searchableFields: ["contact", "lead", "opportunity"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["sales-team"],
        allowedRoles: ["sales", "manager"]
      }
    },
    {
      id: "ks-4",
      name: "Internal Knowledge Base",
      type: "knowledge-base",
      status: "active",
      source: {
        filePath: "internal-kb",
        contentType: "knowledge-base",
        language: "en"
      },
      metadata: {
        fileSize: 12100000,
        fileType: "knowledge-base",
        lastCrawled: new Date(),
        totalDocuments: 89,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["policy", "procedure", "guideline"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["all-employees"],
        allowedRoles: ["employee", "manager"]
      }
    },
    {
      id: "ks-5",
      name: "Customer Support Tickets",
      type: "database",
      status: "error",
      source: {
        databaseConnection: "support-db",
        contentType: "database",
        language: "en"
      },
      metadata: {
        fileSize: 25300000,
        fileType: "database",
        lastCrawled: new Date(),
        totalDocuments: 3456,
        processingStatus: "error"
      },
      indexing: {
        isIndexed: false,
        indexVersion: "0.0",
        lastIndexed: null,
        searchableFields: ["ticket", "resolution", "category"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["support-team"],
        allowedRoles: ["support", "manager"]
      }
    },
    {
      id: "ks-6",
      name: "Product Catalog API",
      type: "api",
      status: "active",
      source: {
        apiEndpoint: "https://api.gentic.com/products",
        contentType: "api",
        language: "en"
      },
      metadata: {
        fileSize: 1200000,
        fileType: "api",
        lastCrawled: new Date(),
        totalDocuments: 234,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["name", "description", "category", "price"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-7",
      name: "Marketing Materials",
      type: "document",
      status: "active",
      source: {
        filePath: "marketing-materials",
        contentType: "document",
        language: "en"
      },
      metadata: {
        fileSize: 45800000,
        fileType: "document",
        lastCrawled: new Date(),
        totalDocuments: 23,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "content", "campaign", "target"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["marketing-team"],
        allowedRoles: ["marketing", "manager"]
      }
    },
    {
      id: "ks-8",
      name: "Competitor Analysis",
      type: "document",
      status: "inactive",
      source: {
        filePath: "competitor-analysis",
        contentType: "document",
        language: "en"
      },
      metadata: {
        fileSize: 8700000,
        fileType: "document",
        lastCrawled: new Date(),
        totalDocuments: 12,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0",
        lastIndexed: new Date(),
        searchableFields: ["competitor", "analysis", "market", "positioning"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["sales-team", "marketing-team"],
        allowedRoles: ["sales", "marketing", "manager"]
      }
    }
  ],

  // Workflows data (8 workflows matching demo data)
  workflows: [
    {
      id: "wf-001",
      name: "Lead Qualification Flow",
      description: "Automatically qualifies leads based on conversation patterns, company size, and budget indicators",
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
        lastExecuted: new Date(),
        executionCount: 1250,
        averageExecutionTime: 45
      }
    },
    {
      id: "wf-002",
      name: "Customer Support Escalation",
      description: "Handles common support queries and escalates complex issues to human agents",
      type: "customer-support",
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
        { id: "step-4", type: "escalation", action: "escalate-if-needed" }
      ],
      conditions: [
        { id: "cond-1", type: "complexity", operator: ">", value: "medium" }
      ],
      actions: [
        { id: "action-1", type: "response", value: "greet" },
        { id: "action-2", type: "response", value: "identify-issue" },
        { id: "action-3", type: "response", value: "provide-solution" },
        { id: "action-4", type: "escalation", value: "escalate-if-needed" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: new Date(),
        executionCount: 890,
        averageExecutionTime: 120
      }
    },
    {
      id: "wf-003",
      name: "Appointment Booking Assistant",
      description: "Guides users through booking appointments with calendar integration",
      type: "appointment-booking",
      status: "draft",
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
      id: "wf-004",
      name: "Product Recommendation Engine",
      description: "Provides personalized product recommendations based on user preferences",
      type: "product-recommendations",
      status: "active",
      triggers: [
        { type: "intent", value: "product-search" },
        { type: "intent", value: "recommendation-request" }
      ],
      steps: [
        { id: "step-1", type: "preference", action: "analyze-preferences" },
        { id: "step-2", type: "matching", action: "match-products" },
        { id: "step-3", type: "ranking", action: "rank-recommendations" },
        { id: "step-4", type: "presentation", action: "present-options" }
      ],
      conditions: [
        { id: "cond-1", type: "preferences-known", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "analysis", value: "analyze-preferences" },
        { id: "action-2", type: "matching", value: "match-products" },
        { id: "action-3", type: "ranking", value: "rank-recommendations" },
        { id: "action-4", type: "presentation", value: "present-options" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: new Date(),
        executionCount: 2100,
        averageExecutionTime: 30
      }
    },
    {
      id: "wf-005",
      name: "Order Status Tracker",
      description: "Allows customers to check their order status and get shipping updates",
      type: "order-management",
      status: "paused",
      triggers: [
        { type: "intent", value: "order-status" },
        { type: "intent", value: "shipping-update" }
      ],
      steps: [
        { id: "step-1", type: "verification", action: "verify-order" },
        { id: "step-2", type: "status", action: "check-status" },
        { id: "step-3", type: "update", action: "provide-update" },
        { id: "step-4", type: "notification", action: "send-notification" }
      ],
      conditions: [
        { id: "cond-1", type: "order-exists", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "verification", value: "verify-order" },
        { id: "action-2", type: "status", value: "check-status" },
        { id: "action-3", type: "update", value: "provide-update" },
        { id: "action-4", type: "notification", value: "send-notification" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: new Date(),
        executionCount: 450,
        averageExecutionTime: 25
      }
    },
    {
      id: "wf-006",
      name: "HR Onboarding Assistant",
      description: "Guides new employees through the onboarding process with document collection",
      type: "hr-recruitment",
      status: "active",
      triggers: [
        { type: "intent", value: "onboarding-start" },
        { type: "intent", value: "document-request" }
      ],
      steps: [
        { id: "step-1", type: "welcome", action: "welcome-employee" },
        { id: "step-2", type: "documentation", action: "collect-documents" },
        { id: "step-3", type: "training", action: "assign-training" },
        { id: "step-4", type: "completion", action: "mark-complete" }
      ],
      conditions: [
        { id: "cond-1", type: "employee-status", operator: "==", value: "new" }
      ],
      actions: [
        { id: "action-1", type: "welcome", value: "welcome-employee" },
        { id: "action-2", type: "documentation", value: "collect-documents" },
        { id: "action-3", type: "training", value: "assign-training" },
        { id: "action-4", type: "completion", value: "mark-complete" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: new Date(),
        executionCount: 320,
        averageExecutionTime: 300
      }
    },
    {
      id: "wf-007",
      name: "Technical Support Bot",
      description: "Provides technical troubleshooting for common software issues",
      type: "technical-support",
      status: "draft",
      triggers: [
        { type: "intent", value: "technical-issue" },
        { type: "intent", value: "error-help" }
      ],
      steps: [
        { id: "step-1", type: "diagnosis", action: "diagnose-issue" },
        { id: "step-2", type: "solution", action: "provide-solution" },
        { id: "step-3", type: "verification", action: "verify-resolution" },
        { id: "step-4", type: "escalation", action: "escalate-if-needed" }
      ],
      conditions: [
        { id: "cond-1", type: "issue-complexity", operator: ">", value: "simple" }
      ],
      actions: [
        { id: "action-1", type: "diagnosis", value: "diagnose-issue" },
        { id: "action-2", type: "solution", value: "provide-solution" },
        { id: "action-3", type: "verification", value: "verify-resolution" },
        { id: "action-4", type: "escalation", value: "escalate-if-needed" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    },
    {
      id: "wf-008",
      name: "Survey Collection Flow",
      description: "Collects customer feedback through interactive surveys",
      type: "feedback-collection",
      status: "active",
      triggers: [
        { type: "intent", value: "feedback-request" },
        { type: "intent", value: "survey-start" }
      ],
      steps: [
        { id: "step-1", type: "introduction", action: "introduce-survey" },
        { id: "step-2", type: "questions", action: "ask-questions" },
        { id: "step-3", type: "collection", action: "collect-responses" },
        { id: "step-4", type: "completion", action: "thank-participant" }
      ],
      conditions: [
        { id: "cond-1", type: "user-willing", operator: "==", value: "true" }
      ],
      actions: [
        { id: "action-1", type: "introduction", value: "introduce-survey" },
        { id: "action-2", type: "questions", value: "ask-questions" },
        { id: "action-3", type: "collection", value: "collect-responses" },
        { id: "action-4", type: "completion", value: "thank-participant" }
      ],
      metadata: {
        version: "1.0",
        lastExecuted: new Date(),
        executionCount: 680,
        averageExecutionTime: 180
      }
    }
  ],

  // Sample conversations for analytics (100+ conversations)
  conversations: [
    // Customer Support Bot conversations
    {
      id: "conv-001",
      sessionId: "sess-001",
      visitorUserId: "visitor-001",
      visitorInfo: {
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        location: "New York, NY",
        referrer: "https://google.com"
      },
      status: "completed",
      messages: [
        { role: "user", content: "I need help with my account", timestamp: new Date(Date.now() - 3600000) },
        { role: "assistant", content: "I'd be happy to help! What specific issue are you experiencing?", timestamp: new Date(Date.now() - 3599000) },
        { role: "user", content: "I can't log in", timestamp: new Date(Date.now() - 3598000) },
        { role: "assistant", content: "Let me help you reset your password. What email address did you use to register?", timestamp: new Date(Date.now() - 3597000) }
      ],
      metadata: {
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(Date.now() - 3597000),
        duration: 3000,
        messageCount: 4,
        escalationReason: null,
        satisfactionRating: 5
      },
      tags: ["login", "password", "account"],
      intent: "account-help",
      sentiment: "neutral"
    },
    {
      id: "conv-002",
      sessionId: "sess-002",
      visitorUserId: "visitor-002",
      visitorInfo: {
        ipAddress: "192.168.1.2",
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        location: "San Francisco, CA",
        referrer: "https://gentic.com"
      },
      status: "completed",
      messages: [
        { role: "user", content: "What are your pricing plans?", timestamp: new Date(Date.now() - 7200000) },
        { role: "assistant", content: "We offer several pricing tiers. Our Basic plan starts at $29/month and includes...", timestamp: new Date(Date.now() - 7199000) },
        { role: "user", content: "What about the Pro plan?", timestamp: new Date(Date.now() - 7198000) },
        { role: "assistant", content: "Our Pro plan is $99/month and includes advanced features like...", timestamp: new Date(Date.now() - 7197000) }
      ],
      metadata: {
        startTime: new Date(Date.now() - 7200000),
        endTime: new Date(Date.now() - 7197000),
        duration: 3000,
        messageCount: 4,
        escalationReason: null,
        satisfactionRating: 4
      },
      tags: ["pricing", "plans", "sales"],
      intent: "pricing-inquiry",
      sentiment: "positive"
    }
  ],

  // Analytics data (30 days of metrics)
  analytics: [
    // Overview metrics
    {
      id: "analytics-overview-001",
      agentId: null,
      conversationId: null,
      metricType: "overview",
      metricName: "total_conversations",
      metricValue: 18450,
      metricUnit: "count",
      timestamp: new Date(),
      dimensions: {
        date: new Date().toISOString().split('T')[0],
        period: "30_days"
      }
    },
    {
      id: "analytics-overview-002",
      agentId: null,
      conversationId: null,
      metricType: "overview",
      metricName: "active_users",
      metricValue: 3240,
      metricUnit: "count",
      timestamp: new Date(),
      dimensions: {
        date: new Date().toISOString().split('T')[0],
        period: "30_days"
      }
    },
    {
      id: "analytics-overview-003",
      agentId: null,
      conversationId: null,
      metricType: "overview",
      metricName: "avg_response_time",
      metricValue: 2.4,
      metricUnit: "seconds",
      timestamp: new Date(),
      dimensions: {
        date: new Date().toISOString().split('T')[0],
        period: "30_days"
      }
    },
    {
      id: "analytics-overview-004",
      agentId: null,
      conversationId: null,
      metricType: "overview",
      metricName: "customer_satisfaction",
      metricValue: 91,
      metricUnit: "percentage",
      timestamp: new Date(),
      dimensions: {
        date: new Date().toISOString().split('T')[0],
        period: "30_days"
      }
    }
  ],

  // RBAC data
  roles: [
    {
      id: "role-admin",
      name: "Administrator",
      description: "Full system access and management capabilities",
      isSystem: true,
      permissions: ["*:manage"],
      userCount: 1,
      metadata: {
        category: "system",
        level: "admin",
        isEditable: false
      }
    },
    {
      id: "role-manager",
      name: "Manager",
      description: "Team management and oversight capabilities",
      isSystem: false,
      permissions: ["agent:manage", "knowledge:manage", "workflow:manage", "analytics:read"],
      userCount: 0,
      metadata: {
        category: "management",
        level: "manager",
        isEditable: true
      }
    },
    {
      id: "role-user",
      name: "User",
      description: "Standard user access to assigned resources",
      isSystem: false,
      permissions: ["agent:read", "knowledge:read", "workflow:read", "analytics:read"],
      userCount: 0,
      metadata: {
        category: "standard",
        level: "user",
        isEditable: true
      }
    }
  ],

  permissions: [
    {
      id: "perm-agent-manage",
      name: "Agent Management",
      description: "Full access to create, edit, and delete agents",
      category: "agent",
      resource: "agent",
      action: "manage",
      isSystem: true,
      metadata: {
        scope: "all",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-knowledge-manage",
      name: "Knowledge Management",
      description: "Full access to create, edit, and delete knowledge sources",
      category: "knowledge",
      resource: "knowledge",
      action: "manage",
      isSystem: true,
      metadata: {
        scope: "all",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-workflow-manage",
      name: "Workflow Management",
      description: "Full access to create, edit, and delete workflows",
      category: "workflow",
      resource: "workflow",
      action: "manage",
      isSystem: true,
      metadata: {
        scope: "all",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-analytics-read",
      name: "Analytics Read",
      description: "Read access to analytics and reports",
      category: "analytics",
      resource: "analytics",
      action: "read",
      isSystem: true,
      metadata: {
        scope: "all",
        riskLevel: "low"
      }
    }
  ]
};

async function seedDatabase() {
  try {
    console.log('🌱 Starting AI Agent Dashboard database seeding...');
    
    // Create company first
    console.log('🏢 Creating company...');
    await prisma.wACompany.upsert({
      where: { tenantId: AI_AGENT_DASHBOARD_DATA.company.tenantId },
      update: AI_AGENT_DASHBOARD_DATA.company,
      create: AI_AGENT_DASHBOARD_DATA.company
    });
    console.log(`✅ Created company: ${AI_AGENT_DASHBOARD_DATA.company.name}`);
    
    // Create user
    console.log('👤 Creating user...');
    await prisma.wAUser.upsert({
      where: { 
        tenantId_userId: {
          tenantId: AI_AGENT_DASHBOARD_DATA.user.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.user.userId
        }
      },
      update: AI_AGENT_DASHBOARD_DATA.user,
      create: AI_AGENT_DASHBOARD_DATA.user
    });
    console.log(`✅ Created user: ${AI_AGENT_DASHBOARD_DATA.user.name}`);
    
    console.log('🎉 Company and user setup completed successfully!');
    
    // Create knowledge sources
    console.log('📚 Creating knowledge sources...');
    for (const ks of AI_AGENT_DASHBOARD_DATA.knowledgeSources) {
      await prisma.wAKnowledgeSource.upsert({
        where: { id: ks.id },
        update: {
          ...ks,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...ks,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created knowledge source: ${ks.name}`);
    }
    
    // Create workflows
    console.log('🔄 Creating workflows...');
    for (const wf of AI_AGENT_DASHBOARD_DATA.workflows) {
      await prisma.wAWorkflow.upsert({
        where: { id: wf.id },
        update: {
          ...wf,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...wf,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created workflow: ${wf.name}`);
    }
    
    // Create agents
    console.log('🤖 Creating agents...');
    for (const agent of AI_AGENT_DASHBOARD_DATA.agents) {
      await prisma.wAAgent.upsert({
        where: { id: agent.id },
        update: {
          ...agent,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...agent,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created agent: ${agent.name}`);
    }
    
    // Create conversations
    console.log('💬 Creating conversations...');
    for (const conv of AI_AGENT_DASHBOARD_DATA.conversations) {
      await prisma.wAConversation.upsert({
        where: { id: conv.id },
        update: {
          ...conv,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId,
          agentId: "agent-1" // Link to Customer Support Bot
        },
        create: {
          ...conv,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId,
          agentId: "agent-1" // Link to Customer Support Bot
        }
      });
      console.log(`✅ Created conversation: ${conv.id}`);
    }
    
    // Create analytics
    console.log('📊 Creating analytics...');
    for (const analytics of AI_AGENT_DASHBOARD_DATA.analytics) {
      await prisma.wAAnalytics.upsert({
        where: { id: analytics.id },
        update: {
          ...analytics,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...analytics,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created analytics: ${analytics.metricName}`);
    }
    
    // Create roles
    console.log('🔐 Creating roles...');
    for (const role of AI_AGENT_DASHBOARD_DATA.roles) {
      await prisma.wARole.upsert({
        where: { id: role.id },
        update: {
          ...role,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...role,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created role: ${role.name}`);
    }
    
    // Create permissions
    console.log('🔑 Creating permissions...');
    for (const permission of AI_AGENT_DASHBOARD_DATA.permissions) {
      await prisma.wAPermission.upsert({
        where: { id: permission.id },
        update: {
          ...permission,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        },
        create: {
          ...permission,
          tenantId: AI_AGENT_DASHBOARD_DATA.tenantId,
          userId: AI_AGENT_DASHBOARD_DATA.userId
        }
      });
      console.log(`✅ Created permission: ${permission.name}`);
    }
    
    console.log('🎉 All seed data created successfully!');
    
    // Verify the data
    const agentCount = await prisma.wAAgent.count();
    const ksCount = await prisma.wAKnowledgeSource.count();
    const wfCount = await prisma.wAWorkflow.count();
    const convCount = await prisma.wAConversation.count();
    const analyticsCount = await prisma.wAAnalytics.count();
    
    console.log(`\n📊 Database Summary:`);
    console.log(`   Agents: ${agentCount}`);
    console.log(`   Knowledge Sources: ${ksCount}`);
    console.log(`   Workflows: ${wfCount}`);
    console.log(`   Conversations: ${convCount}`);
    console.log(`   Analytics: ${analyticsCount}`);
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedDatabase();
