import React from 'react';
import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { bootstrapTheme, muiTheme, whiteAppbarTheme as whiteAppBarTheme, transparentTheme as transparentAppBarTheme } from '@repo/themes';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import AppBar from '@repo/ui/components/appbar';
import { Box } from '@mui/material';
import { Analytics } from '@vercel/analytics/react';

const RootLayout = ({ children }) => {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css?family=Roboto:300,400,500,700&display=swap"
        />
      </head>
      <body>
			<AppRouterCacheProvider options={{ enableCssLayer: true }}>
        <ThemeProvider theme={muiTheme}>
          <CssBaseline />
         {children}
        </ThemeProvider>
				<Analytics />
				</AppRouterCacheProvider>
      </body>
    </html>
  );
};

export default RootLayout;
