import type { SxProps, Theme } from '@mui/material/styles';

/** Prevents outlined MUI labels from overlapping the field border notch. */
export const outlinedFieldSx: SxProps<Theme> = {
  '& .MuiInputLabel-root': {
    backgroundColor: 'background.paper',
    px: 0.5,
  },
};
