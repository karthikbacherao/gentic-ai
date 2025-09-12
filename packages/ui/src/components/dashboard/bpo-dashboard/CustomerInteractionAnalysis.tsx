// @ts-nocheck
import React from 'react';
import { Box, Grid, Paper, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip, Stack, Button, Dialog, DialogTitle, DialogContent } from '@mui/material';
import { interactionsData } from './demo-data/interactionsData';

const CustomerInteractionAnalysis: React.FC = () => {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState(null);

  const handleOpen = (interaction) => {
    setSelected(interaction);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2 }}>Customer Interaction Playback & Analysis</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2">Recent Customer Interactions</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Customer</TableCell>
                  <TableCell>Agent</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Date/Time</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>CSAT</TableCell>
                  <TableCell>Sentiment</TableCell>
                  <TableCell>Keywords</TableCell>
                  <TableCell>Details</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {interactionsData.map((i) => (
                  <TableRow key={i.interactionId}>
                    <TableCell>{i.customerId}</TableCell>
                    <TableCell>{i.agentName}</TableCell>
                    <TableCell>{i.type}</TableCell>
                    <TableCell>{i.dateTime}</TableCell>
                    <TableCell>{i.duration}</TableCell>
                    <TableCell>{i.csat}</TableCell>
                    <TableCell><Chip label={i.sentiment} color={i.sentiment === 'positive' ? 'success' : i.sentiment === 'negative' ? 'error' : 'default'} size="small" /></TableCell>
                    <TableCell>{i.keywords.join(', ')}</TableCell>
                    <TableCell><Button size="small" onClick={() => handleOpen(i)}>View</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12 }}>
          {/* Modal for interaction details */}
          <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>Interaction Details</DialogTitle>
            <DialogContent>
              {selected && (
                <Box>
                  <Typography variant="subtitle2">Customer: {selected.customerId}</Typography>
                  <Typography variant="subtitle2">Agent: {selected.agentName}</Typography>
                  <Typography variant="body2">Type: {selected.type}</Typography>
                  <Typography variant="body2">Date/Time: {selected.dateTime}</Typography>
                  <Typography variant="body2">Duration: {selected.duration}</Typography>
                  <Typography variant="body2">CSAT: {selected.csat}</Typography>
                  <Typography variant="body2">Sentiment: {selected.sentiment}</Typography>
                  <Typography variant="body2">Keywords: {selected.keywords.join(', ')}</Typography>
                  <Typography variant="body2" sx={{ mt: 2 }}>Summary: {selected.transcriptSummary}</Typography>
                  {/* AI/Compliance/Emotion/KB suggestions would go here */}
                </Box>
              )}
            </DialogContent>
          </Dialog>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CustomerInteractionAnalysis; 