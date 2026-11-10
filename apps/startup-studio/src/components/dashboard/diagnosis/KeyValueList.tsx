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

export function KeyValueList({
  id,
  title,
  items,
}: {
  id: string;
  title?: string;
  items: Array<{ id: string; label: string; value: string }>;
}) {
  return (
    <Box id={id} component="section" sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
          {title}
        </Typography>
      ) : null}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label={title || 'Details'}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, width: '36%' }}>Field</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Value</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} hover>
                <TableCell id={`${item.id}-label`} sx={{ color: 'text.secondary' }}>
                  {item.label}
                </TableCell>
                <TableCell id={item.id} sx={{ fontWeight: 600 }}>
                  {item.value}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
