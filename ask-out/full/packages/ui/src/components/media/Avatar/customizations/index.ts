import { Theme } from '@mui/material/styles';

export interface AvatarCustomization {
  avatar: any;
  borderColor: string;
  statusColors: {
    online: string;
    offline: string;
    away: string;
    busy: string;
  };
  statusBorderColor: string;
  status?: any;
}

export interface AvatarCustomizationsType {
  common: AvatarCustomization;
  classic: AvatarCustomization;
  modern: AvatarCustomization;
  bootstrap: AvatarCustomization;
  grayscale: AvatarCustomization;
}

export const AvatarCustomizations: AvatarCustomizationsType = {
  common: {
    avatar: {},
    borderColor: '#e0e0e0',
    statusColors: {
      online: '#4caf50',
      offline: '#9e9e9e',
      away: '#ff9800',
      busy: '#f44336',
    },
    statusBorderColor: '#ffffff',
  },
  classic: {
    avatar: {
      backgroundColor: '#1976d2',
      color: '#ffffff',
    },
    borderColor: '#1976d2',
    statusColors: {
      online: '#4caf50',
      offline: '#9e9e9e',
      away: '#ff9800',
      busy: '#f44336',
    },
    statusBorderColor: '#ffffff',
  },
  modern: {
    avatar: {
      backgroundColor: '#000000',
      color: '#ffffff',
    },
    borderColor: '#000000',
    statusColors: {
      online: '#00c853',
      offline: '#757575',
      away: '#ff6d00',
      busy: '#d50000',
    },
    statusBorderColor: '#ffffff',
  },
  bootstrap: {
    avatar: {
      backgroundColor: '#0d6efd',
      color: '#ffffff',
    },
    borderColor: '#0d6efd',
    statusColors: {
      online: '#198754',
      offline: '#6c757d',
      away: '#ffc107',
      busy: '#dc3545',
    },
    statusBorderColor: '#ffffff',
  },
  grayscale: {
    avatar: {
      backgroundColor: '#424242',
      color: '#ffffff',
    },
    borderColor: '#424242',
    statusColors: {
      online: '#4caf50',
      offline: '#9e9e9e',
      away: '#ff9800',
      busy: '#f44336',
    },
    statusBorderColor: '#ffffff',
  },
}; 