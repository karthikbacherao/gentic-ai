'use client'
import { useState } from 'react';
import { TextField, Divider, List, ListItem, Paper, Button, Container, CssBaseline, Typography } from '@mui/material'; 
import GitHubIcon from '@mui/icons-material/GitHub';
import GoogleIcon from '@mui/icons-material/Google';
import FacebookIcon from '@mui/icons-material/Facebook';
import { signIn, signOut, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'
import { useLoggly } from '@repo/lib/loggly/provider';
import { useProviders } from '@repo/ui/components/auth/providers';
import ActionButton from '@repo/ui/components/ActionButton';

const buttonStyle = {
  margin: '16px 0',
};

const paperStyle = {
	marginTop: '20px',
  alignItems: 'center',
  padding: '30px',
  backgroundColor: '#fff', // grey[500]
};

export default function Login({ settings }) {

	const providers = useProviders();

	const { data: session } = useSession();
	const [email, setEmail] = useState("");
  const [error, setError] = useState("");
	const router = useRouter()
	const searchParams = useSearchParams();
	const logger = useLoggly();
	const src = searchParams.get('src');

  if (!providers) return <p>Loading...</p>;

 	// Handle form submission for Email sign-in
  const handleEmailSignIn = async (event) => {
    event.preventDefault();
    if (!email) {
      setError("Please enter a valid email address.");
      return { status: 400, msg: 'enter a valid email address' };
    }

    try {
			// just for debugging email logins, remove later.
			logger.info('logging in - email  ', email);
      setError(""); // Clear error if any
      await signIn("email", { email });
      setEmail(""); // Clear email input on successful submission
			return { status: 200, msg: 'success' };
    } catch (err) {
			logger.error(err, 'error logging in - email', email);
      setError("Failed to sign in. Please try again.");
      return { status: 400, msg: 'sign in failed. try again.' };
    }
  };

	const handleLogin = async (provider) => {

		try {
			logger.info('logging in ', src, session);
			await signIn(provider, { redirectTo: '/dashboard' });
			return { status: 200, msg: 'success' };
		} catch (error) {
			logger.error(error);
			router.push('/not-found');
			return { status: 400, msg: 'sign in failed' };
		}
  };

	return (
      <Paper elevation={0} style={paperStyle}>
        <Typography component="h1" variant="h5" textAlign="center">
         Welcome to {settings.websiteName} 
        </Typography>

				<Container sx={{bgcolor: '#eee', padding: '10px', marginTop: '10px'}}>
				<List>

				{Object.values(providers).filter(provider => provider.name !== "Email")
				.map((provider) => (
				<ListItem key={provider.name}>
 					<ActionButton
        	  fullWidth
        	  variant="contained"
        	  style={buttonStyle}
						aria-label={`Sign in with ${provider.name}`}
        	  startIcon={provider.name == "Google" ? <GoogleIcon /> : null}
        	  onClickHandler={() => handleLogin(provider.id)}
        	>
        	  Sign in with {provider.name}
        	</ActionButton>
        </ListItem>
      	))}

				</List>
				</Container>
      
      	<Divider variant="fullWidth" sx={{ color: '#000', marginY: 2, fontSize: '20px'}}> Or </Divider>

				<Container sx={{bgcolor: '#eee', padding: '20px'}}>
      	<Typography variant="h6" gutterBottom>
      	  Sign in with Email
      	</Typography>
      	<form onSubmit={handleEmailSignIn} noValidate>
      	  <TextField
      	    id="email"
						autoComplete="email"
      	    label="Email address"
      	    type="email"
      	    fullWidth
      	    required
      	    margin="normal"
      	    value={email}
      	    onChange={(e) => setEmail(e.target.value)}
      	    error={!!error}
      	    helperText={error || "Enter your email to sign in"}
      	    aria-required="true"
      	    aria-describedby="email-helper-text"
      	  />
      	  <ActionButton
      	    id="email-signin-btn"
      	    type="submit"
      	    variant="contained"
      	    color="primary"
      	    aria-label="Submit email for sign-in"
      	    fullWidth
						onClickHandler={handleEmailSignIn}
      	    sx={{ mt: 2 }}
      	  >
      	    Sign in with Email
      	  </ActionButton>
      	</form> 
				</Container>

	      </Paper>
	);
}

