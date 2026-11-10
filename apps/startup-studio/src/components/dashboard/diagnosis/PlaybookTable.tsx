'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

export type PlaybookRow = {
  id: string;
  gap: string;
  channel: string;
  action: string;
};

export function PlaybookTable({
  id,
  title,
  rows,
}: {
  id: string;
  title?: string;
  rows: PlaybookRow[];
}) {
  if (!rows.length) {
    return (
      <Box id={id} sx={{ mb: 2 }}>
        {title ? (
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            {title}
          </Typography>
        ) : null}
        <Typography variant="body2" color="text.secondary">
          No execution gaps — no mitigations required.
        </Typography>
      </Box>
    );
  }

  return (
    <Box id={id} sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
      ) : null}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label={title || 'Mitigation playbook'}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Gap</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Channel</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} id={row.id} hover>
                <TableCell sx={{ fontWeight: 700, verticalAlign: 'top' }}>{row.gap}</TableCell>
                <TableCell sx={{ verticalAlign: 'top' }}>{row.channel}</TableCell>
                <TableCell sx={{ color: 'text.secondary', verticalAlign: 'top' }}>
                  {row.action}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
