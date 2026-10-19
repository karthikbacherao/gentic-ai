import { describe, expect, it, beforeEach } from 'vitest';
import { createItem, listItems, removeItem, updateItem } from '@/lib/items/service';
import { resetItemsStoreForTests } from '@/lib/items/store';

describe('items service', () => {
  beforeEach(() => {
    resetItemsStoreForTests();
  });

  it('creates an item scoped to tenant and user', async () => {
    const item = await createItem({
      tenantId: 'gentic-starter',
      userId: 'user-1',
      title: '  First task  ',
    });

    expect(item.id).toMatch(/^item_/);
    expect(item.title).toBe('First task');
    expect(item.status).toBe('open');
    expect(item.tenantId).toBe('gentic-starter');
    expect(item.userId).toBe('user-1');
  });

  it('lists only items for the requested tenant', async () => {
    await createItem({ tenantId: 'gentic-starter', userId: 'user-1', title: 'A' });
    await createItem({ tenantId: 'gentic-other', userId: 'user-2', title: 'B' });

    const items = await listItems('gentic-starter');
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe('A');
  });

  it('rejects empty titles', async () => {
    await expect(
      createItem({ tenantId: 'gentic-starter', userId: 'user-1', title: '   ' }),
    ).rejects.toThrow(/Title is required/);
  });

  it('updates and deletes only within the tenant', async () => {
    const item = await createItem({ tenantId: 'gentic-starter', userId: 'user-1', title: 'A' });

    expect(await updateItem(item.id, 'gentic-other', { status: 'done' })).toBeUndefined();
    expect((await updateItem(item.id, 'gentic-starter', { status: 'done' }))?.status).toBe('done');
    expect(await removeItem(item.id, 'gentic-other')).toBe(false);
    expect(await removeItem(item.id, 'gentic-starter')).toBe(true);
    expect(await listItems('gentic-starter')).toHaveLength(0);
  });
});
