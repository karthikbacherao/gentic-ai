export type ItemStatus = 'open' | 'done';

export type Item = {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  status: ItemStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateItemInput = {
  tenantId: string;
  userId: string;
  title: string;
};

export type UpdateItemInput = {
  title?: string;
  status?: ItemStatus;
};
