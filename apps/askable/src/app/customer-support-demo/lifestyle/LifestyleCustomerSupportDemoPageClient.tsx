"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import lifestyleCustomerSupportDemoConfig from "@/cms/customer-support-demo/lifestyle";
import { LifestyleCustomerSupportDemoDashboard } from "@repo/ui/dashboard/customer-support";

export default function LifestyleCustomerSupportDemoPageClient() {
  const searchParams = useSearchParams();
  const rawTab = (searchParams.get("tab") || "").toLowerCase();

  const normalizedTab =
    rawTab === "size"
      ? "size-fit"
      : rawTab === "wismo"
        ? "wismo-refunds"
        : rawTab === "rewards"
          ? "rewards-outreach"
          : rawTab || undefined;

  const [activeTab, setActiveTab] = React.useState<string>(normalizedTab || "size-fit");

  React.useEffect(() => {
    if (normalizedTab) {
      setActiveTab(normalizedTab);
    }
  }, [normalizedTab]);

  React.useEffect(() => {
    const apiBaseUrl =
      process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://askable.gentic.in";

    const teardownAskableWidget = () => {
      const w = (window as unknown as { askableWSWidget?: { destroy?: () => void } })
        .askableWSWidget;
      if (w?.destroy) {
        try {
          w.destroy();
        } catch {
          // ignore
        }
      }
      delete (window as unknown as { askableWSWidget?: unknown }).askableWSWidget;

      // Defensive cleanup: remove any orphaned hosts from previous bootstraps.
      document.querySelectorAll("#askable-ws-widget-host").forEach((node) => node.remove());
    };

    const siteId =
      activeTab === "size-fit"
        ? lifestyleCustomerSupportDemoConfig.agents.sizing
        : activeTab === "wismo-refunds"
          ? lifestyleCustomerSupportDemoConfig.agents.customerSupport
          : null;

    // Always teardown before remount to avoid duplicate widgets.
    teardownAskableWidget();

    if (!siteId) return;

    const mountWidget = () => {
      const init = (window as unknown as {
        initAskableWSWidget?: (config: {
          siteId: string;
          apiBaseUrl?: string;
          widgetType?: string;
        }) => unknown;
      }).initAskableWSWidget;

      if (typeof init === "function") {
        (window as unknown as { askableWSWidget?: unknown }).askableWSWidget = init({
          siteId,
          apiBaseUrl,
          widgetType: "ws",
        });
      }
    };

    const existingScript = document.getElementById("askable-lifestyle-script") as HTMLScriptElement | null;
    if (existingScript) {
      mountWidget();
      return () => {
        teardownAskableWidget();
      };
    }

    // Remove any stale copies that might have been appended earlier without id.
    document
      .querySelectorAll('script[src*="/versions/dev/askable-ws.js"]')
      .forEach((node) => node.remove());

    const script = document.createElement("script");
    script.id = "askable-lifestyle-script";
    script.src = "/versions/dev/askable-ws.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      mountWidget();
    };
    document.body.appendChild(script);

    return () => {
      teardownAskableWidget();
    };
  }, [activeTab]);

  return (
    <LifestyleCustomerSupportDemoDashboard
      config={lifestyleCustomerSupportDemoConfig}
      initialTabId={normalizedTab}
      onTabChange={setActiveTab}
    />
  );
}
