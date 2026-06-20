import type { GenticPageSearchEntry } from '@/cms/gentic-dashboard';
import { searchGenticOperatorPages } from '@/lib/gentic/search/page-search';
import type {
  GenticInstantSearchResult,
  GenticResourceSearchResult,
} from '@/lib/gentic/search/types';

const resourceIcons = {
  agent: 'chat',
  collection: 'storage',
  workflow: 'accountTree',
} as const;

export function mapPageToInstantSearch(page: GenticPageSearchEntry): GenticInstantSearchResult {
  return {
    id: `page:${page.id}`,
    kind: 'page',
    name: page.name,
    shortDescription: page.shortDescription,
    href: page.path,
    icon: page.icon,
  };
}

export function mapResourceToInstantSearch(
  row: GenticResourceSearchResult,
): GenticInstantSearchResult {
  return {
    id: `${row.kind}:${row.id}`,
    kind: row.kind,
    name: row.name,
    shortDescription: row.shortDescription,
    href: row.href,
    icon: resourceIcons[row.kind],
  };
}

export function buildInstantSearchResults(
  query: string,
  resources: GenticResourceSearchResult[],
  options?: { pageLimit?: number; resourceLimit?: number },
): GenticInstantSearchResult[] {
  const pageLimit = options?.pageLimit ?? 6;
  const resourceLimit = options?.resourceLimit ?? 6;

  const pages = searchGenticOperatorPages(query, pageLimit).map(mapPageToInstantSearch);
  const resourceRows = resources.slice(0, resourceLimit).map(mapResourceToInstantSearch);

  return [...pages, ...resourceRows];
}

export function groupInstantSearchResults(results: GenticInstantSearchResult[]) {
  return {
    pages: results.filter((row) => row.kind === 'page'),
    agents: results.filter((row) => row.kind === 'agent'),
    collections: results.filter((row) => row.kind === 'collection'),
    workflows: results.filter((row) => row.kind === 'workflow'),
  };
}
