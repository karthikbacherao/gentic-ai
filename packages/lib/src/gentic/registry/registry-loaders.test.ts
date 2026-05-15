import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadAgentsRegistryFromDir,
  loadDefaultAgentsRegistry,
  loadDefaultModelsRegistry,
  loadDefaultSkillsRegistry,
  loadModelsRegistryFromPath,
  loadSkillsRegistryFromDir,
} from './index';

const tmpRoot = join(process.cwd(), 'src/gentic/registry/__tmp__');

afterEach(() => {
  try {
    rmSync(tmpRoot, { recursive: true, force: true });
  } catch {
    // ignore
  }
});

describe('gentic/registry loaders', () => {
  it('loads packaged default agents, skills, and models', () => {
    const agents = loadDefaultAgentsRegistry();
    expect(agents.ok).toBe(true);
    if (!agents.ok) throw new Error('expected ok');
    expect(agents.value.list().length).toBeGreaterThanOrEqual(6);
    expect(agents.value.get('askable.workflow_compiler')).toBeDefined();
    expect(agents.value.get('askable.workflow_compiler')?.tools.length).toBeGreaterThan(0);

    const skills = loadDefaultSkillsRegistry();
    expect(skills.ok).toBe(true);
    if (!skills.ok) throw new Error('expected ok');
    expect(skills.value.get('askable.email_tone')?.instructions).toBeTruthy();

    const models = loadDefaultModelsRegistry();
    expect(models.ok).toBe(true);
    if (!models.ok) throw new Error('expected ok');
    expect(models.value.getPreset('preset_gemini_3_flash_preview')?.modelId).toBe('gemini-3-flash-preview');
    expect(models.value.resolvePresetIdForTask('draft_email')).toBe('preset_gemini_3_1_pro_preview');
    expect(models.value.getPreset('preset_gemini_3_1_pro_preview')?.modelId).toBe('gemini-3.1-pro-preview');
    expect(models.value.getPreset('preset_gemini_3_1_flash_lite')?.modelId).toBe('gemini-3.1-flash-lite');
  });

  it('rejects duplicate agentId across files', () => {
    mkdirSync(tmpRoot, { recursive: true });
    writeFileSync(join(tmpRoot, 'a.yaml'), 'version: 1\nagentId: dup\n');
    writeFileSync(join(tmpRoot, 'b.yaml'), 'version: 1\nagentId: dup\n');
    const res = loadAgentsRegistryFromDir(tmpRoot);
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error('expected fail');
    expect(res.errors.some((e) => e.message.includes('duplicate agentId'))).toBe(true);
  });

  it('rejects models taskDefaults pointing at missing preset', () => {
    mkdirSync(tmpRoot, { recursive: true });
    const p = join(tmpRoot, 'registry.yaml');
    writeFileSync(
      p,
      `version: 1
taskDefaults:
  x: missing_preset
presets:
  ok:
    provider: gemini
    modelId: gemini-3-flash-preview
`,
    );
    const res = loadModelsRegistryFromPath(p);
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error('expected fail');
    expect(res.errors[0]?.message).toContain('unknown preset');
  });

  it('loadSkillsRegistryFromDir returns error for missing directory', () => {
    const res = loadSkillsRegistryFromDir(join(tmpRoot, 'nope'));
    expect(res.ok).toBe(false);
  });
});
