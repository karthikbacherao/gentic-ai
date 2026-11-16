import Link from 'next/link';
import { redirect } from 'next/navigation';
import { armIdFromPath, loadExperimentBrief } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const brief = loadExperimentBrief();

  if (brief.arms.length === 1) {
    const arm = brief.arms[0];
    const armId = armIdFromPath(arm.path);
    redirect(`/e/${encodeURIComponent(armId)}`);
  }

  return (
    <main>
      <h1>{brief.title}</h1>
      <p className="lead">Select an experiment arm (path + UTM isolation).</p>
      <nav className="arm-list" aria-label="Experiment arms">
        {brief.arms.map((arm) => {
          const armId = armIdFromPath(arm.path);
          return (
            <Link key={arm.path} href={`/e/${encodeURIComponent(armId)}`}>
              <strong>{arm.copy?.hero || arm.path}</strong>
              <div className="disclosure">
                {arm.path} · utm_campaign={arm.utmCampaign}
              </div>
            </Link>
          );
        })}
      </nav>
    </main>
  );
}
