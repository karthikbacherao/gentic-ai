"use client";

import { Suspense } from "react";
import { WebsiteAgentDashboard } from "@repo/ui/dashboard/website-agent";

export default function WebsiteAgentWrapper() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <WebsiteAgentDashboard />
    </Suspense>
  );
}
