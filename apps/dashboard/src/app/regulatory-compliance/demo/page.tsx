import { RegulatoryComplianceDashboard, OverviewPage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function RegulatoryComplianceDemoPage() {
	return (
		<RegulatoryComplianceDashboard
			title="Component Demo"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Demo" }
			]}
		>
			<OverviewPage />
		</RegulatoryComplianceDashboard>
	);
} 