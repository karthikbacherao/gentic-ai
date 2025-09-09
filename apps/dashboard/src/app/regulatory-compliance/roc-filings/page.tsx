import { RegulatoryComplianceDashboard, ROCFilingPage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function ROCFilingsPageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="ROC Filings Management"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "ROC Filings" }
			]}
		>
			<ROCFilingPage />
		</RegulatoryComplianceDashboard>
	);
} 