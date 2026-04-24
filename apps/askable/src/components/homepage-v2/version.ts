export type HomepageV2Option = 'a' | 'b';

export function resolveHomepageV2Option(option?: string): HomepageV2Option {
  return option?.toLowerCase() === 'b' ? 'b' : 'a';
}
