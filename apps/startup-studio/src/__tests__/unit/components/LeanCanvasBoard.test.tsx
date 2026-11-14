import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LeanCanvasBoard } from '@/components/hypothesis/LeanCanvasBoard';
import { emptyMauryaBlocks } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { hypothesisIds } from '@/cms/hypothesis';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

describe('LeanCanvasBoard', () => {
  it('shows below-canvas questionnaire when a card is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const blocks = emptyMauryaBlocks().map((b) =>
      b.key === 'problem'
        ? {
            ...b,
            bodyMarkdown: 'Manual rework',
            teaserBullets: ['Manual rework'],
          }
        : b,
    );

    renderWithProviders(
      <LeanCanvasBoard
        blocks={blocks}
        blockAnswers={{ problem: { topPains: 'Manual rework', alternatives: 'Excel' } }}
        onChange={onChange}
      />,
    );

    await user.click(document.getElementById(hypothesisIds.canvasBlock('problem'))!);
    expect(screen.getByText(/Top pains your beachhead already confirmed/i)).toBeInTheDocument();
    const field = document.getElementById('canvas-problem-topPains') as HTMLTextAreaElement;
    expect(field).toBeTruthy();
    expect(field.value).toBe('Manual rework');

    await user.click(screen.getByRole('button', { name: /Collapse/i }));
    expect(document.getElementById('canvas-problem-topPains')).toBeNull();
  });

  it('updates card answers via questionnaire onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <LeanCanvasBoard blocks={emptyMauryaBlocks()} onChange={onChange} />,
    );

    await user.click(document.getElementById(hypothesisIds.canvasBlock('solution'))!);
    const field = document.getElementById('canvas-solution-mvpFeatures') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Citation UX' } });
    expect(onChange).toHaveBeenCalled();
    const payload = onChange.mock.calls.at(-1)?.[0] as {
      blocks: Array<{ key: string; bodyMarkdown: string }>;
      blockAnswers: Record<string, Record<string, string>>;
    };
    expect(payload.blockAnswers.solution.mvpFeatures).toBe('Citation UX');
    expect(payload.blocks.find((b) => b.key === 'solution')?.bodyMarkdown).toContain('Citation UX');
  });

  it('does not mutate when locked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(
      <LeanCanvasBoard
        blocks={emptyMauryaBlocks()}
        locked
        blockAnswers={{ channels: { warm: 'DPs', outbound: 'x', guardrail: 'y' } }}
        onChange={onChange}
      />,
    );

    await user.click(document.getElementById(hypothesisIds.canvasBlock('channels'))!);
    const field = document.getElementById('canvas-channels-warm') as HTMLTextAreaElement;
    expect(field.disabled).toBe(true);
    fireEvent.change(field, { target: { value: 'extra' } });
    expect(onChange).not.toHaveBeenCalled();
  });
});
