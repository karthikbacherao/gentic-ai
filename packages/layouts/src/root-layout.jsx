import * as React from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';

export default function RootLayout(props) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ThemeProvider theme={props.theme}>
            {/* CssBaseline kickstart an elegant, consistent, and simple baseline to build upon. */}
            <CssBaseline />
            {props.children}
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
/*
import * as React from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v13-appRouter';
import CssBaseline from '@mui/material/CssBaseline'; 
import { ThemeProvider } from '@mui/material/styles';
import { Analytics } from '@vercel/analytics/react';
import { LogglyProvider } from '@repo/lib/loggly/provider';

export default function RootLayout({ children, theme }) {
  return (
    <html lang="en">
      <body>
			<AppRouterCacheProvider options={{ enableCssLayer: true }}>
				<ThemeProvider>
				<LogglyProvider options={{ sendConsoleErrors: true }} providers={{}}>
       	<CssBaseline />
         {children}
				<Analytics />
				</LogglyProvider>
				</ThemeProvider>
			</AppRouterCacheProvider>
      </body>
    </html>
  );
};
*/
