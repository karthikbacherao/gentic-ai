import AppBarComponent from './appbar-component';
import settings from 'settings/config';
import { useProviders } from '@repo/ui/components/auth/providers';

export default async function ToolBar({ variant, ssr=true, name, subText, logoColor, hideOnScroll=false, showDashboardButton=false }) {

  const theme = settings.theme; 
  const isTransparent = theme.appBarStyle  === 'transparent';

	return (
		<AppBarComponent
										 hideOnScroll={hideOnScroll}
										 showDashboardButton={showDashboardButton}
										 settings={settings} 
										 isTransparent={isTransparent} 
										 name={name}
										 subText={subText}
										 logoColor={logoColor}
										 variant={variant ?? "regular"} />		
	);
}
