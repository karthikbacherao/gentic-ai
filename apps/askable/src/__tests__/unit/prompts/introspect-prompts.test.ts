import { describe, it, expect } from 'vitest';

type AnyModule = Record<string, unknown>;

function isTypesFile(path: string): boolean {
  return path.endsWith('/types.ts');
}

function assertNonEmptyString(value: unknown, label: string) {
  expect(typeof value, `${label} should be a string`).toBe('string');
  expect((value as string).trim().length, `${label} should not be empty`).toBeGreaterThan(0);
}

describe('prompt modules (values, industries, roles, compliance, system)', () => {
  it('all value prompt modules expose sections and build prompts', () => {
    const valueModules = import.meta.glob('../../prompts/values/*.ts', {
      eager: true,
    }) as Record<string, AnyModule>;

    for (const [path, mod] of Object.entries(valueModules)) {
      if (isTypesFile(path)) continue;

      let exercised = false;

      for (const [exportName, exported] of Object.entries(mod)) {
        // Section builders: getXxxValueSections()
        if (
          exportName.endsWith('ValueSections') &&
          typeof exported === 'function'
        ) {
          const sections = (exported as () => any)();
          exercised = true;
          assertNonEmptyString(
            sections.voiceGuidelines,
            `${path}.${exportName}.voiceGuidelines`,
          );
          assertNonEmptyString(
            sections.agentValues,
            `${path}.${exportName}.agentValues`,
          );
          assertNonEmptyString(
            sections.valueOverlay,
            `${path}.${exportName}.valueOverlay`,
          );
        }

        // Combined builders: buildXxxValuePrompt()
        if (
          exportName.endsWith('ValuePrompt') &&
          typeof exported === 'function'
        ) {
          const prompt = (exported as () => string)();
          exercised = true;
          assertNonEmptyString(prompt, `${path}.${exportName}`);
          expect(
            prompt,
            `${path}.${exportName} should contain VALUE header`,
          ).toMatch(/\[VALUE_/);
        }
      }

      expect(
        exercised,
        `Expected to exercise at least one export for value module ${path}`,
      ).toBe(true);
    }
  });

  it('all industry prompt modules expose sections and build prompts', () => {
    const industryModules = import.meta.glob('../../prompts/industries/**/*.ts', {
      eager: true,
    }) as Record<string, AnyModule>;

    for (const [path, mod] of Object.entries(industryModules)) {
      if (isTypesFile(path)) continue;

      let exercised = false;

      for (const [exportName, exported] of Object.entries(mod)) {
        // Section builders: getXxxSections()
        if (exportName.endsWith('Sections') && typeof exported === 'function') {
          const sections = (exported as () => any)();
          exercised = true;
          assertNonEmptyString(
            sections.principles,
            `${path}.${exportName}.principles`,
          );
          assertNonEmptyString(
            sections.toolCallBehaviors,
            `${path}.${exportName}.toolCallBehaviors`,
          );
          assertNonEmptyString(
            sections.compliance,
            `${path}.${exportName}.compliance`,
          );
          assertNonEmptyString(
            sections.domainOverlay,
            `${path}.${exportName}.domainOverlay`,
          );
        }

        // Combined builders: buildXxxIndustryPrompt()
        if (
          exportName.endsWith('IndustryPrompt') &&
          typeof exported === 'function'
        ) {
          const prompt = (exported as () => string)();
          exercised = true;
          assertNonEmptyString(prompt, `${path}.${exportName}`);
          expect(
            prompt,
            `${path}.${exportName} should contain INDUSTRY header`,
          ).toMatch(/\[INDUSTRY_/);
        }
      }

      expect(
        exercised,
        `Expected to exercise at least one export for industry module ${path}`,
      ).toBe(true);
    }
  });

  it('all role prompt modules expose sections', () => {
    const roleModules = import.meta.glob('../../prompts/role/*.ts', {
      eager: true,
    }) as Record<string, AnyModule>;

    for (const [path, mod] of Object.entries(roleModules)) {
      if (isTypesFile(path)) continue;

      let exercised = false;

      for (const [exportName, exported] of Object.entries(mod)) {
        if (exportName.endsWith('Sections') && typeof exported === 'function') {
          const sections = (exported as () => any)();
          exercised = true;
          // Role section shapes vary slightly; just assert the main overlay is non-empty.
          assertNonEmptyString(
            sections.domainOverlay ?? sections.roleOverlay ?? sections.base,
            `${path}.${exportName}.overlay`,
          );
        }
      }

      expect(
        exercised,
        `Expected to exercise at least one export for role module ${path}`,
      ).toBe(true);
    }
  });

  it('all compliance prompt modules expose non-empty content', () => {
    const complianceModules = import.meta.glob(
      '../../prompts/compliance/**/*.ts',
      {
        eager: true,
      },
    ) as Record<string, AnyModule>;

    for (const [path, mod] of Object.entries(complianceModules)) {
      if (isTypesFile(path)) continue;

      let exercised = false;

      for (const [exportName, exported] of Object.entries(mod)) {
        if (typeof exported === 'string') {
          exercised = true;
          assertNonEmptyString(exported, `${path}.${exportName}`);
        } else if (typeof exported === 'function') {
          const result = (exported as () => any)();
          exercised = true;

          if (typeof result === 'string') {
            assertNonEmptyString(result, `${path}.${exportName}()`);
          } else if (result && typeof result === 'object') {
            // Compliance section objects (e.g., { base, standards: [...] })
            if ('base' in result) {
              assertNonEmptyString(
                (result as any).base,
                `${path}.${exportName}().base`,
              );
            }
            if ('standards' in result) {
              const standards = (result as any).standards as unknown[];
              expect(
                Array.isArray(standards),
                `${path}.${exportName}().standards should be an array`,
              ).toBe(true);
              expect(
                standards.length,
                `${path}.${exportName}().standards should not be empty`,
              ).toBeGreaterThan(0);
            }
          }
        }
      }

      expect(
        exercised,
        `Expected to exercise at least one export for compliance module ${path}`,
      ).toBe(true);
    }
  });

  it('all system prompt modules build non-empty content', () => {
    const systemModules = import.meta.glob('../../prompts/system/*.ts', {
      eager: true,
    }) as Record<string, AnyModule>;

    for (const [path, mod] of Object.entries(systemModules)) {
      if (isTypesFile(path)) continue;

      let exercised = false;

      for (const [exportName, exported] of Object.entries(mod)) {
        if (!exportName.startsWith('build')) continue;
        if (typeof exported !== 'function') continue;

        const result = (exported as (ctx?: any) => any)({});
        exercised = true;

        if (result && typeof result === 'object' && 'content' in result) {
          assertNonEmptyString(
            (result as any).content,
            `${path}.${exportName}().content`,
          );
        } else if (typeof result === 'string') {
          assertNonEmptyString(result, `${path}.${exportName}()`);
        }
      }

      expect(
        exercised,
        `Expected to exercise at least one build function for system module ${path}`,
      ).toBe(true);
    }
  });
});

