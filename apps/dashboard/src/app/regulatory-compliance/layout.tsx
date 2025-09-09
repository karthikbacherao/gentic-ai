import { ReactNode } from "react";

interface RegulatoryComplianceLayoutProps {
	children: ReactNode;
}

export default function RegulatoryComplianceLayout({ children }: RegulatoryComplianceLayoutProps) {
	return (
		<div className="regulatory-compliance-layout">
			{children}
		</div>
	);
} 