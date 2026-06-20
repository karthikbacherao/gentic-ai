"use client";

import { Suspense } from "react";
import { WebsiteAgentDashboard } from "@repo/ui/dashboard/website-agent";
import { AIAgentDashboardSkeleton } from "@/lib/ui/loading-states";

export default function WebsiteAgentWrapper() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <WebsiteAgentDashboard />
    </Suspense>
  );
}
