import type { TranscriptLine } from './types';

export const demoHomepageV3Transcript: TranscriptLine[] = [
  {
    id: 'u1',
    role: 'user',
    text: 'I need to change my outbound flight on Friday — can you keep the return the same?',
    sentiment: 'neutral',
  },
  {
    id: 'a1',
    role: 'agent',
    text: 'I can help with that. I see two options within your fare rules that keep your return intact. Want the earlier 9:10 or the 2:40?',
    sentiment: 'positive',
  },
  {
    id: 'u2',
    role: 'user',
    text: 'This is the third time I have been transferred. Just fix it.',
    sentiment: 'frustrated',
  },
  {
    id: 'a2',
    role: 'agent',
    text: 'Sorry for the runaround — I am staying on the line. I am applying the change now and will text you the updated confirmation in under a minute.',
    sentiment: 'positive',
  },
];
