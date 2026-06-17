/**
 * Client-safe Zod schemas for WM compiled graphs (no Node / LLM imports).
 * Used by dashboard xyflow preview and graph navigation helpers.
 */
import { z } from 'zod';
import {
  compiledAgentKnowledgeScopeSchema,
  compiledAgentTaskSchema,
  compiledParallelMapSchema,
} from './wm-dispatch-shared-schemas';

export { compiledParallelMapSchema, compiledAgentTaskSchema, compiledAgentKnowledgeScopeSchema };

export const workflowIoSchemaDefinitionSchema = z
  .object({
    kind: z.enum(['text', 'json_schema']),
    jsonSchema: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.kind === 'json_schema') {
      if (v.jsonSchema === undefined || typeof v.jsonSchema !== 'object' || Array.isArray(v.jsonSchema)) {
        ctx.addIssue({ code: 'custom', message: 'json_schema requires a jsonSchema object', path: ['jsonSchema'] });
        return;
      }
      if (Object.keys(v.jsonSchema).length === 0) {
        ctx.addIssue({ code: 'custom', message: 'jsonSchema must not be empty', path: ['jsonSchema'] });
      }
    } else if (v.jsonSchema !== undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'jsonSchema is only allowed when kind is json_schema',
        path: ['jsonSchema'],
      });
    }
  });

export type WorkflowIoSchemaDefinition = z.infer<typeof workflowIoSchemaDefinitionSchema>;

const DEFAULT_WORKFLOW_IO: WorkflowIoSchemaDefinition = { kind: 'text' };

export const compiledStepSchema = z
  .object({
    stepId: z.string().min(1).max(128),
    order: z.number().int().nonnegative(),
    kind: z.enum(['sequential', 'parallelMap', 'human_approval']),
    title: z.string().max(512).optional(),
    parallelMap: compiledParallelMapSchema.optional(),
    timeoutSeconds: z.number().int().positive().max(2_592_000).optional(),
    onTimeout: z.enum(['reject', 'approve']).optional(),
    agentId: z.string().min(1).max(256).optional(),
    task: compiledAgentTaskSchema.optional(),
    stepConfig: z.record(z.string(), z.unknown()).optional(),
    knowledgeScope: compiledAgentKnowledgeScopeSchema.optional(),
  })
  .superRefine((s, ctx) => {
    if (s.kind === 'human_approval' && s.parallelMap !== undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'parallelMap must not be set when kind is human_approval',
        path: ['parallelMap'],
      });
    }
    if (s.kind !== 'human_approval') {
      if (s.timeoutSeconds !== undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'timeoutSeconds is only allowed when kind is human_approval',
          path: ['timeoutSeconds'],
        });
      }
      if (s.onTimeout !== undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'onTimeout is only allowed when kind is human_approval',
          path: ['onTimeout'],
        });
      }
    }
    if (s.kind === 'human_approval' && s.onTimeout !== undefined && s.timeoutSeconds === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'onTimeout requires timeoutSeconds on human_approval steps',
        path: ['onTimeout'],
      });
    }
    if (s.agentId !== undefined && s.agentId.length > 0 && s.task === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'task is required when agentId is set (D1.2 agent workflow step)',
        path: ['task'],
      });
    }
    if (s.task !== undefined && (s.agentId === undefined || s.agentId.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'agentId is required when task is set',
        path: ['agentId'],
      });
    }
  });

export const compiledWorkflowGraphSchema = z.object({
  schemaVersion: z.literal(1),
  compilerVersion: z.string().min(1).max(64),
  inputFormat: z.enum(['markdown', 'text']),
  steps: z.array(compiledStepSchema),
  sourceSha256: z.string().length(64).optional(),
  policySnapshot: z.record(z.string(), z.unknown()).default({}),
  inputSchema: workflowIoSchemaDefinitionSchema.default(DEFAULT_WORKFLOW_IO),
  outputSchema: workflowIoSchemaDefinitionSchema.default(DEFAULT_WORKFLOW_IO),
});

export type CompiledWorkflowGraph = z.infer<typeof compiledWorkflowGraphSchema>;
export type CompiledWorkflowStep = z.infer<typeof compiledStepSchema>;
