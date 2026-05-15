import { describe, expect, it } from 'vitest';
import {
  compiledStepSchema,
  compiledWorkflowGraphSchema,
  mergeCompilerWorkflowIo,
  workflowIoSchemaDefinitionSchema,
} from './compile-workflow-llm';

describe('compiledStepSchema (D1.2 agentic fields)', () => {
  const base = {
    stepId: 's1',
    order: 0,
    kind: 'sequential' as const,
  };

  it('accepts legacy steps without agentId', () => {
    const r = compiledStepSchema.safeParse(base);
    expect(r.success).toBe(true);
  });

  it('rejects agentId without task', () => {
    const r = compiledStepSchema.safeParse({ ...base, agentId: 'askable.generic' });
    expect(r.success).toBe(false);
  });

  it('rejects task without agentId', () => {
    const r = compiledStepSchema.safeParse({
      ...base,
      task: { instructions: 'Do the thing' },
    });
    expect(r.success).toBe(false);
  });

  it('accepts paired agentId + task', () => {
    const r = compiledStepSchema.safeParse({
      ...base,
      agentId: 'askable.generic',
      task: { instructions: 'Summarize input', details: { source: 'wm' } },
      knowledgeScope: { allowedCollections: ['leads'] },
    });
    expect(r.success).toBe(true);
  });

  it('parses full graph with one agentic step', () => {
    const g = compiledWorkflowGraphSchema.safeParse({
      schemaVersion: 1,
      compilerVersion: 'test',
      inputFormat: 'text',
      steps: [
        base,
        {
          stepId: 's2',
          order: 1,
          kind: 'sequential',
          agentId: 'askable.email_drafter',
          task: { instructions: 'Draft follow-up email.' },
        },
      ],
    });
    expect(g.success).toBe(true);
    if (g.success) {
      expect(g.data.inputSchema).toEqual({ kind: 'text' });
      expect(g.data.outputSchema).toEqual({ kind: 'text' });
    }
  });
});

describe('workflowIoSchemaDefinitionSchema', () => {
  it('accepts text kind', () => {
    const r = workflowIoSchemaDefinitionSchema.safeParse({ kind: 'text' });
    expect(r.success).toBe(true);
  });

  it('accepts json_schema with non-empty jsonSchema', () => {
    const r = workflowIoSchemaDefinitionSchema.safeParse({
      kind: 'json_schema',
      jsonSchema: { type: 'object', properties: { x: { type: 'string' } } },
    });
    expect(r.success).toBe(true);
  });

  it('rejects json_schema with empty jsonSchema', () => {
    const r = workflowIoSchemaDefinitionSchema.safeParse({ kind: 'json_schema', jsonSchema: {} });
    expect(r.success).toBe(false);
  });

  it('mergeCompilerWorkflowIo prefers request overrides', () => {
    const d: { level: 'warn'; message: string }[] = [];
    const out = mergeCompilerWorkflowIo(
      {
        inputSchema: { kind: 'text' },
        outputSchema: { kind: 'text' },
      },
      {
        workflowOutputSchema: { kind: 'json_schema', jsonSchema: { type: 'string' } },
      },
      d,
    );
    expect(out.workflowInputSchema).toEqual({ kind: 'text' });
    expect(out.workflowOutputSchema).toEqual({ kind: 'json_schema', jsonSchema: { type: 'string' } });
    expect(d).toHaveLength(0);
  });

  it('mergeCompilerWorkflowIo warns on invalid LLM fields and falls back', () => {
    const d: { level: 'warn'; message: string }[] = [];
    const out = mergeCompilerWorkflowIo({ inputSchema: { kind: 'bogus' } }, {}, d);
    expect(out.workflowInputSchema).toEqual({ kind: 'text' });
    expect(d.some((x) => x.message.includes('inputSchema'))).toBe(true);
  });
});
