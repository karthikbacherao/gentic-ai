'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { mvpPathwayCms } from '@/cms/mvp-scoping';
import { SCOPING_PATHWAY_IDS, type ScopingPathwayId } from '@/lib/mvp/pathways/types';

type Props = {
  value: ScopingPathwayId;
  locked?: boolean;
  onChange: (id: ScopingPathwayId) => void;
};

export function PathwayPicker({ value, locked, onChange }: Props) {
  return (
    <Stack spacing={2}>
      <Typography variant="h6" fontWeight={700}>
        Choose your scoping pathway
      </Typography>
      <Typography color="text.secondary">
        This shapes how candidates and journeys are drafted in the next section. All pathways share
        the same Refine step and Final PRD. Default is S1.
      </Typography>
      <FormControl disabled={locked}>
        <FormLabel>Pathway</FormLabel>
        <RadioGroup
          value={value}
          onChange={(e) => onChange(e.target.value as ScopingPathwayId)}
        >
          {SCOPING_PATHWAY_IDS.map((id) => {
            const meta = mvpPathwayCms[id];
            return (
              <FormControlLabel
                key={id}
                value={id}
                control={<Radio />}
                label={
                  <Box sx={{ py: 0.5 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography fontWeight={600}>{meta.label}</Typography>
                      {meta.recommended ? (
                        <Chip size="small" label="Recommended" color="primary" variant="outlined" />
                      ) : null}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {meta.blurb}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Best for: {meta.bestFit}
                    </Typography>
                  </Box>
                }
              />
            );
          })}
        </RadioGroup>
      </FormControl>
    </Stack>
  );
}
