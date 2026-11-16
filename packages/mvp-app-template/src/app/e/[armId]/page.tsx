import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArmLandingClient } from '@/components/ArmLandingClient';
import { findArmById, getEventIngestConfig, loadExperimentBrief } from '@/lib/config';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ armId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { armId } = await params;
  const brief = loadExperimentBrief();
  const arm = findArmById(brief, decodeURIComponent(armId));
  if (!arm) return { title: 'Not found' };

  const seo = arm.copy?.seo;
  const title = seo?.title || arm.copy?.hero || brief.title;
  const description = seo?.description || arm.copy?.subhead || brief.title;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: seo?.ogImageHint ? [{ url: seo.ogImageHint }] : undefined,
    },
  };
}

export default async function ArmLandingPage({ params }: PageProps) {
  const { armId: rawArmId } = await params;
  const armId = decodeURIComponent(rawArmId);
  const brief = loadExperimentBrief();
  const arm = findArmById(brief, armId);
  if (!arm?.copy) notFound();

  const ingest = getEventIngestConfig(brief);

  return (
    <ArmLandingClient
      arm={arm}
      brief={brief}
      ingestUrl={ingest.url}
      ingestToken={ingest.token}
    />
  );
}
