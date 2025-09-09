import { Box, Button, Typography, Container, Grid, Card, CardContent, Paper, Avatar } from '@mui/material';
import { grey, blue, green, red, purple } from '@mui/material/colors';
import settings from 'settings/config';
import Link from 'next/link'; 

const Email = () => {

  return (
    <div>
      <Typography variant="body1">
        Email:{" "}
        <Link href={`mailto:${settings.businessEmail}`} underline="hover">
          {settings.businessEmail}
        </Link>
      </Typography>
    </div>
  );
};

const Call = () => {

  return (
    <div>
      <Typography variant="body1">
        Phone:{" "}
        <Link href={`tel:${settings.businessPhone}`} underline="hover">
          {settings.businessPhone}
        </Link>
      </Typography>
    </div>
  );
};

const ContactPage = () => (
    <Box my={5} py={5} px={2} bgcolor="white">
        <Typography variant="h4" gutterBottom textAlign="center">
           Contact Us 
        </Typography>
        <Typography sx={{ px: { xs: 0, md: 20 }, mb: 3, fontSize: '18px' }}
										variant="body1" textAlign="center" gutterBottom>
					At {' '}
					<Box
					        component="span"
					        sx={{
					          background: settings.theme.logoColor,
					          WebkitBackgroundClip: 'text',
					          WebkitTextFillColor: 'transparent',
					          fontWeight: 'bold',
					        }}
					      >
					Gentic
					</Box>{', '}
					 we love to hear directly from our customers. When businesses are increasingly making it challenging to even find a customer support email address, we want to be {' '}
					<Box
					        component="span"
					        sx={{
					          background: settings.theme.logoColor,
					          WebkitBackgroundClip: 'text',
					          WebkitTextFillColor: 'transparent',
					          fontWeight: 'bold',
					        }}
					      >
					different
					</Box>{' '}
					. We’d like to share our email addresses and phone numbers directly. We’ll respond to everyone — but there's one condition. Send a detailed email with your use case or leave a voicemail if you prefer phone calls.
        </Typography>


        <Grid container spacing={4} justifyContent="center">
         	<Grid item xs={12} sm={6} md={4}>
         	    <Card
				 					elevation={0}
         	        sx={{
         	            p: 2,
         	            borderRadius: 10,
         	            textAlign: 'center',
         	            bgcolor: blue[100],
         	            border: `2px solid #ddd`,
         	        }}
         	    >
         	        <CardContent>
         	            <Typography variant="h5" gutterBottom sx={{ color: blue[800] }}>
											Phone	
         	            </Typography>
         	            <Typography variant="body2" sx={{ fontSize: '16px' }} gutterBottom>
For direct phone calls, leave a detailed voicemail with information about how we can help and what your business or personal use case is. 
         	            </Typography>
											<Call />
         	            <Button href={`tel:${settings.businessPhone}`} component={Link} variant="outlined" sx={{ border: '2px solid #ddd', color: blue[400], background: 'white' }}>
         	                Call Us
         	            </Button>
         	        </CardContent>
         	    </Card>
         	</Grid>
					<Grid item xs={12} sm={6} md={4}>
         	    <Card
				 					elevation={0}
         	        sx={{
         	            p: 2,
         	            borderRadius: 10,
         	            textAlign: 'center',
         	            bgcolor: green[100],
         	            border: `2px solid #ddd`,
         	        }}
         	    >
         	        <CardContent>
         	            <Typography variant="h5" gutterBottom sx={{ color: green[800] }}>
											E-mail
         	            </Typography>
         	            <Typography variant="body2" gutterBottom sx={{ fontSize: '16px' }}>
For emails: Tell us a little bit about yourself, your business and let us know how you'd like to use AI in your business workflows.
         	            </Typography>
											<Email />
											<Link href={`mailto:${settings.businessEmail}`} passHref>
         	            <Button variant="outlined" sx={{ border: '2px solid #ddd', color: green[400], background: 'white' }}>
         	                E-mail Us
         	            </Button>
											</Link>
         	        </CardContent>
         	    </Card>
         	</Grid>
        </Grid>
    </Box>
);

export default ContactPage;
