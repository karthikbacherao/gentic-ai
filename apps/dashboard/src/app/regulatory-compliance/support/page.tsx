import { RegulatoryComplianceDashboard, SupportPage } from "@repo/ui/dashboard";

export default function SupportPageRoute() {
  return (
    <RegulatoryComplianceDashboard
      title="Regulatory Updates & Support"
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
        { label: "Support" }
      ]}
    >
      <SupportPage />
    </RegulatoryComplianceDashboard>
  );
} 