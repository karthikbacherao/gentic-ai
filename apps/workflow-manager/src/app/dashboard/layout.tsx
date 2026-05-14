import type { ReactNode } from 'react';
import WmDashboardNav from '@/components/WmDashboardNav';

export default function DashboardLayout(props: { children: ReactNode }) {
  return (
    <>
      <WmDashboardNav />
      {props.children}
    </>
  );
}
