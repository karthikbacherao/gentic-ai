import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  definitionVersionFromContent,
  shouldRegisterDefinitionAfterFileSave,
} from '@/lib/wm-register-definition';

describe('definitionVersionFromContent', () => {
  it('is stable for same input', () => {
    const a = definitionVersionFromContent('hello\n');
    const b = definitionVersionFromContent('hello\n');
    expect(a).toBe(b);
    expect(a).toMatch(/^sha256-[0-9a-f]{24}$/);
  });

  it('changes when content changes', () => {
    expect(definitionVersionFromContent('a')).not.toBe(definitionVersionFromContent('b'));
  });
});

describe('shouldRegisterDefinitionAfterFileSave', () => {
  const prev = { ...process.env };

  beforeEach(() => {
    delete process.env.WORKFLOW_MANAGER_DISABLE_WM_REGISTER;
  });

  afterEach(() => {
    process.env = { ...prev };
  });

  it('returns true when env unset', () => {
    expect(shouldRegisterDefinitionAfterFileSave()).toBe(true);
  });

  it('returns false when WORKFLOW_MANAGER_DISABLE_WM_REGISTER=1', () => {
    process.env.WORKFLOW_MANAGER_DISABLE_WM_REGISTER = '1';
    expect(shouldRegisterDefinitionAfterFileSave()).toBe(false);
  });
});
