# Website Agent Database

This package contains the database schema and seed data for the Website Agent dashboard application.

## Database Schema

The database includes the following main tables with the `wa-` prefix:

- **WAAgent** - AI agents for different purposes (customer support, lead generation, HR, etc.)
- **WAKnowledgeSource** - Data sources for agent training (documents, websites, APIs)
- **WAWorkflow** - Atomated conversation flows and business logic
- **WAConversation** - Chat interactions between users and agents
- **WAAnalytics** - Performance metrics and insights
- **WARole** - Role-based access control roles
- **WAPermission** - Granular permissions for operations
- **WAUserRole** - User-role assignments
- **WACompany** - Tenant companies
- **WAUser** - Company users with role assignments

## Seeding the Database

### Prerequisites

1. Ensure you have a database running and the connection string configured
2. Run database migrations: `npm run db:migrate:deploy`
3. Generate Prisma client: `npm run generate`

### Running the Seed

```bash
# From the database package directory
npm run db:seed

# Or using the corrected seed file directly
npx tsx prisma/seed-corrected.ts
```

### What Gets Created

The seed script creates a complete demo environment for the "Gentic" company:

#### Company & User
- **Company**: Gentic (AI company specializing in website agents)
- **Demo User**: Demo Administrator with full system access

#### Agents (3)
1. **Customer Support Agent** - Handles support inquiries
2. **Lead Qualification Bot** - Qualifies sales prospects
3. **HR Assistant** - Handles employee HR questions

#### Knowledge Sources (4)
1. **Company FAQ** - General company information
2. **Product Documentation** - Product manuals and guides
3. **Pricing Information** - Pricing plans and details
4. **HR Policies** - Employee policies and procedures

#### Workflows (3)
1. **Lead Qualification** - Automated lead scoring and routing
2. **Support Escalation** - Escalates complex issues to humans
3. **HR Inquiry Handler** - Routes HR questions appropriately

#### RBAC System
- **4 Roles**: Admin, Manager, Analyst, Agent Operator
- **7 Permissions**: Agent management, workflow management, analytics, etc.
- **User Role Assignment**: Demo user gets admin role

#### Sample Data
- **1 Sample Conversation** - Customer support interaction
- **3 Analytics Records** - Performance metrics for agents

## Database Structure

### Key Features

- **Multi-tenant**: Each company has isolated data
- **Role-based Access Control**: Granular permissions system
- **Flexible Configuration**: JSON fields for agent and workflow configuration
- **Performance Tracking**: Built-in analytics and metrics
- **Scalable**: Designed for multiple agents, workflows, and users

### Relationships

- Companies have multiple users, agents, and workflows
- Agents can use multiple knowledge sources and workflows
- Users have role assignments with specific permissions
- Conversations are linked to agents and can generate analytics
- Workflows can be triggered by various conditions and intents

## Development

### Adding New Seed Data

To add new seed data:

1. Edit `prisma/seed-corrected.ts`
2. Add new data to the appropriate arrays
3. Run the seed script to update the database

### Schema Changes

To modify the database schema:

1. Edit `prisma/schema.prisma`
2. Create a new migration: `npm run db:migrate:dev`
3. Apply migrations: `npm run db:migrate:deploy`
4. Regenerate client: `npm run generate`

## Troubleshooting

### Common Issues

1. **Connection Errors**: Check your `DATABASE_URL` environment variable
2. **Schema Mismatch**: Ensure you've run migrations before seeding
3. **Permission Errors**: Make sure your database user has create/insert permissions

### Reset Database

To completely reset and reseed:

```bash
# Drop and recreate database (be careful!)
npx prisma db push --force-reset

# Then run seed
npm run db:seed
```

## Data Access Patterns

The seed data demonstrates common patterns:

- **Agent Configuration**: Personality, tone, language settings
- **Workflow Triggers**: Intent-based and condition-based triggers
- **Knowledge Source Types**: Manual, document, website, database sources
- **Permission Granularity**: Resource-specific actions (create, read, update, delete, manage)
- **Analytics Dimensions**: Time-based and categorical metrics

This provides a solid foundation for building the Website Agent dashboard application. 