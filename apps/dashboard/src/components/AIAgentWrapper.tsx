"use client";

import { Suspense } from "react";
import { AIAgentDashboard } from "@repo/ui/dashboard/ai-agent";

export default function AIAgentWrapper() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AIAgentDashboard />
    </Suspense>
  );
}
