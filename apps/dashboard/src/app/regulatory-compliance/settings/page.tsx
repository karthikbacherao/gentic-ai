import { RegulatoryComplianceDashboard, SettingsPage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function SettingsPageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="Settings & Administration"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Settings" }
			]}
		>
			<SettingsPage />
		</RegulatoryComplianceDashboard>
	);
} 