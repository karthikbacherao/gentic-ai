'use client';

import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { mvpFrameworkRows } from '@/cms/mvp-scoping';

export function FrameworkExplainerTable() {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
      <Table size="small" aria-label="MVP scoping frameworks">
        <TableHead>
          <TableRow>
            <TableCell>
              <Typography fontWeight={700}>Framework</Typography>
            </TableCell>
            <TableCell>
              <Typography fontWeight={700}>MVP definition</Typography>
            </TableCell>
            <TableCell>
              <Typography fontWeight={700}>Scoping error it prevents</Typography>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {mvpFrameworkRows.map((row) => (
            <TableRow key={row.name}>
              <TableCell sx={{ verticalAlign: 'top', fontWeight: 600 }}>{row.name}</TableCell>
              <TableCell sx={{ verticalAlign: 'top' }}>{row.mvpDefinition}</TableCell>
              <TableCell sx={{ verticalAlign: 'top' }}>{row.scopingError}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
