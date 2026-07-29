/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * Create a Protoface custom avatar from a portrait image and poll until ready.
 *
 * Usage (from apps/askable):
 *   npm run avatar:create -- --image /path/to/portrait.jpg --name "Sales Avatar"
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: path.resolve(process.cwd(), '.env.development'), override: false });
loadEnv({ path: path.resolve(process.cwd(), '.env'), override: false });

const API_URL = 'https://api.protoface.com';
const POLL_INTERVAL_MS = 3_000;
const MAX_POLLS = 200;

type Avatar = {
  id: string;
  name: string;
  status: 'processing' | 'ready' | 'failed';
  failure_reason?: string | null;
};

function readArg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function contentType(filePath: string): 'image/png' | 'image/jpeg' {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === '.png') return 'image/png';
  if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg';
  throw new Error('Avatar image must be a PNG or JPEG');
}

async function protofaceRequest<T>(
  apiKey: string,
  endpoint: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(payload.error?.message || `Protoface request failed (${response.status})`);
  }
  return payload;
}

async function main() {
  const imagePath = readArg('image');
  const name = readArg('name') || 'Askable Demo Avatar';
  const apiKey = process.env.PROTOFACE_API_KEY?.trim();

  if (!imagePath) {
    throw new Error(
      'Usage: npm run avatar:create -- --image /path/to/portrait.jpg --name "Sales Avatar"',
    );
  }
  if (!apiKey) {
    throw new Error('PROTOFACE_API_KEY is not configured');
  }

  const absoluteImagePath = path.resolve(imagePath);
  const image = await readFile(absoluteImagePath);
  const form = new FormData();
  form.append('image', new Blob([image], { type: contentType(absoluteImagePath) }), path.basename(absoluteImagePath));
  form.append('name', name);
  form.append('runtime_type', 'avtr1');

  const avatar = await protofaceRequest<Avatar>(apiKey, '/v1/avatars', {
    method: 'POST',
    body: form,
  });
  console.log(`Created ${avatar.id}; waiting for build to finish...`);

  for (let attempt = 0; attempt < MAX_POLLS; attempt += 1) {
    const current = await protofaceRequest<Avatar>(apiKey, `/v1/avatars/${avatar.id}`);
    if (current.status === 'ready') {
      console.log(`Avatar ready: ${current.id}`);
      console.log(`Open http://localhost:3000/dev/avatar/${current.id}`);
      return;
    }
    if (current.status === 'failed') {
      throw new Error(current.failure_reason || `Avatar ${current.id} failed to build`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error(`Avatar ${avatar.id} is still processing after 10 minutes`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
