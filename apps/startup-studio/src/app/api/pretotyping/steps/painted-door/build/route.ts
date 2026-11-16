import { NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updatePretotypingCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import { resolveAppTenantId } from '@/lib/constants';
import {
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  allCopyApproved,
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { mintIngestToken } from '@/lib/pretotyping/painted-door/ingest-token';
import {
  publishExperimentLandingViaStudio,
  type StudioLandingArm,
} from '@/lib/pretotyping/painted-door/studio-client';
import { prereqJson, requireStage63Writable } from '@/lib/pretotyping/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

const INGEST_INDEX_USER = 'ingest-index';

function unwrapCopy(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage63CopyDraft {
  if (!artifact) return emptyStage63CopyDraft();
  const payload = artifact.payload as { draft?: Stage63CopyDraft; locked?: Stage63CopyDraft };
  if (payload?.locked) return { ...emptyStage63CopyDraft(), ...payload.locked };
  if (payload?.draft) return { ...emptyStage63CopyDraft(), ...payload.draft };
  return { ...emptyStage63CopyDraft(), ...(payload as Stage63CopyDraft) };
}

function publicIngestUrl(): string {
  const base =
    process.env.LAUNCHOS_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    '';
  if (!base) {
    throw new Error(
      'Set LAUNCHOS_PUBLIC_BASE_URL or NEXT_PUBLIC_SITE_URL to a public https origin before publish (localhost ingest triggers browser local-network prompts).',
    );
  }
  const normalized = base.replace(/\/$/, '');
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(normalized)) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        `Refusing localhost ingest URL in production: ${normalized}. Set LAUNCHOS_PUBLIC_BASE_URL to the public LaunchOS origin.`,
      );
    }
  }
  return `${normalized}/api/pretotyping/events`;
}


function buildProductContext(copy: Stage63CopyDraft): {
  productName: string;
  oneLiner: string;
  problem: string;
  audience: string;
  valueProps: string[];
  differentiation: string;
} {
  const page = copy.pages[0];
  const audience =
    page?.faqAeo.find((f) => /who/i.test(f.q))?.a ||
    'Early design partners validating demand';
  return {
    productName: page?.seo?.title?.split('|')[0]?.trim() || page?.hero || 'LaunchOS Painted Door',
    oneLiner: page?.subhead || '',
    problem: page?.proofBullets?.[0] || page?.subhead || '',
    audience,
    valueProps: page?.proofBullets || [],
    differentiation:
      'Beta Waitlist / Concierge painted-door — measures demand before a full product ships.',
  };
}

function defaultLandingSections(page: Stage63CopyDraft['pages'][number]): Array<{
  key: string;
  title: string;
  body?: string;
  bullets?: string[];
}> {
  return [
    { key: 'hero', title: page.hero, body: page.subhead },
    {
      key: 'problem',
      title: 'The problem',
      body: page.proofBullets[0] || page.subhead,
      bullets: page.proofBullets.slice(0, 3),
    },
    {
      key: 'solution',
      title: 'What early partners get',
      body: page.subhead,
      bullets: page.proofBullets.slice(0, 4),
    },
    {
      key: 'waitlist',
      title: 'Join the Beta Waitlist',
      body: page.waitlistFraming,
    },
    {
      key: 'faq',
      title: 'FAQ',
      body: 'Straight answers for buyers evaluating this painted-door test.',
    },
  ];
}

export async function POST() {
  try {
    const gate = await requireStage63Writable();
    if (!gate.ok) return prereqJson(gate.failure);
    const user = gate.user;

    const copyArt = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    });
    const copy = unwrapCopy(copyArt);
    if (!allCopyApproved(copy)) {
      return NextResponse.json({ error: 'Approve landing copy before build' }, { status: 400 });
    }

    const { tokenId, token, tokenHash } = mintIngestToken();
    const productContext = buildProductContext(copy);
    const arms: StudioLandingArm[] = copy.pages.map((p) => ({
      expId: p.expId,
      icpId: p.icpId,
      hypId: p.hypId,
      path: p.path,
      utmCampaign: p.utmCampaign,
      copy: {
        hero: p.hero,
        subhead: p.subhead,
        proofBullets: p.proofBullets,
        ctaLabel: p.ctaLabel,
        waitlistFraming: p.waitlistFraming,
        surveyQuestions: [p.surveyQuestions[0], p.surveyQuestions[1], p.surveyQuestions[2]] as [
          string,
          string,
          string,
        ],
        faqAeo: p.faqAeo.map((f) => ({ q: f.q, a: f.a })),
        seo: {
          title: p.seo?.title?.trim() || p.hero,
          description: p.seo?.description?.trim() || p.subhead,
          ...(p.seo?.ogImageHint ? { ogImageHint: p.seo.ogImageHint } : {}),
        },
        sections: defaultLandingSections(p),
      },
    }));

    const slug = `los-${user.tenantId.slice(0, 12)}-${user.userId.slice(0, 8)}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-');
    const eventIngestUrl = publicIngestUrl();

    const { landing, mode, warning } = await publishExperimentLandingViaStudio({
      tenantId: user.tenantId || resolveAppTenantId(),
      founderUserId: user.userId,
      slug,
      title: productContext.productName || 'LaunchOS Painted Door',
      arms,
      eventIngestUrl,
      ingestToken: token,
      productContext,
    });

    const deploy: Stage63DeployDraft = {
      ...emptyStage63DeployDraft(),
      studioExperimentLandingId: landing.id,
      appUrl: landing.appUrl,
      vercelProjectId: landing.vercelProjectId,
      isolation: 'path_utm',
      arms: copy.pages.map((p) => ({
        expId: p.expId,
        icpId: p.icpId,
        path: p.path,
        utmCampaign: p.utmCampaign,
      })),
      agentId: landing.agentId,
      runId: landing.runId,
      status: landing.status === 'ready' ? 'ready' : 'building',
      eventIngestUrl,
      ingestTokenId: tokenId,
      ingestTokenHash: tokenHash,
      errorMessage: landing.errorMessage || warning,
    };

    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: 'pretotyping',
      artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
      payload: { draft: deploy },
    });

    await upsertFact({
      tenantId: resolveAppTenantId(),
      userId: INGEST_INDEX_USER,
      factKey: `pretotyping.ingest.${tokenHash}`,
      namespace: 'pretotyping',
      value: { tenantId: user.tenantId, userId: user.userId, tokenId },
      status: 'committed',
      sourceArtifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    });

    await upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'pretotyping.deploy.app_urls',
      namespace: 'pretotyping',
      value: deploy.appUrl ? [deploy.appUrl] : [],
      status: 'committed',
      sourceArtifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    });
    await upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'pretotyping.deploy.agent_run_ids',
      namespace: 'pretotyping',
      value: { agentId: deploy.agentId, runId: deploy.runId, mode },
      status: 'committed',
      sourceArtifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    });

    await updatePretotypingCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'painted_door',
      currentScreen: 'process',
    });

    return NextResponse.json({
      deploy,
      ingestToken: token,
      ingestTokenId: tokenId,
      mode,
      warning: warning || null,
    });
  } catch (error) {
    console.error('painted-door build failed', error);
    const message = error instanceof Error ? error.message : 'Build failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
