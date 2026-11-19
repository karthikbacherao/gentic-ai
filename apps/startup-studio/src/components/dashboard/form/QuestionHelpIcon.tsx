'use client';

import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

type Props = {
  /** Clarifying context shown on hover / focus. */
  help: string;
  /** Accessible label for the icon button. */
  label?: string;
};

/** Compact help affordance for questionnaire prompts. */
export function QuestionHelpIcon({ help, label = 'More context for this question' }: Props) {
  if (!help.trim()) return null;

  return (
    <Tooltip title={help} arrow enterTouchDelay={0} describeChild>
      <IconButton
        size="small"
        aria-label={label}
        tabIndex={0}
        sx={{
          ml: 0.5,
          p: 0.35,
          color: 'text.secondary',
          verticalAlign: 'middle',
          '&:hover': { color: 'primary.main' },
        }}
      >
        <HelpOutlineIcon sx={{ fontSize: 18 }} />
      </IconButton>
    </Tooltip>
  );
}
