import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/items/route';
import { DELETE, PATCH } from '@/app/api/items/[id]/route';
import { resetItemsStoreForTests } from '@/lib/items/store';

function itemsRequest(path: string, init?: RequestInit) {
  return new NextRequest(`http://starter.test${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      'x-tenant-id': 'gentic-starter',
      'x-user-id': 'starter-demo-user',
      ...(init?.headers || {}),
    },
  });
}

describe('items API integration (ST-IT-ITEMS)', () => {
  beforeEach(() => {
    resetItemsStoreForTests();
  });

  it('ST-IT-ITEMS-001: creates and lists items for the tenant', async () => {
    const createResponse = await POST(
      itemsRequest('/api/items', {
        method: 'POST',
        body: JSON.stringify({ title: 'Write design doc' }),
      }),
    );
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json();
    expect(created.item.title).toBe('Write design doc');
    expect(created.item.tenantId).toBe('gentic-starter');

    const listResponse = await GET(itemsRequest('/api/items'));
    expect(listResponse.status).toBe(200);
    const listed = await listResponse.json();
    expect(listed.items).toHaveLength(1);
  });

  it('ST-IT-ITEMS-002: isolates items by tenantId', async () => {
    await POST(
      itemsRequest('/api/items', {
        method: 'POST',
        body: JSON.stringify({ title: 'Tenant A' }),
      }),
    );

    const otherTenantList = await GET(
      itemsRequest('/api/items', {
        headers: {
          'x-tenant-id': 'gentic-other',
          'x-user-id': 'other-user',
        },
      }),
    );
    const listed = await otherTenantList.json();
    expect(listed.items).toHaveLength(0);
  });

  it('ST-IT-ITEMS-003: rejects empty titles', async () => {
    const response = await POST(
      itemsRequest('/api/items', {
        method: 'POST',
        body: JSON.stringify({ title: '   ' }),
      }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.code).toBe('validation_error');
  });

  it('ST-IT-ITEMS-004: updates and deletes within tenant', async () => {
    const created = await POST(
      itemsRequest('/api/items', {
        method: 'POST',
        body: JSON.stringify({ title: 'Patch me' }),
      }),
    );
    const { item } = await created.json();

    const patched = await PATCH(
      itemsRequest(`/api/items/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'done' }),
      }),
      { params: Promise.resolve({ id: item.id }) },
    );
    expect(patched.status).toBe(200);
    expect((await patched.json()).item.status).toBe('done');

    const deleted = await DELETE(itemsRequest(`/api/items/${item.id}`, { method: 'DELETE' }), {
      params: Promise.resolve({ id: item.id }),
    });
    expect(deleted.status).toBe(200);

    const missing = await DELETE(itemsRequest(`/api/items/${item.id}`, { method: 'DELETE' }), {
      params: Promise.resolve({ id: item.id }),
    });
    expect(missing.status).toBe(404);
  });
});
