import { RegulatoryComplianceDashboard, TaxCompliancePage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function TaxCompliancePageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="Tax Compliance Management"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Tax Compliance" }
			]}
		>
			<TaxCompliancePage />
		</RegulatoryComplianceDashboard>
	);
} 