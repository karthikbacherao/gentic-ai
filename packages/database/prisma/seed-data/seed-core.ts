import prisma from "../prisma";

// Core staging seed to ensure representative rows for all major models.
// This is intentionally small (few rows) but covers types, relations,
// enums and typical/non-typical values so migrations hit real shapes.

(async () => {
  try {
    console.log("🌱 Seeding core staging data (auth, tasks, workflows, Askable, onboarding)...");

    // --- Core user/auth models ---

    const primaryUser = await prisma.user.upsert({
      where: { email: "staging-user@gentic.com" },
      update: {
        name: "Staging User",
        isActive: true,
        credits: 100,
      },
      create: {
        name: "Staging User",
        email: "staging-user@gentic.com",
        isActive: true,
        credits: 100,
      },
    });

    const secondaryUser = await prisma.user.upsert({
      where: { email: "staging-ops@gentic.com" },
      update: {
        name: "Staging Ops",
        isActive: false,
        credits: 0,
      },
      create: {
        name: "Staging Ops",
        email: "staging-ops@gentic.com",
        isActive: false,
        credits: 0,
      },
    });

    await prisma.account.upsert({
      where: { provider_providerAccountId: { provider: "github", providerAccountId: "staging-gh-1" } },
      update: {
        access_token: "access-token-staging",
        scope: "read:user",
      },
      create: {
        userId: primaryUser.id,
        type: "oauth",
        provider: "github",
        providerAccountId: "staging-gh-1",
        access_token: "access-token-staging",
        token_type: "bearer",
        scope: "read:user",
      },
    });

    await prisma.session.upsert({
      where: {
        sessionToken: "staging-session-token-1",
      },
      update: {
        userId: primaryUser.id,
        expires: new Date(Date.now() + 1000 * 60 * 60),
      },
      create: {
        sessionToken: "staging-session-token-1",
        userId: primaryUser.id,
        expires: new Date(Date.now() + 1000 * 60 * 60),
      },
    });

    await prisma.verificationToken.upsert({
      where: { token: "staging-verify-token-1" },
      update: {
        expires: new Date(Date.now() + 1000 * 60 * 60),
      },
      create: {
        identifier: "staging-user@gentic.com",
        token: "staging-verify-token-1",
        expires: new Date(Date.now() + 1000 * 60 * 60),
      },
    });

    await prisma.customers.upsert({
      where: {
        stripeCustomerId: "cus_staging_1",
      },
      update: {
        email: "customer1@example.com",
        name: "Staging Customer 1",
        websiteId: "askable-site-1",
        subscribed: true,
        credits: 10,
      },
      create: {
        email: "customer1@example.com",
        name: "Staging Customer 1",
        websiteId: "askable-site-1",
        stripeCustomerId: "cus_staging_1",
        subscribed: true,
        credits: 10,
      },
    });

    // --- Task + billing + config/files/api keys ---

    const task = await prisma.task.create({
      data: {
        userId: primaryUser.id,
        parentTaskId: null,
        task: "Staging baseline task",
        status: "completed",
        node: "Super",
        model: "gpt-4.1-mini",
        ctxRef: "{ctxLink: 'http://example.com', msgLink: 'http://example.com/msg'}",
        result: "Sample result payload",
        startTime: new Date(Date.now() - 1000 * 60 * 5),
        endTime: new Date(),
      },
    });

    await prisma.taskBilling.create({
      data: {
        taskId: task.id,
        userId: primaryUser.id,
        tenantId: "askable-staging",
        model: "gpt-4.1-mini",
        tokenInput: 123,
        tokenOutput: 456,
        tokenTotal: 579,
        cost: 0.0123,
        parameters: { temperature: 0.7 },
        status: "completed",
        error: null,
      },
    });

    await prisma.config.upsert({
      where: {
        tenantId_userId_key: {
          tenantId: "askable-staging",
          userId: primaryUser.id,
          key: "ui.theme",
        },
      },
      update: {
        value: JSON.stringify({ mode: "dark", density: "compact" }),
      },
      create: {
        tenantId: "askable-staging",
        userId: primaryUser.id,
        key: "ui.theme",
        value: JSON.stringify({ mode: "dark", density: "compact" }),
      },
    });

    await prisma.files.upsert({
      where: {
        fileId: "staging-file-1",
      },
      update: {
        fileName: "example.pdf",
        fileService: "apideck",
        collection: "documents",
        updatedOn: new Date(),
        ownerId: "owner-1",
        ownerName: "Owner One",
        ownerEmail: "owner@example.com",
        userId: primaryUser.id,
      },
      create: {
        fileId: "staging-file-1",
        fileName: "example.pdf",
        fileService: "apideck",
        collection: "documents",
        createdOn: new Date(Date.now() - 1000 * 60 * 60 * 24),
        updatedOn: new Date(),
        ownerId: "owner-1",
        ownerName: "Owner One",
        ownerEmail: "owner@example.com",
        userId: primaryUser.id,
      },
    });

    await prisma.apiKey.upsert({
      where: {
        key: "sk_staging_example_api_key",
      },
      update: {
        name: "Staging API Key",
        userId: primaryUser.id,
      },
      create: {
        key: "sk_staging_example_api_key",
        name: "Staging API Key",
        userId: primaryUser.id,
      },
    });

    // Skip seeding Agent/AgentTask here; covered by other feature-specific seeds if needed.

    await prisma.userSettings.upsert({
      where: {
        tenantId_userId_key: {
          tenantId: "askable-staging",
          userId: primaryUser.id,
          key: "notifications",
        },
      },
      update: {
        value: JSON.stringify({ email: true, inApp: true }),
      },
      create: {
        tenantId: "askable-staging",
        userId: primaryUser.id,
        key: "notifications",
        value: JSON.stringify({ email: true, inApp: true }),
      },
    });

    // Note: ServiceToken, Workflow, WorkflowStep, WorkflowUpdate, and BearerToken
    // are intentionally not seeded here to avoid intermittent engine issues during
    // staging seeding. They can be exercised via feature-specific tests as needed.

    // NOTE: Askb* (Askable website builder) and Waitlist are intentionally
    // not seeded here. Direct Prisma writes to those models intermittently
    // trigger internal Prisma engine crashes against Supabase, even though
    // the SQL shape is valid. They can be exercised via dedicated feature
    // scripts or API flows without impacting core staging seeding.

    const businessLead = await prisma.askCdBusinessLead.create({
      data: {
        tenantId: "askable-dashboard-staging",
        userId: primaryUser.id,
        criteria: "B2B SaaS companies in US with 50-500 employees",
        name: "Acme Corp",
        website: "https://acme.example.com",
        industry: "Software",
        subIndustry: "B2B SaaS",
        country: "US",
        region: "NA",
        city: "San Francisco",
        revenueMin: BigInt(5_000_000),
        revenueMax: BigInt(50_000_000),
        employeeCount: 120,
        companyEmail: "info@acme.example.com",
        companyPhone: "+1-555-0100",
        rawData: { source: "seed-core" },
        enrichmentData: { score: 0.8 },
        status: "new",
        source: "seed-core",
      },
    });

    const personLead = await prisma.askCdPersonLead.create({
      data: {
        tenantId: "askable-dashboard-staging",
        userId: primaryUser.id,
        businessLeadId: businessLead.id,
        fullName: "Jane Doe",
        firstName: "Jane",
        lastName: "Doe",
        roleTitle: "VP Growth",
        seniority: "VP",
        department: "Growth",
        email: "jane.doe@acme.example.com",
        phoneNumber: "+1-555-0101",
        linkedinUrl: "https://linkedin.com/in/janedoe",
        twitterHandle: "@janedoe",
        relevanceReason: "Owns growth and marketing budget",
        rawData: { source: "seed-core" },
        status: "new",
        leadScore: 10,
        lastProvider: "mailerlite",
        lastProviderId: "ml_sub_123",
      },
    });

    await prisma.askCdEmailEvent.create({
      data: {
        tenantId: "askable-dashboard-staging",
        userId: primaryUser.id,
        personLeadId: personLead.id,
        provider: "mailerlite",
        providerEventId: "evt_123",
        messageId: "msg_123",
        campaignId: "cmp_123",
        eventType: "opened",
        eventAt: new Date(),
        payload: { openedAt: new Date().toISOString() },
      },
    });

    // --- Onboarding Agent tables (OBAgent*) ---

    const obAgent = await prisma.oBAgent.create({
      data: {
        tenantId: "onboarding-staging",
        userId: primaryUser.id,
        name: "Staging Onboarding Guide",
        description: "Sample onboarding agent for staging.",
        type: "onboarding",
        status: "active",
        templateId: null,
        configuration: {
          tone: "friendly",
          language: "en",
          maxSteps: 5,
        },
        knowledgeSourceIds: ["onboarding-docs-1"],
        introductionContent: { title: "Welcome to Askable", body: "Let's get you set up." },
        avatarUrl: "https://example.com/avatar.png",
        videoUrl: null,
        brandColors: { primary: "#4f46e5" },
        isPublic: true,
        allowedDomains: ["localhost:3000"],
        totalSessions: 1,
        completedSessions: 0,
        averageCompletionTime: null,
        satisfactionScore: null,
      },
    });

    const obQuestion = await prisma.oBAgentQuestion.create({
      data: {
        agentId: obAgent.id,
        order: 1,
        question: "What is your role?",
        type: "options",
        isRequired: true,
        placeholder: "Select your role",
        helpText: "This helps us tailor your onboarding.",
        options: [
          { label: "Developer", value: "dev" },
          { label: "Product", value: "pm" },
        ],
        conditionalRules: null,
        displayConfig: { variant: "card" },
        validationRules: { minLength: 1 },
        slotName: "user_role",
        slotType: "string",
      },
    });

    const obSession = await prisma.oBAgentSession.create({
      data: {
        agentId: obAgent.id,
        sessionId: "onboarding-session-1",
        visitorId: "visitor-1",
        status: "active",
        currentStep: 1,
        userInfo: { email: "onboardee@example.com" },
        metadata: { userAgent: "seed-core" },
        startedAt: new Date(),
        lastActivityAt: new Date(),
        conversationHistory: [],
        collectedData: {},
        satisfactionRating: null,
        feedback: null,
      },
    });

    await prisma.oBAgentResponse.create({
      data: {
        sessionId: obSession.id,
        questionId: obQuestion.id,
        agentId: obAgent.id,
        answer: "Developer",
        answerType: "option",
        metadata: { value: "dev" },
        answeredAt: new Date(),
        timeToAnswer: 10,
        isValid: true,
        validationErrors: [],
      },
    });

    await prisma.oBAgentAnalytics.create({
      data: {
        agentId: obAgent.id,
        sessionId: obSession.id,
        metricType: "session",
        metricName: "completed_steps",
        metricValue: 1,
        metricUnit: "count",
        dimensions: { userRole: "dev" },
        metadata: { source: "seed-core" },
      },
    });

    await prisma.oBAgentTemplate.create({
      data: {
        name: "Default SaaS Onboarding",
        description: "Template used for SaaS onboarding flows in staging.",
        category: "customer-onboarding",
        configuration: { steps: 3 },
        questions: [{ id: "q1", type: "text" }],
        displayConfig: { layout: "split" },
        isPublic: true,
        isPremium: false,
        tags: ["staging", "default"],
        usageCount: 0,
      },
    });

    console.log("✅ Core staging data seeding complete.");
  } catch (error) {
    console.error("❌ Error in seed-core.ts:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();

