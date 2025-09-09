import { RegulatoryComplianceDashboard, MeetingsPage } from "@repo/ui/dashboard/regulatory-compliance-dashboard";

export default function MeetingsPageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="Meetings Management"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Meetings" }
			]}
		>
			<MeetingsPage />
		</RegulatoryComplianceDashboard>
	);
} 