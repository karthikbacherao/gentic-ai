"use client";

import { Suspense } from "react";
import { AIAgentDashboard } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from "@/lib/ui/loading-states";

export default function AIAgentWrapper() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <AIAgentDashboard />
    </Suspense>
  );
}
