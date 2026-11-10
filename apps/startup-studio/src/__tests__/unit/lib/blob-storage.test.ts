import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  downloadFounderBlob,
  resetFounderBlobMemory,
  uploadFounderBlob,
} from '@/lib/founder-fit/storage/blob-storage';

describe('uploadFounderBlob (memory mode)', () => {
  beforeEach(() => {
    process.env.LAUNCHOS_LOCAL_UPLOAD_DIR = mkdtempSync(
      join(tmpdir(), 'startup-studio-blob-test-'),
    );
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    resetFounderBlobMemory();
    delete process.env.LAUNCHOS_LOCAL_UPLOAD_DIR;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it('stores and retrieves bytes when Supabase env is absent', async () => {
    const body = Buffer.from('resume-bytes');
    const result = await uploadFounderBlob({
      storageKey: 'tenant/user/upl/resume.pdf',
      body,
      mimeType: 'application/pdf',
    });
    expect(result.mode).toBe('memory');
    await expect(downloadFounderBlob(result.storageKey)).resolves.toEqual(body);
  });

  it('reloads bytes from disk after in-memory cache is cleared', async () => {
    const body = Buffer.from('resume-bytes-disk');
    const result = await uploadFounderBlob({
      storageKey: 'tenant/user/upl/disk.pdf',
      body,
      mimeType: 'application/pdf',
    });

    // Simulate Next.js route recompile wiping the module Map but leaving disk files.
    const cache = (globalThis as { __startupStudioFounderBlobs?: Map<string, unknown> })
      .__startupStudioFounderBlobs;
    cache?.clear();

    await expect(downloadFounderBlob(result.storageKey)).resolves.toEqual(body);
  });
});
