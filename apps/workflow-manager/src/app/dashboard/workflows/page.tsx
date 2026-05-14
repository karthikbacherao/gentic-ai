import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Link from 'next/link';
import { listDefinitionIds } from '@/lib/definitions-store';
import CreateWorkflowForm from './CreateWorkflowForm';

export default async function WorkflowsPage() {
  const ids = await listDefinitionIds();
  return (
    <Box sx={{ p: 2, maxWidth: 720 }}>
      <Typography variant="h5" gutterBottom>
        Workflow definitions
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Markdown files under <code>content/workflows</code>. IDs: lowercase letters, digits, hyphen.
      </Typography>
      <CreateWorkflowForm />
      <Typography variant="subtitle1" sx={{ mt: 2 }}>
        Existing
      </Typography>
      <List dense>
        {ids.length === 0 ? (
          <ListItem>
            <ListItemText primary="No definitions yet — create one above or add files under content/workflows." />
          </ListItem>
        ) : (
          ids.map((id) => (
            <ListItem key={id} disablePadding>
              <ListItemButton component={Link} href={`/dashboard/editor/${id}`}>
                <ListItemText primary={id} secondary={`/dashboard/editor/${id}`} />
              </ListItemButton>
            </ListItem>
          ))
        )}
      </List>
    </Box>
  );
}
