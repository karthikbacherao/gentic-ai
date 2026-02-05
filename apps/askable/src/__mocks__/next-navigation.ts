// Minimal mock for next/navigation used in unit tests.
// Add more APIs here as needed by components.

export const useRouter = () => ({
  push: () => {},
  replace: () => {},
  refresh: () => {},
  prefetch: async () => {},
});

export const usePathname = () => '/';

