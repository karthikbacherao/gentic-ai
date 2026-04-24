export type HomepageOption = 'a' | 'b';

export function normalizeHomepageOption(option?: string): HomepageOption {
  return option?.toLowerCase() === 'b' ? 'b' : 'a';
}
