'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { businessPathwayCms, hypothesisCopy } from '@/cms/hypothesis';
import { businessPathwayQuestions } from '@/cms/hypothesis-questionnaires';
import {
  emptyMauryaBlocks,
  type CanvasBlockKey,
  type LeanCanvasDraft,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  applyBusinessAnswers,
  businessAnswersFromDraft,
  seedBlockAnswersFromBlocks,
} from '@/lib/hypothesis/canvas/questionnaire-map';
import { LeanCanvasBoard } from './LeanCanvasBoard';
import { QuestionnaireFields } from './QuestionnaireFields';

type Props = {
  value: LeanCanvasDraft;
  locked?: boolean;
  generating?: boolean;
  onChange: (next: LeanCanvasDraft) => void;
  onGenerateBlock?: (key: CanvasBlockKey) => void;
};

export function LeanCanvasSection({
  value,
  locked,
  generating,
  onChange,
  onGenerateBlock,
}: Props) {
  const q = businessPathwayQuestions[value.businessPathwayId];
  const answers = businessAnswersFromDraft(value);

  React.useEffect(() => {
    if (value.businessPathwayId !== 'B1_lean_canvas_nfx') return;
    if (value.blockAnswers && Object.keys(value.blockAnswers).length) return;
    if (!value.b1?.blocks?.some((b) => b.bodyMarkdown?.trim())) return;
    const seeded = seedBlockAnswersFromBlocks(value);
    if (Object.keys(seeded).length) onChange({ ...value, blockAnswers: seeded });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.businessPathwayId, value.b1?.blocks]);

  return (
    <Stack spacing={3}>
      <Typography color="text.secondary">{hypothesisCopy.canvasHelp}</Typography>
      <Typography variant="body2">
        Pathway: <strong>{businessPathwayCms[value.businessPathwayId].label}</strong>
      </Typography>

      {value.businessPathwayId === 'B1_lean_canvas_nfx' ? (
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Ash Maurya Lean Canvas
          </Typography>
          <LeanCanvasBoard
            blocks={value.b1?.blocks || emptyMauryaBlocks()}
            blockAnswers={value.blockAnswers}
            locked={locked}
            generatingBlock={generating}
            onGenerateBlock={onGenerateBlock}
            onChange={({ blocks, blockAnswers }) =>
              onChange({
                ...value,
                blockAnswers,
                b1: {
                  blocks,
                  moats: value.b1?.moats || { immediate: [], longRun: [] },
                },
              })
            }
          />
          <Typography variant="subtitle1" fontWeight={700}>
            {q.title} — moats
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {q.intro}
          </Typography>
          <QuestionnaireFields
            fields={q.fields}
            values={answers}
            locked={locked}
            idPrefix="biz-b1"
            onChange={(fieldId, text) =>
              onChange(applyBusinessAnswers(value, { ...answers, [fieldId]: text }))
            }
          />
        </Stack>
      ) : (
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            {q.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {q.intro}
          </Typography>
          <QuestionnaireFields
            fields={q.fields}
            values={answers}
            locked={locked}
            idPrefix={`biz-${value.businessPathwayId}`}
            onChange={(fieldId, text) =>
              onChange(applyBusinessAnswers(value, { ...answers, [fieldId]: text }))
            }
          />
        </Stack>
      )}
    </Stack>
  );
}
