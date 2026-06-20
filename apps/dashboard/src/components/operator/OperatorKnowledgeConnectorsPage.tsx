'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { PageHeader } from '@repo/ui/dashboard';
import { genticKnowledgeConnectorsPage } from '@/cms/gentic-dashboard';
import { vendorLabel } from '@/lib/gentic/integrations/categories';
import { useIntegrationsOps } from '@/lib/gentic/integrations/use-integrations-ops';
import { ConnectorsPageSkeleton } from '@/lib/ui/loading-states';

export default function OperatorKnowledgeConnectorsPage() {
  const ops = useIntegrationsOps();

  if (ops.authLoading || ops.loading) {
    return <ConnectorsPageSkeleton />;
  }

  return (
    <Box>
      <PageHeader
        title={genticKnowledgeConnectorsPage.title}
        subtitle={genticKnowledgeConnectorsPage.subtitle}
        actionButton={
          <Button component={Link} href="/integrations" variant="contained" endIcon={<OpenInNewIcon />}>
            Manage integrations
          </Button>
        }
      />

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Alert severity="info" sx={{ mb: 3 }}>
        Data connectors are backed by integration connections on your tenant. Configure vendors on the
        Integrations hub, then bind sources to knowledge collections.
      </Alert>

      {ops.connections.length === 0 ? (
        <Card variant="outlined">
          <CardContent>
            <Typography color="text.secondary">
              No integration connections yet. Add CRM, ticketing, or API vendors from Integrations.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Vendor</TableCell>
                <TableCell>Connection</TableCell>
                <TableCell>Profile</TableCell>
                <TableCell>Updated</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ops.connections.map((connection) => (
                <TableRow key={connection.id}>
                  <TableCell>{vendorLabel(connection.vendor)}</TableCell>
                  <TableCell>{connection.displayName || connection.id}</TableCell>
                  <TableCell>
                    {connection.hasProfile ? (
                      <Chip size="small" label="Configured" color="success" />
                    ) : (
                      <Chip size="small" label="Needs profile" />
                    )}
                  </TableCell>
                  <TableCell>
                    {connection.updatedAt
                      ? new Date(connection.updatedAt).toLocaleString()
                      : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
        <Button component={Link} href="/knowledge" variant="outlined">
          Knowledge hub
        </Button>
        <Button component={Link} href="/integrations" variant="outlined">
          Integrations
        </Button>
      </Stack>
    </Box>
  );
}
