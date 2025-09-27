import { Theme } from '@mui/material/styles';

export interface FavIconCustomization {
  icon: any;
}

export interface FavIconCustomizationsType {
  common: FavIconCustomization;
  standard: FavIconCustomization;
  compact: FavIconCustomization;
  elevated: FavIconCustomization;
  minimal: FavIconCustomization;
  classic: FavIconCustomization;
  modern: FavIconCustomization;
  bootstrap: FavIconCustomization;
  grayscale: FavIconCustomization;
}

export const FavIconCustomizations: FavIconCustomizationsType = {
  common: {
    icon: {},
  },
  standard: {
    icon: {
      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
    },
  },
  compact: {
    icon: {
      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))',
    },
  },
  elevated: {
    icon: {
      filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))',
    },
  },
  minimal: {
    icon: {},
  },
  classic: {
    icon: {
      filter: 'drop-shadow(0 2px 4px rgba(25, 118, 210, 0.2))',
    },
  },
  modern: {
    icon: {
      filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
    },
  },
  bootstrap: {
    icon: {
      filter: 'drop-shadow(0 2px 4px rgba(13, 110, 253, 0.2))',
    },
  },
  grayscale: {
    icon: {
      filter: 'drop-shadow(0 2px 4px rgba(66, 66, 66, 0.2))',
    },
  },
}; 