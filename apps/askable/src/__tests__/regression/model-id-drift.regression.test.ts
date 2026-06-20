/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Regression guard: legacy gemini-2.5 native-audio model ids must not
 * appear outside lib/config/ai.ts (TC-U-02).
 */

import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(__dirname, '../../');
const LEGACY_NATIVE_AUDIO_PATTERN = /gemini-2\.5-flash-native-audio-preview-\d{2}-\d{4}/g;

/** Single source of truth for the default native-audio model id string. */
const ALLOWLIST = new Set([
  path.join(SRC_ROOT, 'lib/config/ai.ts'),
]);

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') {
        continue;
      }
      collectSourceFiles(fullPath, acc);
      continue;
    }
    if (/\.(ts|tsx|js)$/.test(entry.name)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

describe('native audio model id drift guard (TC-U-02)', () => {
  it('does not hardcode legacy gemini-2.5-flash-native-audio ids outside ai.ts', () => {
    const offenders: Array<{ file: string; matches: string[] }> = [];

    for (const filePath of collectSourceFiles(SRC_ROOT)) {
      if (ALLOWLIST.has(filePath)) {
        continue;
      }

      const content = fs.readFileSync(filePath, 'utf8');
      const matches = content.match(LEGACY_NATIVE_AUDIO_PATTERN);
      if (matches && matches.length > 0) {
        offenders.push({
          file: path.relative(SRC_ROOT, filePath),
          matches: [...new Set(matches)],
        });
      }
    }

    expect(offenders).toEqual([]);
  });
});
