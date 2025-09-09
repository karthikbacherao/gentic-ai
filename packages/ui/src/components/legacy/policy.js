import { Container, Typography } from '@mui/material';

export default function Policy ({ title, data }) {
	return (
		<Container maxWidth="sm" sx={{ bgcolor: '#ddd', p: 4, mt: 8 }}>
			<Typography variant="h1" sx={{ fontSize: '32px', mb: 3 }}> {title} </Typography>
			<Typography style={{ wordWrap: "break-word", whiteSpace: 'pre-line' }}
				variant="body1">{data}</Typography>
		</Container>
	)
}
