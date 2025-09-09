import { RegulatoryComplianceDashboard, HomePage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function RegulatoryCompliancePage() {
	return (
		<RegulatoryComplianceDashboard
			title="Regulatory Compliance"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance" }
			]}
		>
			<HomePage />
		</RegulatoryComplianceDashboard>
	);
} 