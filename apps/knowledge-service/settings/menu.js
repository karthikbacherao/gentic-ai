import HomeIcon from '@mui/icons-material/Home';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AssistantIcon from '@mui/icons-material/Assistant';
import AutoGraphIcon from '@mui/icons-material/AutoGraph';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import ListIcon from '@mui/icons-material/List';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import SettingsIcon from '@mui/icons-material/Settings';
import GroupIcon from '@mui/icons-material/Group';
import TaskIcon from '@mui/icons-material/Task';
import SchoolIcon from '@mui/icons-material/School';
import DatasetIcon from '@mui/icons-material/Dataset';
import ChatBubbleIcon from '@mui/icons-material/ChatBubble';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import PersonIcon from '@mui/icons-material/Person';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';

const WEBSITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL;

const menuItems = [
		{	
			name: 'Dashboard', 
			url: `${WEBSITE_URL}/dashboard`, 
			icon: <HomeIcon />, 
			section: 'Home' 
		},
		{	
			name: 'Reports', 
			url: `${WEBSITE_URL}/dashboard/reports`, 
			icon: <DatasetIcon />, 
			section: 'Home' 
		},
		{	
			name: 'Edit Workflow', 
			url: `${WEBSITE_URL}/dashboard/workflows`,
			icon: <GroupIcon />, 
			section: 'Workflows' 
		},
		{	
			name: 'Subscription', 
			url: `${WEBSITE_URL}/dashboard/subscription`, 
			icon: <CurrencyRupeeIcon />, 
			section: 'Settings',
		},
		{	
			name: 'Configure', 
			url: `${WEBSITE_URL}/dashboard/settings`, 
			icon: <SettingsIcon />, 
			section: "Settings",
		},
		{	
			name: 'Model Maps', 
			url: `${WEBSITE_URL}/dashboard/settings`, 
			icon: <SettingsIcon />, 
			section: "Settings",
			subItem: true
		},
];

const menuConfig = {
	items: menuItems,
};

export default menuConfig;
