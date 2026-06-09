/**
 * Create or update AskbAgent records for homepage and all industry pages
 * so they can be used with the askable-ws widget (data-site-id).
 *
 * Replicates exact config: systemPrompt (persona, style), languageCode, widgetUi (button color).
 *
 * Run from apps/askable:
 *   npx tsx scripts/create-homepage-industry-agents.ts
 *
 * Or from repo root:
 *   npx tsx apps/askable/scripts/create-homepage-industry-agents.ts
 */

import prisma from '@repo/database';
import { uncacheOptionsForModel } from '@repo/prisma-extension-redis';
import { buildAskableHomepageContext } from '../src/components/DemoAgent/homepageContext';
import { buildRealEstateAgentContext } from '../src/components/industries/realestate/demoData';
import { buildEcommerceAgentContext } from '../src/components/industries/ecommerce/demoData';
import { buildTravelAgentContext } from '../src/components/industries/travel/demoData';
import { buildBFSIAgentContext } from '../src/components/industries/bfsi/demoData';

const DEFAULT_LANGUAGE = 'en-IN';

/** Website crawl collection for askable.gentic.in (tenant `askable`). */
const HOMEPAGE_KNOWLEDGE_COLLECTION_ID = 'cmq51qrd200005ruhlg8wuao1';

/** Same orange as FloatingVoiceButton / demo CTA */
const WIDGET_BUTTON_COLOR = '#FF6B35';

const AGENTS: Array<{
  id: string;
  name: string;
  tenantId: string;
  userId: string;
  buildContext: (languageShort?: string) => string;
}> = [
  {
    id: 'askable-homepage',
    name: 'Askable (Homepage)',
    tenantId: 'askable',
    userId: 'askable-system',
    buildContext: buildAskableHomepageContext,
  },
  {
    id: 'askable-realestate',
    name: 'Urban Living Realty (Real Estate Demo)',
    tenantId: 'askable',
    userId: 'askable-system',
    buildContext: buildRealEstateAgentContext,
  },
  {
    id: 'askable-ecommerce',
    name: 'Urban-Tek (E-commerce Demo)',
    tenantId: 'askable',
    userId: 'askable-system',
    buildContext: buildEcommerceAgentContext,
  },
  {
    id: 'askable-travel',
    name: 'The Aurora Hotel Group (Travel Demo)',
    tenantId: 'askable',
    userId: 'askable-system',
    buildContext: buildTravelAgentContext,
  },
  {
    id: 'askable-bfsi',
    name: 'Nexus Financial Solutions (BFSI Demo)',
    tenantId: 'askable',
    userId: 'askable-system',
    buildContext: buildBFSIAgentContext,
  },
];

async function main() {
  console.log('Creating/updating askable-ws agents for homepage and industries...\n');

  for (const agent of AGENTS) {
    const businessContext = agent.buildContext(DEFAULT_LANGUAGE);
    const configuration: Record<string, unknown> = {
      businessContext: businessContext.trim(),
      languageCode: DEFAULT_LANGUAGE,
      allowedDomains: [] as string[],
      dataCollection: true,
      widgetUi: {
        color: WIDGET_BUTTON_COLOR,
      },
    };

    if (agent.id === 'askable-homepage') {
      configuration.knowledgeCollectionId = HOMEPAGE_KNOWLEDGE_COLLECTION_ID;
      configuration.knowledgeGraphTenantId = agent.tenantId;
      configuration.knowledgeGraphUserId = agent.userId;
    }

    await prisma.askbAgent.upsert({
      where: { id: agent.id },
      create: {
        id: agent.id,
        tenantId: agent.tenantId,
        userId: agent.userId,
        name: agent.name,
        type: 'support',
        status: 'active',
        knowledgeSourceIds: [],
        configuration,
      },
      update: {
        name: agent.name,
        status: 'active',
        configuration,
        updatedAt: new Date(),
      },
      ...uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: agent.id }),
    });

    console.log(`  ✓ ${agent.id} (${agent.name})`);
  }

  console.log('\nDone. Agents are ready for askable-ws (data-site-id).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
