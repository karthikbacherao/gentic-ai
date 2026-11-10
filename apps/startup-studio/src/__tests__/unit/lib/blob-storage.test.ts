import { afterEach, describe, expect, it } from 'vitest';
import {
  downloadFounderBlob,
  resetFounderBlobMemory,
  uploadFounderBlob,
} from '@/lib/founder-fit/storage/blob-storage';

describe('uploadFounderBlob (memory mode)', () => {
  afterEach(() => {
    resetFounderBlobMemory();
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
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
});
