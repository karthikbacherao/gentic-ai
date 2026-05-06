import { redirect } from 'next/navigation';

export default function AdminLogsLandingPage() {
  redirect('/admin/logs/all');
}

import AskableAdminLogsPage from '@/app/askable/admin/logs/page';

export default function AdminLogsPage() {
  return <AskableAdminLogsPage />;
}

