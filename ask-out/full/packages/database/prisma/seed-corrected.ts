import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Website Agent seed data for Gentic company
const WEBSITE_AGENT_DATA = {
  // Demo company and user
  tenantId: "gentic",
  userId: "demo-user-123",
  
  // Company data
  company: {
    id: "company-gentic",
    name: "Gentic",
    description: "Leading AI company specializing in website agents and conversational AI solutions",
    domain: "gentic.com",
    logo: "https://gentic.com/logo.png",
    settings: {
      timezone: "America/Los_Angeles",
      language: "en",
      currency: "USD",
      features: ["website-agents", "conversational-ai", "analytics", "rbac"]
    },
    status: "active",
    metadata: {
      industry: "Technology",
      founded: "2023",
      employees: "25-50",
      headquarters: "San Francisco, CA"
    }
  },

  // User data
  user: {
    id: "user-demo-admin",
    email: "demo@gentic.com",
    name: "Demo Administrator",
    role: "admin",
    status: "active",
    department: "Engineering",
    avatar: "https://gentic.com/avatars/demo-admin.png",
    preferences: {
      theme: "dark",
      notifications: true,
      language: "en"
    },
    lastLogin: new Date(),
    metadata: {
      title: "Senior Software Engineer",
      skills: ["AI", "Machine Learning", "Full Stack Development"],
      timezone: "America/Los_Angeles"
    }
  },
  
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
      knowledgeSourceIds: ["ks-company-faq", "ks-product-docs"],
      workflowIds: ["wf-support-escalation"],
      deploymentSettings: {
        embedCode: '<div id="gentic-support-widget"></div>',
        hostedUrl: "https://gentic-support.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 156,
        averageResponseTime: 2.3,
        satisfactionScore: 4.7,
        lastActive: new Date()
      }
    },
    {
      id: "agent-lead-qualification",
      name: "Lead Qualification Bot",
      description: "Automated lead qualification and sales assistant for website visitors",
      type: "lead-generation",
      status: "active",
      configuration: {
        personality: "Friendly and engaging",
        tone: "friendly",
        language: "en",
        maxResponseLength: 300,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-product-docs", "ks-pricing-info"],
      workflowIds: ["wf-lead-qualification"],
      deploymentSettings: {
        embedCode: '<div id="gentic-lead-widget"></div>',
        hostedUrl: "https://gentic-lead.vercel.app",
        isPublic: true,
        allowedDomains: ["gentic.com", "localhost:3000"]
      },
      performanceMetrics: {
        totalConversations: 89,
        averageResponseTime: 1.8,
        satisfactionScore: 4.5,
        lastActive: new Date()
      }
    },
    {
      id: "agent-hr-assistant",
      name: "HR Assistant",
      description: "Human resources assistant for employee inquiries and policy questions",
      type: "hr-assistant",
      status: "draft",
      configuration: {
        personality: "Professional and confidential",
        tone: "formal",
        language: "en",
        maxResponseLength: 400,
        enableVoice: false,
        enableVideo: false
      },
      knowledgeSourceIds: ["ks-hr-policies"],
      workflowIds: ["wf-hr-inquiry"],
      deploymentSettings: {
        embedCode: '<div id="gentic-hr-widget"></div>',
        hostedUrl: "https://gentic-hr.vercel.app",
        isPublic: false,
        allowedDomains: ["gentic.com"]
      },
      performanceMetrics: {
        totalConversations: 0,
        averageResponseTime: 0,
        satisfactionScore: 0,
        lastActive: new Date()
      }
    }
  ],

  // Sample knowledge sources
  knowledgeSources: [
    {
      id: "ks-company-faq",
      name: "Company FAQ",
      type: "manual",
      status: "active",
      source: {
        content: "Gentic is a leading AI company specializing in website agents and conversational AI solutions. We help businesses automate customer support, lead generation, and internal processes."
      },
      metadata: {
        fileSize: 0,
        fileType: "text",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0.0",
        lastIndexed: new Date(),
        searchableFields: ["content"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-product-docs",
      name: "Product Documentation",
      type: "document",
      status: "active",
      source: {
        filePath: "/docs/product-manual.pdf",
        content: "Comprehensive product documentation including features, API references, and integration guides."
      },
      metadata: {
        fileSize: 2048576,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 15,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "content", "tags"]
      },
      accessControl: {
        isPublic: true,
        allowedUsers: [],
        allowedRoles: []
      }
    },
    {
      id: "ks-pricing-info",
      name: "Pricing Information",
      type: "manual",
      status: "active",
      source: {
        content: "Starter Plan: $99/month, Professional Plan: $299/month, Enterprise Plan: Custom pricing. All plans include unlimited conversations and basic analytics."
      },
      metadata: {
        fileSize: 0,
        fileType: "text",
        lastCrawled: new Date(),
        totalDocuments: 1,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0.0",
        lastIndexed: new Date(),
        searchableFields: ["content"]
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
        filePath: "/docs/hr-policies.pdf",
        content: "Employee handbook, company policies, benefits information, and workplace guidelines."
      },
      metadata: {
        fileSize: 1048576,
        fileType: "pdf",
        lastCrawled: new Date(),
        totalDocuments: 8,
        processingStatus: "completed"
      },
      indexing: {
        isIndexed: true,
        indexVersion: "1.0.0",
        lastIndexed: new Date(),
        searchableFields: ["title", "content", "category"]
      },
      accessControl: {
        isPublic: false,
        allowedUsers: ["hr-team"],
        allowedRoles: ["hr-manager", "employee"]
      }
    }
  ],

  // Sample workflows
  workflows: [
    {
      id: "wf-lead-qualification",
      name: "Lead Qualification",
      description: "Automated workflow for qualifying website visitors and sales prospects",
      type: "lead-qualification",
      status: "active",
      triggers: [
        {
          id: "trigger-1",
          type: "intent",
          config: { intent: "pricing_inquiry" }
        },
        {
          id: "trigger-2",
          type: "intent",
          config: { intent: "demo_request" }
        }
      ],
      steps: [
        {
          id: "step-1",
          name: "Ask Company Size",
          type: "message",
          order: 1,
          config: { message: "What's the size of your company?" },
          nextSteps: ["step-2"]
        },
        {
          id: "step-2",
          name: "Ask Budget",
          type: "message",
          order: 2,
          config: { message: "What's your budget range for this solution?" },
          nextSteps: ["step-3"]
        },
        {
          id: "step-3",
          name: "Ask Timeline",
          type: "message",
          order: 3,
          config: { message: "When are you looking to implement this?" },
          nextSteps: ["step-4"]
        },
        {
          id: "step-4",
          name: "Qualify Lead",
          type: "condition",
          order: 4,
          config: { condition: "company_size > 50 && budget > 1000" },
          nextSteps: ["step-5"]
        },
        {
          id: "step-5",
          name: "Schedule Demo",
          type: "action",
          order: 5,
          config: { action: "schedule_demo" },
          nextSteps: []
        }
      ],
      conditions: [
        {
          id: "condition-1",
          field: "company_size",
          operator: "greater-than",
          value: 50
        },
        {
          id: "condition-2",
          field: "budget",
          operator: "greater-than",
          value: 1000
        }
      ],
      actions: [
        {
          id: "action-1",
          type: "send-email",
          config: { template: "demo_invitation" }
        },
        {
          id: "action-2",
          type: "create-crm-lead",
          config: { crm: "salesforce", status: "qualified" }
        }
      ],
      metadata: {
        version: "1.0.0",
        lastExecuted: new Date(),
        executionCount: 23,
        averageExecutionTime: 45
      }
    },
    {
      id: "wf-support-escalation",
      name: "Support Escalation",
      description: "Workflow for escalating complex support issues to human agents",
      type: "support-escalation",
      status: "active",
      triggers: [
        {
          id: "trigger-1",
          type: "condition",
          config: { condition: "satisfaction_score < 3" }
        },
        {
          id: "trigger-2",
          type: "intent",
          config: { intent: "escalate_to_human" }
        }
      ],
      steps: [
        {
          id: "step-1",
          name: "Apologize and Acknowledge",
          type: "message",
          order: 1,
          config: { message: "I apologize for not being able to help you effectively. Let me connect you with a human specialist." },
          nextSteps: ["step-2"]
        },
        {
          id: "step-2",
          name: "Collect Issue Summary",
          type: "message",
          order: 2,
          config: { message: "Please briefly describe your issue so I can prepare the specialist." },
          nextSteps: ["step-3"]
        },
        {
          id: "step-3",
          name: "Create Support Ticket",
          type: "action",
          order: 3,
          config: { action: "create_ticket" },
          nextSteps: ["step-4"]
        },
        {
          id: "step-4",
          name: "Transfer to Human",
          type: "action",
          order: 4,
          config: { action: "transfer_to_human" },
          nextSteps: []
        }
      ],
      conditions: [],
      actions: [
        {
          id: "action-1",
          type: "create-ticket",
          config: { system: "zendesk", priority: "high" }
        },
        {
          id: "action-2",
          type: "notify-team",
          config: { channel: "slack", team: "support" }
        }
      ],
      metadata: {
        version: "1.0.0",
        lastExecuted: new Date(),
        executionCount: 7,
        averageExecutionTime: 30
      }
    },
    {
      id: "wf-hr-inquiry",
      name: "HR Inquiry Handler",
      description: "Workflow for handling common HR inquiries and routing complex questions",
      type: "conversation-flow",
      status: "draft",
      triggers: [
        {
          id: "trigger-1",
          type: "intent",
          config: { intent: "hr_question" }
        }
      ],
      steps: [
        {
          id: "step-1",
          name: "Identify Question Type",
          type: "condition",
          order: 1,
          config: { condition: "question_category" },
          nextSteps: ["step-2", "step-3"]
        },
        {
          id: "step-2",
          name: "Answer Policy Question",
          type: "message",
          order: 2,
          config: { message: "Based on our policies..." },
          nextSteps: []
        },
        {
          id: "step-3",
          name: "Route to HR Team",
          type: "action",
          order: 3,
          config: { action: "route_to_hr" },
          nextSteps: []
        }
      ],
      conditions: [
        {
          id: "condition-1",
          field: "question_category",
          operator: "equals",
          value: "policy"
        }
      ],
      actions: [
        {
          id: "action-1",
          type: "route-to-team",
          config: { team: "hr", priority: "normal" }
        }
      ],
      metadata: {
        version: "0.1.0",
        lastExecuted: null,
        executionCount: 0,
        averageExecutionTime: 0
      }
    }
  ],

  // Sample roles
  roles: [
    {
      id: "role-admin",
      name: "System Administrator",
      description: "Full system access and configuration management",
      isSystem: true,
      permissions: ["*:manage"],
      userCount: 1,
      metadata: {
        category: "admin",
        level: 5,
        isEditable: false
      }
    },
    {
      id: "role-manager",
      name: "Agent Manager",
      description: "Can manage agents, workflows, and view analytics",
      isSystem: false,
      permissions: ["agent:manage", "workflow:manage", "analytics:read", "knowledge:manage"],
      userCount: 2,
      metadata: {
        category: "manager",
        level: 3,
        isEditable: true
      }
    },
    {
      id: "role-analyst",
      name: "Data Analyst",
      description: "Can view analytics and generate reports",
      isSystem: false,
      permissions: ["analytics:read", "conversation:read"],
      userCount: 1,
      metadata: {
        category: "analyst",
        level: 2,
        isEditable: true
      }
    },
    {
      id: "role-agent",
      name: "Agent Operator",
      description: "Can monitor and respond to conversations",
      isSystem: false,
      permissions: ["conversation:read", "conversation:write"],
      userCount: 3,
      metadata: {
        category: "agent",
        level: 1,
        isEditable: true
      }
    }
  ],

  // Sample permissions
  permissions: [
    {
      id: "perm-agent-manage",
      name: "Manage Agents",
      description: "Full control over agent creation, editing, and deletion",
      category: "agent",
      resource: "agent",
      action: "manage",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-workflow-manage",
      name: "Manage Workflows",
      description: "Create, edit, and delete automated workflows",
      category: "workflow",
      resource: "workflow",
      action: "manage",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-analytics-read",
      name: "View Analytics",
      description: "Access to analytics and reporting data",
      category: "analytics",
      resource: "analytics",
      action: "read",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "low"
      }
    },
    {
      id: "perm-knowledge-manage",
      name: "Manage Knowledge",
      description: "Manage knowledge sources and content",
      category: "knowledge",
      resource: "knowledge",
      action: "manage",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-conversation-read",
      name: "Read Conversations",
      description: "View conversation history and details",
      category: "conversation",
      resource: "conversation",
      action: "read",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "low"
      }
    },
    {
      id: "perm-conversation-write",
      name: "Manage Conversations",
      description: "Respond to and manage active conversations",
      category: "conversation",
      resource: "conversation",
      action: "write",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "medium"
      }
    },
    {
      id: "perm-rbac-manage",
      name: "Manage RBAC",
      description: "Manage roles, permissions, and user access",
      category: "rbac",
      resource: "rbac",
      action: "manage",
      isSystem: false,
      metadata: {
        scope: "company",
        riskLevel: "high"
      }
    }
  ],

  // Sample conversations
  conversations: [
    {
      id: "conv-1",
      agentId: "agent-customer-support",
      sessionId: "session-001",
      visitorUserId: null,
      visitorInfo: {
        ipAddress: "192.168.1.100",
        userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        location: "San Francisco, CA",
        referrer: "https://gentic.com/support"
      },
      status: "completed",
      messages: [
        {
          id: "msg-1",
          timestamp: new Date(Date.now() - 3600000),
          sender: "user",
          content: "Hi, I need help with my account",
          type: "text"
        },
        {
          id: "msg-2",
          timestamp: new Date(Date.now() - 3599000),
          sender: "agent",
          content: "Hello! I'd be happy to help you with your account. What specific issue are you experiencing?",
          type: "text"
        },
        {
          id: "msg-3",
          timestamp: new Date(Date.now() - 3598000),
          sender: "user",
          content: "I can't log in to my dashboard",
          type: "text"
        },
        {
          id: "msg-4",
          timestamp: new Date(Date.now() - 3597000),
          sender: "agent",
          content: "I understand you're having trouble logging in. Let me help you troubleshoot this. Have you tried resetting your password?",
          type: "text"
        }
      ],
      metadata: {
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(Date.now() - 3597000),
        duration: 30,
        messageCount: 4,
        escalationReason: null,
        satisfactionRating: 5
      },
      tags: ["login", "account", "support"],
      intent: "account_help",
      sentiment: "neutral"
    }
  ],

  // Sample analytics
  analytics: [
    {
      id: "analytics-1",
      agentId: "agent-customer-support",
      metricType: "conversation",
      metricName: "total_conversations",
      metricValue: 156,
      metricUnit: "count",
      dimensions: {
        date: "2024-01-15",
        hour: 14,
        agentType: "customer-support"
      }
    },
    {
      id: "analytics-2",
      agentId: "agent-customer-support",
      metricType: "performance",
      metricName: "average_response_time",
      metricValue: 2.3,
      metricUnit: "seconds",
      dimensions: {
        date: "2024-01-15",
        hour: 14,
        agentType: "customer-support"
      }
    },
    {
      id: "analytics-3",
      agentId: "agent-lead-qualification",
      metricType: "conversion",
      metricName: "lead_conversion_rate",
      metricValue: 23.5,
      metricUnit: "percentage",
      dimensions: {
        date: "2024-01-15",
        hour: 14,
        agentType: "lead-generation"
      }
    }
  ]
};

