import { z } from 'zod';
import { getDatabaseService } from '@/lib/db';
import type { CreateItemInput, Item, UpdateItemInput } from './types';

const titleSchema = z.string().trim().min(1, 'Title is required').max(120, 'Title is too long');
const statusSchema = z.enum(['open', 'done']);

function newId(): string {
  return `item_${crypto.randomUUID()}`;
}

function toItem(row: {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}): Item {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    title: row.title,
    status: row.status === 'done' ? 'done' : 'open',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listItems(tenantId: string): Promise<Item[]> {
  const result = await getDatabaseService().listItems({ tenantId });
  return (result.data || []).map(toItem);
}

export async function createItem(input: CreateItemInput): Promise<Item> {
  const title = titleSchema.parse(input.title);
  const result = await getDatabaseService().createItem(
    { tenantId: input.tenantId, userId: input.userId },
    { id: newId(), title, status: 'open' },
  );
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Could not create item');
  }
  return toItem(result.data);
}

export async function updateItem(
  id: string,
  tenantId: string,
  patch: UpdateItemInput,
): Promise<Item | undefined> {
  const nextTitle = patch.title === undefined ? undefined : titleSchema.parse(patch.title);
  const nextStatus = patch.status === undefined ? undefined : statusSchema.parse(patch.status);
  const result = await getDatabaseService().updateItem({ tenantId }, id, {
    title: nextTitle,
    status: nextStatus,
  });
  if (!result.success || !result.data) return undefined;
  return toItem(result.data);
}

export async function removeItem(id: string, tenantId: string): Promise<boolean> {
  const result = await getDatabaseService().deleteItem({ tenantId }, id);
  return result.success;
}
