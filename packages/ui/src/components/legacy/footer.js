'use client';
import { Typography, Box, Container } from '@mui/material';
import Link from 'next/link';
import settings from 'settings/config';

export default function Footer() {

  const theme = settings.theme; 
  const isTransparent = theme.appBarStyle  === 'transparent';
	const isModern = theme.style === "modern";
	const linkedInUrl = settings.linkedInUrl || "https://www.linkedin.com/company/105597897/";
	return (
		<footer>
      <Box 
					sx={{
									p: 0.5,
									background: isTransparent ? 'transparent' : '#fff',
									boxShadow: isModern ? 'none': 4,
									zIndex: 10000
							}}>
        <Container maxWidth="lg" suppressHydrationWarning>
          <Typography variant="body2" color="textSecondary" align="center" suppressHydrationWarning>
            {'© '}
            <Link color="inherit" href={`${settings.websiteUrl}/#`}>
             {settings.websiteName} 
            </Link>{' '}
            <Link color="inherit" href="https://gentic.in">
             {settings.logoSubText} 
            </Link>{' '}
            {new Date().getFullYear()}
            {'. '}
            <Link href={`${settings.websiteUrl}/privacy`} color="inherit" aria-label="Privacy Policy">
              Privacy
            </Link>{' '}
            |{' '}
            <Link href={`${settings.websiteUrl}/terms`} color="inherit" aria-label="Terms">
              Terms
            </Link>{' '}
            |{' '}
            <Link href={linkedInUrl} color="inherit" aria-label="LinkedIn Url">
						Follow Us
						</Link>
          </Typography>
        </Container>
      </Box>
		</footer>
		);
}
