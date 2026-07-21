const SERVER_VAD_DEFAULT_ENV = 'ASKABLE_SERVER_VAD_DEFAULT_ENABLED';

/**
 * Resolves website server-side VAD with canonical configuration taking precedence
 * over legacy aliases. Agents without an explicit setting use the environment
 * default, which is enabled unless ASKABLE_SERVER_VAD_DEFAULT_ENABLED=false.
 */
export function resolveServerVadEnabled(
  config: Record<string, unknown>,
  environmentDefault = process.env[SERVER_VAD_DEFAULT_ENV],
): boolean {
  if (typeof config.serverVadEnabled === 'boolean') {
    return config.serverVadEnabled;
  }
  if (typeof config.serverVADEnabled === 'boolean') {
    return config.serverVADEnabled;
  }
  if (typeof config.serverVad === 'boolean') {
    return config.serverVad;
  }

  return environmentDefault?.trim().toLowerCase() !== 'false';
}
