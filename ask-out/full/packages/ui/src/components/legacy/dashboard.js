import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';

export default function Dashboard({ session }) {
	return (
		<>
		<Box>
		<Typography variant='h5'>
		Welcome!
		</Typography>

		<Typography variant='h6'>
		Let's get started. 
		</Typography>
		<Button
			variant="contained"
			component="a"
			href="/org">
		Create a project
		</Button>
		</Box>
		</>
	);
}
