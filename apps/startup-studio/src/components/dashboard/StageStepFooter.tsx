'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

type Props = {
  backId?: string;
  primaryId: string;
  backLabel?: string;
  primaryLabel: string;
  onBack?: () => void;
  onPrimary: () => void;
  primaryDisabled?: boolean;
};

export function StageStepFooter({
  backId,
  primaryId,
  backLabel = 'Back',
  primaryLabel,
  onBack,
  onPrimary,
  primaryDisabled,
}: Props) {
  return (
    <Box
      component="footer"
      sx={{
        position: 'sticky',
        bottom: 0,
        mt: 4,
        pt: 2,
        pb: 1,
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={1.5} justifyContent="flex-end">
        {onBack ? (
          <Button id={backId} variant="outlined" onClick={onBack}>
            {backLabel}
          </Button>
        ) : null}
        <Button id={primaryId} variant="contained" onClick={onPrimary} disabled={primaryDisabled}>
          {primaryLabel}
        </Button>
      </Stack>
    </Box>
  );
}
