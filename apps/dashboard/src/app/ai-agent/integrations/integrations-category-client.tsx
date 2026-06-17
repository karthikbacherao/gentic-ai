// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { useRouter } from 'next/navigation';
import {
  categoryLabel,
  filterConnectionsByCategory,
  type IntegrationCategory,
  vendorLabel,
  vendorsForCategory,
} from '@/lib/gentic/integrations/categories';
import { useIntegrationsOps } from '@/lib/gentic/integrations/use-integrations-ops';
import IntegrationsAdminPanel from './integrations-admin-panel';

type IntegrationsCategoryClientProps = {
  category: IntegrationCategory;
  defaultVendor?: string;
};

export default function IntegrationsCategoryClient({
  category,
  defaultVendor,
}: IntegrationsCategoryClientProps) {
  const router = useRouter();
  const initialVendor = defaultVendor ?? vendorsForCategory(category)[0] ?? 'hubspot';
  const ops = useIntegrationsOps(initialVendor);
  const filtered = filterConnectionsByCategory(ops.connections, category);

  if (ops.authLoading || ops.loading) {
    return <Typography color="text.secondary">Loading integrations…</Typography>;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            {categoryLabel(category)} integrations
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Tenant connections for {categoryLabel(category).toLowerCase()} vendors. Manage keys and profiles below.
          </Typography>
        </Box>
        <Button variant="text" onClick={() => router.push('/integrations')}>
          All integrations
        </Button>
      </Stack>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" gutterBottom>
            Supported vendors
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 2 }}>
            {vendorsForCategory(category).map((vendor) => (
              <Chip
                key={vendor}
                label={vendorLabel(vendor)}
                variant={ops.newVendor === vendor ? 'filled' : 'outlined'}
                onClick={() => ops.setNewVendor(vendor)}
              />
            ))}
          </Stack>

          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Vendor</TableCell>
                <TableCell>Profile</TableCell>
                <TableCell>Updated</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Typography variant="body2" color="text.secondary">
                      No {categoryLabel(category).toLowerCase()} connections yet. Add one below.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((row) => (
                  <TableRow
                    key={row.id}
                    hover
                    selected={row.id === ops.selectedId}
                    sx={{ cursor: 'pointer' }}
                    onClick={() => ops.setSelectedId(row.id)}
                  >
                    <TableCell>{row.displayName ?? vendorLabel(row.vendor)}</TableCell>
                    <TableCell>{row.vendor}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.hasProfile ? 'Configured' : 'No profile'}
                        color={row.hasProfile ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>{new Date(row.updatedAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <IntegrationsAdminPanel ops={ops} showConnectionList={false} />
    </Box>
  );
}
