'use client';

import Chip from '@mui/material/Chip';
import { mvpBudgetCopy, mvpIds } from '@/cms/mvp-scoping';

type Props = {
  mustDays: number;
  capDays: number;
  mustCredits: number;
  creditBudget: number;
  withinCap?: boolean;
};

export function BudgetMeterChip({
  mustDays,
  capDays,
  mustCredits,
  creditBudget,
  withinCap = true,
}: Props) {
  const label = mvpBudgetCopy.meterTemplate
    .replace('{days}', String(mustDays))
    .replace('{cap}', String(capDays))
    .replace('{credits}', String(mustCredits))
    .replace('{budget}', String(creditBudget));

  return (
    <Chip
      id={mvpIds.meter}
      size="small"
      color={withinCap ? 'default' : 'error'}
      variant={withinCap ? 'outlined' : 'filled'}
      label={label}
      sx={{ fontWeight: 600 }}
    />
  );
}
