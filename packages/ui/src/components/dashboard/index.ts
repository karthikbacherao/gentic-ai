export { default as Dashboard } from './Dashboard';
export { default as StatCard } from './components/StatCard';
export { default as AppNavbar } from './components/AppNavbar';
export { default as Header } from './components/Header';
export { default as MainGrid } from './components/MainGrid';
export { default as SideMenu } from './components/SideMenu';
export { default as SideMenuMobile } from './components/SideMenuMobile';
export { default as SessionsChart } from './components/SessionsChart';
export { default as SelectContent } from './components/SelectContent';
export { default as Search } from './components/Search';
export { default as PageViewsBarChart } from './components/PageViewsBarChart';
export { default as OptionsMenu } from './components/OptionsMenu';
export { default as NavbarBreadcrumbs } from './components/NavbarBreadcrumbs';
export { default as MenuContent } from './components/MenuContent';
export { default as MenuButton } from './components/MenuButton';
export { default as HighlightedCard } from './components/HighlightedCard';
export { default as CustomizedTreeView } from './components/CustomizedTreeView';
export { default as CustomizedDataGrid } from './components/CustomizedDataGrid';
export { default as CustomDatePicker } from './components/CustomDatePicker';
export { default as ChartUserByCountry } from './components/ChartUserByCountry';
export { default as CardAlert } from './components/CardAlert';
export { default as BPODashboard } from './bpo-dashboard/BPODashboard';
export { default as VirtualAgentDashboard } from './virtual-agent-management/VirtualAgentDashboard';
export { default as AgentStudio } from './virtual-agent-management/pages/AgentStudio';
export { default as Analytics } from './virtual-agent-management/pages/Analytics';
export { default as SupervisorDashboard } from './virtual-agent-management/pages/SupervisorDashboard';
export { default as Coaching } from './virtual-agent-management/pages/Coaching';
export { default as Configuration } from './virtual-agent-management/pages/Configuration';
export { default as AgentView } from './virtual-agent-management/pages/AgentView';
export { UserProvider } from './virtual-agent-management/context/UserContext';

// Website Agent Dashboard
export { default as WebsiteAgentDashboard } from './website-agent/WebsiteAgentDashboard';

// AI Agent Dashboard
// @ts-nocheck
export { default as AIAgentDashboard } from './ai-agent/AIAgentDashboard';

// Customer Service Demo Dashboard
export { CustomerServiceDemoDashboard } from './customer-service/CustomerServiceDemoDashboard';
export { LifestyleCustomerSupportDemoDashboard } from './customer-support/LifestyleCustomerSupportDemoDashboard';

// Regulatory Compliance Dashboard
export * from './regulatory-compliance-dashboard';

// Export types
export type { StatCardProps } from './components/StatCard'; 

// Askable building blocks
export { default as PageHeader } from './components/PageHeader';
export { default as OnboardingStepCard } from './components/OnboardingStepCard';
export { default as KnowledgeSourceTable } from './components/KnowledgeSourceTable';
export { default as StatusChip } from './components/StatusChip';
export type { KnowledgeSource } from './components/KnowledgeSourceTable';
export { default as AddSourceDialog } from './components/AddSourceDialog';