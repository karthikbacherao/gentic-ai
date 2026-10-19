import ProjectDashboard from '@/components/ProjectDashboard';

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectDashboard projectId={projectId} />;
}
