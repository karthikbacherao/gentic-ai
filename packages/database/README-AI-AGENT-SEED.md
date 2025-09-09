# AI Agent Dashboard Seed Data

This seed file (`seed-ai-agent-dashboard.js`) creates comprehensive demo data for the AI Agent Dashboard application, matching the data volume and structure expected by the UI components.

## What's Included

### 1. Company & User Setup
- **Company**: Gentic (AI-powered business solutions company)
- **User**: Demo user with admin privileges
- **Tenant ID**: `gentic`

### 2. Agents (8 agents)
- Customer Support Bot (active)
- Lead Qualification Agent (active)
- HR Assistant (draft)
- Sales Agent (active)
- Technical Support Bot (active)
- Product Recommendation Agent (active)
- FAQ Bot (draft)
- Appointment Scheduler (active)

### 3. Knowledge Sources (8 sources)
- Company Website (active)
- Product Documentation (active)
- Salesforce CRM (syncing)
- Internal Knowledge Base (active)
- Customer Support Tickets (error)
- Product Catalog API (active)
- Marketing Materials (active)
- Competitor Analysis (inactive)

### 4. Workflows (8 workflows)
- Lead Qualification Flow (active)
- Customer Support Escalation (active)
- Appointment Booking Assistant (draft)
- Product Recommendation Engine (active)
- Order Status Tracker (paused)
- HR Onboarding Assistant (active)
- Technical Support Bot (draft)
- Survey Collection Flow (active)

### 5. Sample Data
- Sample conversations for analytics
- Overview analytics metrics
- RBAC roles and permissions

## Data Volume

The seed data matches the demo data volume from the UI components:
- **Agents**: 8 agents (4 active, 4 draft)
- **Knowledge Sources**: 8 sources (6 active, 1 syncing, 1 error)
- **Workflows**: 8 workflows (4 active, 2 draft, 1 paused, 1 archived)
- **Analytics**: Overview metrics with realistic values
- **RBAC**: 3 roles, 4 permissions

## How to Run

1. **Navigate to the database package**:
   ```bash
   cd packages/database
   ```

2. **Run the seed script**:
   ```bash
   node seed-ai-agent-dashboard.js
   ```

3. **Verify the data**:
   The script will output a summary of all created records.

## Database Tables Used

The seed data populates these Prisma tables:
- `WACompany` - Company information
- `WAUser` - User accounts
- `WAAgent` - AI agents
- `WAKnowledgeSource` - Knowledge sources
- `WAWorkflow` - Workflow definitions
- `WAConversation` - Sample conversations
- `WAAnalytics` - Analytics metrics
- `WARole` - Role definitions
- `WAPermission` - Permission definitions

## Multi-Tenancy

All data is created under the `gentic` tenant ID, ensuring proper data isolation. The demo user has admin privileges and can access all resources.

## Customization

You can modify the seed data by editing the `AI_AGENT_DASHBOARD_DATA` object in the script. Key areas to customize:
- Company information
- Agent configurations
- Knowledge source types
- Workflow definitions
- Analytics metrics

## Next Steps

After running the seed script:
1. **Test the data access** through the `/api/db/ops` endpoint
2. **Verify UI components** display the seeded data correctly
3. **Implement data access patterns** for each page
4. **Add more sample data** as needed for testing

## Troubleshooting

If you encounter issues:
1. Ensure the database is running and accessible
2. Check that all Prisma models are properly migrated
3. Verify the tenant ID matches your configuration
4. Check the console output for specific error messages
