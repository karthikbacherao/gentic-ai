'use client';

import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { businessPathwayCms, hypothesisPathwayCms } from '@/cms/hypothesis';
import type { BusinessPathwayId, HypothesisPathwayId } from '@/lib/hypothesis/artifacts/pathways';

type HypothesisProps = {
  kind: 'hypothesis';
  value: HypothesisPathwayId;
  locked?: boolean;
  onChange: (id: HypothesisPathwayId) => void;
};

type BusinessProps = {
  kind: 'business';
  value: BusinessPathwayId;
  locked?: boolean;
  onChange: (id: BusinessPathwayId) => void;
};

type Props = HypothesisProps | BusinessProps;

const HYP_EDITABLE: HypothesisPathwayId[] = [
  'A1_strategyzer_xyz',
  'A2_yc_hair_on_fire',
  'A3_hbs_switching',
];

export function PathwaySelectPanel(props: Props) {
  if (props.kind === 'hypothesis') {
    const selected =
      props.value === 'A4_sequoia_future_back' ? 'A1_strategyzer_xyz' : props.value;
    return (
      <Stack spacing={2}>
        <Typography variant="h6" fontWeight={700}>
          Choose how you’ll write the hypothesis
        </Typography>
        <Typography color="text.secondary">
          This choice shapes the questionnaire on the next screen and what Phase 6 will test. You can
          still prefill from Phase 4 after you pick.
        </Typography>
        <FormControl disabled={props.locked}>
          <FormLabel>Hypothesis pathway</FormLabel>
          <RadioGroup
            value={selected}
            onChange={(e) => props.onChange(e.target.value as HypothesisPathwayId)}
          >
            {HYP_EDITABLE.map((id) => {
              const meta = hypothesisPathwayCms[id];
              return (
                <FormControlLabel
                  key={id}
                  value={id}
                  control={<Radio />}
                  label={
                    <Box sx={{ py: 0.5 }}>
                      <Typography fontWeight={600}>{meta.label}</Typography>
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
            <FormControlLabel
              value="A4_sequoia_future_back"
              disabled
              control={<Radio />}
              label={
                <Box sx={{ py: 0.5 }}>
                  <Typography fontWeight={600}>
                    {hypothesisPathwayCms.A4_sequoia_future_back.label}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {hypothesisPathwayCms.A4_sequoia_future_back.blurb}
                  </Typography>
                </Box>
              }
            />
          </RadioGroup>
        </FormControl>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h6" fontWeight={700}>
        Choose your business-model lens
      </Typography>
      <Typography color="text.secondary">
        Default for bootstrapped founders is Lean Canvas + moats. Other pathways open a matching
        questionnaire next.
      </Typography>
      <FormControl disabled={props.locked}>
        <FormLabel>Business model pathway</FormLabel>
        <RadioGroup
          value={props.value}
          onChange={(e) => props.onChange(e.target.value as BusinessPathwayId)}
        >
          {(Object.keys(businessPathwayCms) as BusinessPathwayId[]).map((id) => {
            const meta = businessPathwayCms[id];
            return (
              <FormControlLabel
                key={id}
                value={id}
                control={<Radio />}
                label={
                  <Box sx={{ py: 0.5 }}>
                    <Typography fontWeight={600}>{meta.label}</Typography>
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
