import type { ReactNode } from 'react';
import DashboardNav from '@/components/DashboardNav';
import MuiAppShell from '@/components/MuiAppShell';

export default function DashboardLayout(props: { children: ReactNode }) {
  return (
    <MuiAppShell>
      <DashboardNav />
      {props.children}
    </MuiAppShell>
  );
}
