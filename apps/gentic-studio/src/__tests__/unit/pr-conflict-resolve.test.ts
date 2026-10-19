import { describe, expect, it } from 'vitest';
import { stripConflictMarkersPreferOurs } from '@/lib/github/resolve-pr-conflicts';

describe('stripConflictMarkersPreferOurs', () => {
  it('keeps the PR (ours) side of conflict markers', () => {
    const input = [
      '# Changelog',
      '<<<<<<< HEAD',
      '- Agent stage bullet',
      '=======',
      '- Main stage bullet',
      '>>>>>>> main',
      '',
      '## Done',
    ].join('\n');

    expect(stripConflictMarkersPreferOurs(input)).toBe(
      ['# Changelog', '- Agent stage bullet', '', '## Done'].join('\n'),
    );
  });

  it('passes through files without markers', () => {
    expect(stripConflictMarkersPreferOurs('hello\nworld\n')).toBe('hello\nworld\n');
  });
});
