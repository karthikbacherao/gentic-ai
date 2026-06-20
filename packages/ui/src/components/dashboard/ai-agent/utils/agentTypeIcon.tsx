import * as React from 'react';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import RoomServiceIcon from '@mui/icons-material/RoomService';
import GroupsIcon from '@mui/icons-material/Groups';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import EventIcon from '@mui/icons-material/Event';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import SchoolIcon from '@mui/icons-material/School';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import SmartToyIcon from '@mui/icons-material/SmartToy';

const LEGACY_ICON_KEYS: Record<string, string> = {
  support: 'support',
  school: 'qna',
  hr: 'hr-assistant',
  sales: 'lead-generation',
  health: 'meeting-scheduler',
  shopping: 'ecommerce-assistant',
};

const CATEGORY_TYPE_MAP: Record<string, string> = {
  'customer support': 'support',
  'customer service': 'support',
  'sales & lead generation': 'lead-generation',
  'sales & marketing': 'lead-generation',
  'hr & recruitment': 'hr-assistant',
  'internal tools': 'hr-assistant',
  'e-commerce': 'ecommerce-assistant',
  healthcare: 'meeting-scheduler',
  education: 'qna',
  hospitality: 'receptionist',
  productivity: 'meeting-scheduler',
  'real estate': 'real-estate',
  'booking & scheduling': 'meeting-scheduler',
  'technical support': 'technical-support',
  custom: 'support',
};

export function getAgentTypeIcon(type: string, props?: SvgIconProps): React.ReactElement {
  const normalizedType = LEGACY_ICON_KEYS[type] ?? type;

  switch (normalizedType) {
    case 'support':
    case 'customer-support':
    case 'technical-support':
      return <SupportAgentIcon {...props} />;
    case 'qna':
    case 'education-assistant':
      return <QuestionAnswerIcon {...props} />;
    case 'receptionist':
      return <RoomServiceIcon {...props} />;
    case 'hr-assistant':
      return <GroupsIcon {...props} />;
    case 'lead-generation':
    case 'sales-agent':
      return <TrendingUpIcon {...props} />;
    case 'real-estate':
      return <HomeWorkIcon {...props} />;
    case 'meeting-scheduler':
    case 'appointment-scheduler':
      return <EventIcon {...props} />;
    case 'site-visit-booking':
      return <LocationOnIcon {...props} />;
    case 'ecommerce-assistant':
      return <ShoppingCartIcon {...props} />;
    default:
      return <SmartToyIcon {...props} />;
  }
}

export function getAgentCategoryIcon(category: string, props?: SvgIconProps): React.ReactElement {
  const mappedType = CATEGORY_TYPE_MAP[category.toLowerCase()];
  if (mappedType) {
    return getAgentTypeIcon(mappedType, props);
  }
  if (category.toLowerCase().includes('health')) {
    return <HealthAndSafetyIcon {...props} />;
  }
  if (category.toLowerCase().includes('education')) {
    return <SchoolIcon {...props} />;
  }
  return <SupportAgentIcon {...props} />;
}

export function getTemplateIcon(
  template: { type?: string; icon?: string; category?: string },
  props?: SvgIconProps,
): React.ReactElement {
  if (template.type) {
    return getAgentTypeIcon(template.type, props);
  }
  if (template.icon && LEGACY_ICON_KEYS[template.icon]) {
    return getAgentTypeIcon(template.icon, props);
  }
  if (template.category) {
    return getAgentCategoryIcon(template.category, props);
  }
  return <SmartToyIcon {...props} />;
}
