import { RegulatoryComplianceDashboard, OnboardingPage } from "@repo/ui/dashboard";

export default function OnboardingPageRoute() {
	return (
		<RegulatoryComplianceDashboard
			title="Post-Incorporation Onboarding"
			breadcrumbs={[
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Regulatory Compliance", href: "/dashboard/regulatory-compliance" },
				{ label: "Onboarding" }
			]}
		>
			<OnboardingPage />
		</RegulatoryComplianceDashboard>
	);
} 