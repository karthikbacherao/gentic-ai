'use client';
import { createTheme, alpha, getContrastRatio } from '@mui/material';
import { Roboto } from 'next/font/google';
import settings from 'settings/config';
import { blue, violet } from '@mui/material/colors';


const roboto = Roboto({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin'],
  display: 'swap',
});

const primaryBase = settings.theme.primaryColor;
const secondaryBase = settings.theme.secondaryColor;
const primaryMain = alpha(primaryBase, 0.7);
const secondaryMain = alpha(secondaryBase, 0.7);
const violetBase = '#7F00FF';
const violetMain = alpha(violetBase, 0.7);

// MUI default theme
const muiTheme = createTheme({
	palette: {
    violet: {
      main: violetMain,
      light: alpha(violetBase, 0.5),
      dark: alpha(violetBase, 0.9),
      contrastText: getContrastRatio(violetMain, '#fff') > 4.5 ? '#fff' : '#111',
		},
	},
	typography: {
    fontFamily: roboto.style.fontFamily,
	},
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
	}
});

export default muiTheme;
