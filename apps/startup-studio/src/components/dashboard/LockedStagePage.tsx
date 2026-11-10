import Typography from '@mui/material/Typography';
import { founderFitPlaceholders } from '@/cms/founder-fit';

export function LockedStagePage({ title }: { title: string }) {
  return (
    <>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary">{founderFitPlaceholders.lockedStageBody}</Typography>
    </>
  );
}
