'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { hypothesisIds } from '@/cms/hypothesis';
import {
  answersToBodyMarkdown,
  blockIsComplete,
  leanCanvasBlockQuestions,
} from '@/cms/hypothesis-questionnaires';
import {
  MAURYA_BLOCK_ORDER,
  teasersFromBody,
  type CanvasBlock,
  type CanvasBlockKey,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { CANVAS_FRAME, ZONE_BY_KEY, ZONE_STYLES } from './lean-canvas-zone-styles';
import { QuestionnaireFields } from './QuestionnaireFields';

type Props = {
  blocks: CanvasBlock[];
  blockAnswers?: Record<string, Record<string, string>>;
  locked?: boolean;
  onChange: (next: {
    blocks: CanvasBlock[];
    blockAnswers: Record<string, Record<string, string>>;
  }) => void;
  onGenerateBlock?: (key: CanvasBlockKey) => void;
  generatingBlock?: boolean;
};

const GRID_AREAS_DESKTOP = `
"problem solution uvp advantage segments"
"problem solution uvp advantage segments"
"metrics metrics uvp channels channels"
"cost cost cost revenue revenue"
`;

const AREA_BY_KEY: Record<CanvasBlockKey, string> = {
  problem: 'problem',
  solution: 'solution',
  uniqueValueProposition: 'uvp',
  unfairAdvantage: 'advantage',
  customerSegments: 'segments',
  keyMetrics: 'metrics',
  channels: 'channels',
  costStructure: 'cost',
  revenueStreams: 'revenue',
};

function parseAnswersFromBody(
  key: CanvasBlockKey,
  bodyMarkdown: string,
  existing?: Record<string, string>,
): Record<string, string> {
  if (existing && Object.keys(existing).length) return existing;
  const fields = leanCanvasBlockQuestions[key].fields;
  // Fallback: put whole body into first field so prefilled canvas is editable
  if (bodyMarkdown.trim() && fields[0]) {
    return { [fields[0].id]: bodyMarkdown.trim() };
  }
  return {};
}

export function LeanCanvasBoard({
  blocks,
  blockAnswers = {},
  locked,
  onChange,
  onGenerateBlock,
  generatingBlock,
}: Props) {
  const [selected, setSelected] = React.useState<CanvasBlockKey | null>(null);
  const byKey = React.useMemo(() => new Map(blocks.map((b) => [b.key, b])), [blocks]);
  const selectedBlock = selected ? byKey.get(selected) : undefined;
  const q = selected ? leanCanvasBlockQuestions[selected] : null;
  const answers = selected
    ? parseAnswersFromBody(selected, selectedBlock?.bodyMarkdown || '', blockAnswers[selected])
    : {};

  const syncBlock = (key: CanvasBlockKey, nextAnswers: Record<string, string>) => {
    if (locked) return;
    const fields = leanCanvasBlockQuestions[key].fields;
    const bodyMarkdown = answersToBodyMarkdown(fields, nextAnswers);
    const nextBlocks = blocks.map((b) =>
      b.key === key
        ? {
            ...b,
            bodyMarkdown,
            teaserBullets: teasersFromBody(bodyMarkdown),
          }
        : b,
    );
    onChange({
      blocks: nextBlocks,
      blockAnswers: { ...blockAnswers, [key]: nextAnswers },
    });
  };

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: { xs: 'grid', md: 'grid' },
          gap: 0.75,
          p: 1.25,
          borderRadius: 1.5,
          bgcolor: CANVAS_FRAME.bgcolor,
          border: '1px solid',
          borderColor: CANVAS_FRAME.borderColor,
          gridTemplateColumns: {
            xs: '1fr 1fr',
            sm: 'repeat(3, 1fr)',
            md: 'repeat(5, 1fr)',
          },
          gridTemplateRows: { md: 'repeat(4, minmax(56px, auto))' },
          gridTemplateAreas: { xs: 'none', md: GRID_AREAS_DESKTOP },
        }}
      >
        {MAURYA_BLOCK_ORDER.map((key) => {
          const block = byKey.get(key);
          if (!block) return null;
          const complete = blockIsComplete(
            leanCanvasBlockQuestions[key].fields,
            blockAnswers[key] ||
              parseAnswersFromBody(key, block.bodyMarkdown || '', undefined),
          );
          const active = selected === key;
          const tone = ZONE_STYLES[ZONE_BY_KEY[key]];
          const teasers = (block.teaserBullets?.length
            ? block.teaserBullets
            : teasersFromBody(block.bodyMarkdown || '')
          ).slice(0, 2);

          return (
            <Box
              key={key}
              component="button"
              type="button"
              id={hypothesisIds.canvasBlock(key)}
              aria-expanded={active}
              onClick={() => setSelected(key)}
              sx={{
                gridArea: { md: AREA_BY_KEY[key] },
                textAlign: 'left',
                cursor: 'pointer',
                border: '1px solid',
                borderColor: active
                  ? tone.borderColor
                  : complete
                    ? 'success.light'
                    : tone.borderColor,
                bgcolor: active ? tone.bgcolorActive : tone.bgcolor,
                borderRadius: 1,
                p: 1,
                minHeight: { xs: 64, md: 56 },
                boxShadow: active ? `0 0 0 2px ${tone.borderColor}` : 'none',
                transition:
                  'transform 140ms ease, border-color 140ms ease, background-color 140ms ease',
                '&:hover': { transform: 'translateY(-1px)' },
                overflow: 'hidden',
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={0.5}>
                <Typography
                  variant="caption"
                  fontWeight={700}
                  noWrap
                  sx={{ color: tone.titleColor }}
                >
                  {block.title}
                </Typography>
                {complete ? (
                  <Chip
                    size="small"
                    color="success"
                    label="Done"
                    sx={{ height: 18, fontSize: 10 }}
                  />
                ) : (
                  <Chip
                    size="small"
                    variant="outlined"
                    label="Open"
                    sx={{
                      height: 18,
                      fontSize: 10,
                      borderColor: tone.chipBorder,
                      color: tone.titleColor,
                    }}
                  />
                )}
              </Stack>
              {teasers.map((line) => (
                <Typography
                  key={line}
                  variant="caption"
                  display="block"
                  noWrap
                  sx={{ fontSize: 11, lineHeight: 1.3, color: tone.bodyColor, opacity: 0.85 }}
                >
                  {line}
                </Typography>
              ))}
            </Box>
          );
        })}
      </Box>

      {selected && q && selectedBlock ? (
        <Paper variant="outlined" sx={{ p: { xs: 1.5, md: 2.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={1}
            mb={2}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {q.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {q.intro}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              {onGenerateBlock ? (
                <Button
                  size="small"
                  variant="outlined"
                  disabled={locked || generatingBlock}
                  onClick={() => onGenerateBlock(selected)}
                >
                  {generatingBlock ? 'Prefilling…' : 'Prefill from prior phases'}
                </Button>
              ) : null}
              <Button size="small" onClick={() => setSelected(null)}>
                Collapse
              </Button>
            </Stack>
          </Stack>
          <QuestionnaireFields
            fields={q.fields}
            values={answers}
            locked={locked}
            idPrefix={`canvas-${selected}`}
            onChange={(fieldId, text) => syncBlock(selected, { ...answers, [fieldId]: text })}
          />
        </Paper>
      ) : (
        <AlertHint />
      )}
    </Stack>
  );
}

function AlertHint() {
  return (
    <Typography variant="body2" color="text.secondary">
      Click a canvas card to answer its short questionnaire below. Cards mark Done when all
      questions for that block are filled.
    </Typography>
  );
}
