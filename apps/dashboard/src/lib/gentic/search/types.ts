import type { GenticPageSearchIconKey } from '@/cms/gentic-dashboard';

export type GenticResourceSearchKind = 'agent' | 'collection' | 'workflow';

export type GenticInstantSearchKind = 'page' | GenticResourceSearchKind;

export type GenticInstantSearchResult = {
  id: string;
  kind: GenticInstantSearchKind;
  name: string;
  shortDescription: string;
  href: string;
  icon: GenticPageSearchIconKey;
};

export type GenticResourceSearchResult = {
  id: string;
  kind: GenticResourceSearchKind;
  name: string;
  shortDescription: string;
  href: string;
};
