export type RegistryLoadError = {
  path: string;
  message: string;
};

export type RegistryLoadResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: RegistryLoadError[] };
