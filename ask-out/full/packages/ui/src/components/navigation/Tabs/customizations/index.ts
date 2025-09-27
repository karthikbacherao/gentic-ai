import { Theme } from '@mui/material/styles';

export interface TabsCustomization {
  container: any;
  tabs: any;
  tab: any;
}

export interface TabsCustomizationsType {
  common: TabsCustomization;
  standard: TabsCustomization;
  fullWidth: TabsCustomization;
  scrollable: TabsCustomization;
  pills: TabsCustomization;
  classic: TabsCustomization;
  modern: TabsCustomization;
  bootstrap: TabsCustomization;
  grayscale: TabsCustomization;
}

export const TabsCustomizations: TabsCustomizationsType = {
  common: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {},
    tab: {},
  },
  standard: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {},
    tab: {},
  },
  fullWidth: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {},
    tab: {},
  },
  scrollable: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {},
    tab: {},
  },
  pills: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {},
    tab: {
      background: '#ddd',
      borderRadius: '20px',
      mr: 2,
      '&.Mui-selected': {
        background: '#1976d2',
        color: '#fff',
      },
    },
  },
  classic: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {
      '& .MuiTabs-indicator': {
        backgroundColor: '#1976d2',
      },
    },
    tab: {
      color: '#1976d2',
      '&.Mui-selected': {
        color: '#1976d2',
      },
    },
  },
  modern: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {
      '& .MuiTabs-indicator': {
        backgroundColor: '#000',
      },
    },
    tab: {
      color: '#000',
      '&.Mui-selected': {
        color: '#000',
      },
    },
  },
  bootstrap: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {
      '& .MuiTabs-indicator': {
        backgroundColor: '#0d6efd',
      },
    },
    tab: {
      color: '#0d6efd',
      '&.Mui-selected': {
        color: '#0d6efd',
      },
    },
  },
  grayscale: {
    container: {
      p: 0,
      m: 1,
      bgcolor: '#fff',
    },
    tabs: {
      '& .MuiTabs-indicator': {
        backgroundColor: '#424242',
      },
    },
    tab: {
      color: '#424242',
      '&.Mui-selected': {
        color: '#424242',
      },
    },
  },
}; 