async function seedDatabase() {
  try {
    console.log("🌱 Starting comprehensive website-agent database seeding...");

    // Step 1: Create company first
    console.log("🏢 Creating company...");
    const createdCompany = await prisma.wACompany.upsert({
      where: { id: WEBSITE_AGENT_DATA.company.id },
      update: {
        ...WEBSITE_AGENT_DATA.company,
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      },
      create: {
        ...WEBSITE_AGENT_DATA.company,
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      }
    });
    console.log(`✅ Company created: ${createdCompany.name}`);

    // Step 2: Create user
    console.log("👤 Creating user...");
    const createdUser = await prisma.wAUser.upsert({
      where: { id: WEBSITE_AGENT_DATA.user.id },
      update: {
        ...WEBSITE_AGENT_DATA.user,
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        userId: WEBSITE_AGENT_DATA.userId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      },
      create: {
        ...WEBSITE_AGENT_DATA.user,
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        userId: WEBSITE_AGENT_DATA.userId,
        updatedBy: WEBSITE_AGENT_DATA.userId
      }
    });
    console.log(`✅ User created: ${createdUser.name}`);

    // Step 3: Create permissions
    console.log("🔐 Creating permissions...");
    const createdPermissions = await Promise.all(
      WEBSITE_AGENT_DATA.permissions.map(async (permission) => {
        return await prisma.wAPermission.upsert({
          where: { id: permission.id },
          update: {
            ...permission,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...permission,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdPermissions.length} permissions`);

    // Step 4: Create roles
    console.log("👥 Creating roles...");
    const createdRoles = await Promise.all(
      WEBSITE_AGENT_DATA.roles.map(async (role) => {
        return await prisma.wARole.upsert({
          where: { id: role.id },
          update: {
            ...role,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...role,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdRoles.length} roles`);

    // Step 5: Create knowledge sources
    console.log("📚 Creating knowledge sources...");
    const createdKnowledgeSources = await Promise.all(
      WEBSITE_AGENT_DATA.knowledgeSources.map(async (ks) => {
        return await prisma.wAKnowledgeSource.upsert({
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
      })
    );
    console.log(`✅ Created ${createdKnowledgeSources.length} knowledge sources`);

    // Step 6: Create workflows
    console.log("🔄 Creating workflows...");
    const createdWorkflows = await Promise.all(
      WEBSITE_AGENT_DATA.workflows.map(async (workflow) => {
        return await prisma.wAWorkflow.upsert({
          where: { id: workflow.id },
          update: {
            ...workflow,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...workflow,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdWorkflows.length} workflows`);

    // Step 7: Create agents
    console.log("🤖 Creating agents...");
    const createdAgents = await Promise.all(
      WEBSITE_AGENT_DATA.agents.map(async (agent) => {
        return await prisma.wAAgent.upsert({
          where: { id: agent.id },
          update: {
            ...agent,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...agent,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdAgents.length} agents`);

    // Step 8: Create conversations
    console.log("💬 Creating sample conversations...");
    const createdConversations = await Promise.all(
      WEBSITE_AGENT_DATA.conversations.map(async (conversation) => {
        return await prisma.wAConversation.upsert({
          where: { id: conversation.id },
          update: {
            ...conversation,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...conversation,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdConversations.length} sample conversations`);

    // Step 9: Create analytics
    console.log("📈 Creating sample analytics...");
    const createdAnalytics = await Promise.all(
      WEBSITE_AGENT_DATA.analytics.map(async (analytics) => {
        return await prisma.wAAnalytics.upsert({
          where: { id: analytics.id },
          update: {
            ...analytics,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          },
          create: {
            ...analytics,
            tenantId: WEBSITE_AGENT_DATA.tenantId,
            userId: WEBSITE_AGENT_DATA.userId
          }
        });
      })
    );
    console.log(`✅ Created ${createdAnalytics.length} analytics records`);

    // Step 10: Create user role assignments
    console.log("🔗 Creating user role assignments...");
    await prisma.wAUserRole.upsert({
      where: { id: "ur-demo-user-admin" },
      update: {
        roleId: "role-admin",
        isActive: true
      },
      create: {
        id: "ur-demo-user-admin",
        tenantId: WEBSITE_AGENT_DATA.tenantId,
        userId: WEBSITE_AGENT_DATA.userId,
        roleId: "role-admin",
        assignedBy: WEBSITE_AGENT_DATA.userId,
        isActive: true,
        metadata: {
          department: "Engineering",
          location: "San Francisco",
          notes: "Demo user with admin access for testing"
        }
      }
    });
    console.log("✅ User role assignment created");

    console.log("\n🎉 Website agent seed data created successfully!");
    console.log(`📊 Created ${createdAgents.length} agents`);
    console.log(`📚 Created ${createdKnowledgeSources.length} knowledge sources`);
    console.log(`🔄 Created ${createdWorkflows.length} workflows`);
    console.log(`👥 Created ${createdRoles.length} roles`);
    console.log(`🔐 Created ${createdPermissions.length} permissions`);
    console.log(`💬 Created ${createdConversations.length} sample conversations`);
    console.log(`📈 Created ${createdAnalytics.length} analytics records`);
    console.log(`🏢 Company: ${WEBSITE_AGENT_DATA.tenantId}`);
    console.log(`👤 Demo User: ${WEBSITE_AGENT_DATA.userId}`);

    // Verify the data
    const agentCount = await prisma.wAAgent.count();
    const ksCount = await prisma.wAKnowledgeSource.count();
    const wfCount = await prisma.wAWorkflow.count();
    const roleCount = await prisma.wARole.count();
    const permCount = await prisma.wAPermission.count();
    const convCount = await prisma.wAConversation.count();
    const analyticsCount = await prisma.wAAnalytics.count();
    
    console.log(`\n📊 Database Summary:`);
    console.log(`   Agents: ${agentCount}`);
    console.log(`   Knowledge Sources: ${ksCount}`);
    console.log(`   Workflows: ${wfCount}`);
    console.log(`   Roles: ${roleCount}`);
    console.log(`   Permissions: ${permCount}`);
    console.log(`   Conversations: ${convCount}`);
    console.log(`   Analytics: ${analyticsCount}`);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedDatabase()
  .then(() => {
    console.log("✅ Seeding completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }); 