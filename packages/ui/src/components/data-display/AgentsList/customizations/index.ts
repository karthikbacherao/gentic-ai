import { Theme } from '@mui/material/styles';

export interface AgentsListCustomization {
  container: any;
  minHeight: any;
  gridSpacing: number;
  agentItem: any;
}

export interface AgentsListCustomizationsType {
  common: AgentsListCustomization;
  standard: AgentsListCustomization;
  compact: AgentsListCustomization;
  elevated: AgentsListCustomization;
  minimal: AgentsListCustomization;
  classic: AgentsListCustomization;
  modern: AgentsListCustomization;
  bootstrap: AgentsListCustomization;
  grayscale: AgentsListCustomization;
}

export const AgentsListCustomizations: AgentsListCustomizationsType = {
  common: {
    container: {
      padding: 4,
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 2,
    agentItem: {
      p: 2,
      border: '1px solid #e0e0e0',
      borderRadius: 4,
    },
  },
  standard: {
    container: {
      padding: 6,
      backgroundColor: '#f5f7fa',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 3,
    agentItem: {
      p: 3,
      border: '1px solid #e0e0e0',
      borderRadius: 8,
      backgroundColor: '#fff',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      },
    },
  },
  compact: {
    container: {
      padding: 3,
      backgroundColor: '#f8f9fa',
    },
    minHeight: {
      minHeight: '80vh',
    },
    gridSpacing: 2,
    agentItem: {
      p: 2,
      border: '1px solid #e0e0e0',
      borderRadius: 6,
      backgroundColor: '#fff',
      boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
    },
  },
  elevated: {
    container: {
      padding: 8,
      backgroundColor: '#f0f0f0',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 4,
    agentItem: {
      p: 4,
      border: '1px solid #e0e0e0',
      borderRadius: 12,
      backgroundColor: '#fff',
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
      },
    },
  },
  minimal: {
    container: {
      padding: 2,
      backgroundColor: '#fafafa',
    },
    minHeight: {
      minHeight: '60vh',
    },
    gridSpacing: 1,
    agentItem: {
      p: 1.5,
      border: '1px solid #e0e0e0',
      borderRadius: 4,
      backgroundColor: '#fff',
    },
  },
  classic: {
    container: {
      padding: 6,
      backgroundColor: '#e3f2fd',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 3,
    agentItem: {
      p: 3,
      border: '2px solid #bbdefb',
      borderRadius: 4,
      backgroundColor: '#fff',
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
    },
  },
  modern: {
    container: {
      padding: 8,
      backgroundColor: '#f0f0f0',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 4,
    agentItem: {
      p: 4,
      border: '1px solid #e0e0e0',
      borderRadius: 12,
      backgroundColor: '#fff',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: '0 12px 40px rgba(0,0,0,0.2)',
      },
    },
  },
  bootstrap: {
    container: {
      padding: 6,
      backgroundColor: '#e7f3ff',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 3,
    agentItem: {
      p: 3,
      border: '2px solid #cce7ff',
      borderRadius: '0.375rem',
      backgroundColor: '#fff',
      boxShadow: '0 2px 8px rgba(13, 110, 253, 0.1)',
    },
  },
  grayscale: {
    container: {
      padding: 6,
      backgroundColor: '#f5f5f5',
    },
    minHeight: {
      minHeight: '100vh',
    },
    gridSpacing: 3,
    agentItem: {
      p: 3,
      border: '2px solid #e0e0e0',
      borderRadius: 4,
      backgroundColor: '#fff',
      boxShadow: '0 2px 8px rgba(66, 66, 66, 0.1)',
    },
  },
}; 