import { vi } from 'vitest';

/** Stub App Router navigation for Vitest when @repo/ui is aliased to `src` (separate next copy). */
const router = {
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
};

export function useRouter() {
  return router;
}

export function usePathname() {
  return '/';
}

export function useSearchParams() {
  return new URLSearchParams();
}

export const redirect = vi.fn(() => Promise.resolve(undefined));
