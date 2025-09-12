import { RegulatoryComplianceDashboard, StatutoryRecordsPage } from "@repo/ui/dashboard";

export default function StatutoryRecordsPageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="Statutory Records Management"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Statutory Records" }
			]}
		>
			<StatutoryRecordsPage />
		</RegulatoryComplianceDashboard>
	);
} 