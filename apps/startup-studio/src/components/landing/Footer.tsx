import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { launchOsFooter, launchOsIds } from '@/cms/launchos';
import { LandingSsrContent } from '@/components/seo/LandingSsrContent';

export function Footer() {
  return (
    <Box
      id={launchOsIds.footer.root}
      component="footer"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        py: 4,
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(2, 6, 23, 0.9)',
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative' }}>
        <Typography variant="body2" color="text.secondary" textAlign="center">
          {launchOsFooter.copyright}
        </Typography>
        <LandingSsrContent />
      </Container>
    </Box>
  );
}
