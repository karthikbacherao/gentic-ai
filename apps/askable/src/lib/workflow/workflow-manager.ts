/**
 * Workflow Manager
 * 
 * Utilities for creating and managing workflows using Redis.
 */

import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';
import { randomBytes } from 'crypto';

const logger = createLogger('workflow-manager');

// Workflow status enum (matching Prisma enum)
export enum WorkflowStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  PAUSED = 'PAUSED',
}

// Workflow step status enum
export enum WorkflowStepStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

// Workflow update type enum
export enum WorkflowUpdateType {
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  PROGRESS = 'PROGRESS',
  DEBUG = 'DEBUG',
}

export interface WorkflowConfig {
  tenantId: string;
  userId: string;
  title: string;
  description?: string;
  type: string;
  config?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface WorkflowStepConfig {
  stepId: string;
  title: string;
  description?: string;
  order: number;
  metadata?: Record<string, any>;
}

export interface Workflow {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  description?: string;
  status: WorkflowStatus;
  type: string;
  config?: Record<string, any>;
  result?: Record<string, any>;
  metadata?: Record<string, any>;
  startTime: Date;
  endTime?: Date;
  totalDuration?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowStep {
  id: string;
  workflowId: string;
  userId: string;
  stepId: string;
  title: string;
  description?: string;
  status: WorkflowStepStatus;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
  progress: number;
  result?: Record<string, any>;
  error?: string;
  metadata?: Record<string, any>;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowUpdate {
  id: string;
  workflowId: string;
  stepId?: string;
  userId: string;
  type: WorkflowUpdateType;
  message: string;
  details?: Record<string, any>;
  timestamp: Date;
}

/**
 * Generate a unique ID (cuid-like)
 */
function generateId(): string {
  const timestamp = Date.now().toString(36);
  const random = randomBytes(6).toString('hex');
  return `clx${timestamp}${random}`;
}

/**
 * Get Redis key for workflow
 */
function getWorkflowKey(workflowId: string): string {
  return `workflow:${workflowId}`;
}

/**
 * Get Redis key for workflow steps list
 */
function getWorkflowStepsKey(workflowId: string): string {
  return `workflow:${workflowId}:steps`;
}

/**
 * Get Redis key for workflow step
 */
function getWorkflowStepKey(stepId: string): string {
  return `workflow:step:${stepId}`;
}

/**
 * Get Redis key for workflow updates list
 */
function getWorkflowUpdatesKey(workflowId: string): string {
  return `workflow:${workflowId}:updates`;
}

/**
 * Get Redis key for workflow update
 */
function getWorkflowUpdateKey(updateId: string): string {
  return `workflow:update:${updateId}`;
}

/**
 * Get Redis key for workflow index (for tenant/user queries)
 */
function getWorkflowIndexKey(tenantId: string, userId?: string): string {
  return userId 
    ? `workflow:index:${tenantId}:${userId}`
    : `workflow:index:${tenantId}`;
}

/**
 * Serialize date to ISO string for Redis storage
 */
function serializeDate(date?: Date): string | undefined {
  return date ? date.toISOString() : undefined;
}

/**
 * JSON.stringify helper that safely handles BigInt values by converting them
 * to strings so they can be stored in Redis or logged without throwing.
 */
function safeJsonStringify(value: any): string {
  return JSON.stringify(value, (_key, v) =>
    typeof v === 'bigint' ? v.toString() : v
  );
}

/**
 * Deserialize ISO string to Date
 */
function deserializeDate(dateStr?: string): Date | undefined {
  return dateStr ? new Date(dateStr) : undefined;
}

/**
 * Deserialize workflow from Redis (handles Date conversion)
 */
function deserializeWorkflow(data: string | Workflow): Workflow {
  const workflow: Workflow = typeof data === 'string' ? JSON.parse(data) : data as Workflow;
  
  // Convert date strings back to Date objects
  if (typeof workflow.startTime === 'string') {
    workflow.startTime = new Date(workflow.startTime);
  }
  if (typeof workflow.endTime === 'string') {
    workflow.endTime = new Date(workflow.endTime);
  }
  if (typeof workflow.createdAt === 'string') {
    workflow.createdAt = new Date(workflow.createdAt);
  }
  if (typeof workflow.updatedAt === 'string') {
    workflow.updatedAt = new Date(workflow.updatedAt);
  }
  
  return workflow;
}

/**
 * Deserialize workflow step from Redis (handles Date conversion)
 */
function deserializeWorkflowStep(data: string | WorkflowStep): WorkflowStep {
  const step: WorkflowStep = typeof data === 'string' ? JSON.parse(data) : data as WorkflowStep;
  
  // Convert date strings back to Date objects
  if (typeof step.startTime === 'string') {
    step.startTime = new Date(step.startTime);
  }
  if (typeof step.endTime === 'string') {
    step.endTime = new Date(step.endTime);
  }
  if (typeof step.createdAt === 'string') {
    step.createdAt = new Date(step.createdAt);
  }
  if (typeof step.updatedAt === 'string') {
    step.updatedAt = new Date(step.updatedAt);
  }
  
  return step;
}

/**
 * Deserialize workflow update from Redis (handles Date conversion)
 */
function deserializeWorkflowUpdate(data: string | WorkflowUpdate): WorkflowUpdate {
  const update: WorkflowUpdate = typeof data === 'string' ? JSON.parse(data) : data as WorkflowUpdate;
  
  // Convert date strings back to Date objects
  if (typeof update.timestamp === 'string') {
    update.timestamp = new Date(update.timestamp);
  }
  
  return update;
}

/**
 * Create a new workflow
 */
export async function createWorkflow(config: WorkflowConfig): Promise<Workflow> {
  try {
    const workflowId = generateId();
    const now = new Date();
    
    const workflow: Workflow = {
      id: workflowId,
      tenantId: config.tenantId,
      userId: config.userId,
      title: config.title,
      description: config.description,
      status: WorkflowStatus.PENDING,
      type: config.type,
      config: config.config || {},
      metadata: config.metadata || {},
      startTime: now,
      createdAt: now,
      updatedAt: now,
    };

    // Store workflow (TTL: 30 days)
    const workflowKey = getWorkflowKey(workflowId);
    await redis.set(workflowKey, safeJsonStringify(workflow), {
      ex: 30 * 24 * 60 * 60,
    });

    // Add to index for tenant/user
    const indexKey = getWorkflowIndexKey(config.tenantId, config.userId);
    await redis.sadd(indexKey, workflowId);
    await redis.expire(indexKey, 30 * 24 * 60 * 60);

    logger.info('Workflow created', {
      workflowId,
      type: config.type,
      tenantId: config.tenantId,
    });

    return workflow;
  } catch (error) {
    logger.error('Error creating workflow', {
      error: error instanceof Error ? error.message : String(error),
      config,
    });
    throw error;
  }
}

/**
 * Update workflow status
 */
export async function updateWorkflowStatus(
  workflowId: string,
  status: WorkflowStatus,
  result?: Record<string, any>
): Promise<Workflow> {
  try {
    const workflowKey = getWorkflowKey(workflowId);
    const workflowData = await redis.get<string | Workflow>(workflowKey);

    if (!workflowData) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const workflow: Workflow = deserializeWorkflow(workflowData);
    const now = new Date();

    workflow.status = status;
    workflow.updatedAt = now;

    if (result !== undefined) {
      workflow.result = { ...(workflow.result || {}), ...result };
    }

    if (status === WorkflowStatus.COMPLETED || status === WorkflowStatus.FAILED) {
      workflow.endTime = now;
      if (workflow.startTime) {
        workflow.totalDuration = Math.floor((now.getTime() - workflow.startTime.getTime()) / 1000);
      }
    }

    // Update in Redis
    await redis.set(workflowKey, safeJsonStringify(workflow), {
      ex: 30 * 24 * 60 * 60,
    });

    logger.info('Workflow status updated', {
      workflowId,
      status,
    });

    return workflow;
  } catch (error) {
    logger.error('Error updating workflow status', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      status,
    });
    throw error;
  }
}

/**
 * Create a workflow step
 */
export async function createWorkflowStep(
  workflowId: string,
  config: WorkflowStepConfig,
  userId: string
): Promise<WorkflowStep> {
  try {
    const stepId = generateId();
    const now = new Date();

    const step: WorkflowStep = {
      id: stepId,
      workflowId,
      userId,
      stepId: config.stepId,
      title: config.title,
      description: config.description,
      status: WorkflowStepStatus.PENDING,
      order: config.order,
      progress: 0,
      metadata: config.metadata || {},
      createdAt: now,
      updatedAt: now,
    };

    // Store step
    const stepKey = getWorkflowStepKey(stepId);
    await redis.set(stepKey, safeJsonStringify(step), {
      ex: 30 * 24 * 60 * 60,
    });

    // Add to workflow steps list
    const stepsKey = getWorkflowStepsKey(workflowId);
    await redis.sadd(stepsKey, stepId);
    await redis.expire(stepsKey, 30 * 24 * 60 * 60);

    logger.info('Workflow step created', {
      workflowId,
      stepId,
      stepStepId: config.stepId,
    });

    return step;
  } catch (error) {
    logger.error('Error creating workflow step', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      config,
    });
    throw error;
  }
}

/**
 * Update workflow step status
 */
export async function updateWorkflowStepStatus(
  stepId: string,
  status: WorkflowStepStatus,
  result?: Record<string, any>,
  error?: string
): Promise<WorkflowStep> {
  try {
    const stepKey = getWorkflowStepKey(stepId);
    const stepData = await redis.get<string | WorkflowStep>(stepKey);

    if (!stepData) {
      throw new Error(`Workflow step ${stepId} not found`);
    }

    // Handle both string (manual JSON) and object (auto-deserialized) cases
    const step: WorkflowStep = deserializeWorkflowStep(stepData);
    const now = new Date();

    step.status = status;
    step.updatedAt = now;

    if (result !== undefined) {
      step.result = { ...(step.result || {}), ...result };
    }

    if (error !== undefined) {
      step.error = error;
    }

    if (status === WorkflowStepStatus.RUNNING && !step.startTime) {
      step.startTime = now;
    }

    if (status === WorkflowStepStatus.COMPLETED || status === WorkflowStepStatus.FAILED) {
      step.endTime = now;
      if (step.startTime) {
        step.duration = Math.floor((now.getTime() - step.startTime.getTime()) / 1000);
      }
    }

    // Update in Redis
    await redis.set(stepKey, safeJsonStringify(step), {
      ex: 30 * 24 * 60 * 60,
    });

    logger.info('Workflow step status updated', {
      stepId,
      status,
    });

    return step;
  } catch (error) {
    logger.error('Error updating workflow step status', {
      error: error instanceof Error ? error.message : String(error),
      stepId,
      status,
    });
    throw error;
  }
}

/**
 * Add a workflow update
 */
export async function addWorkflowUpdate(
  workflowId: string,
  userId: string,
  type: WorkflowUpdateType,
  message: string,
  stepId?: string,
  details?: Record<string, any>
): Promise<WorkflowUpdate> {
  try {
    const updateId = generateId();
    const now = new Date();

    const update: WorkflowUpdate = {
      id: updateId,
      workflowId,
      stepId,
      userId,
      type,
      message,
      details: details || {},
      timestamp: now,
    };

    // Store update
    const updateKey = getWorkflowUpdateKey(updateId);
    await redis.set(updateKey, safeJsonStringify(update), {
      ex: 30 * 24 * 60 * 60,
    });

    // Add to workflow updates list (keep last 50)
    const updatesKey = getWorkflowUpdatesKey(workflowId);
    await redis.lpush(updatesKey, updateId);
    await redis.ltrim(updatesKey, 0, 49); // Keep only last 50
    await redis.expire(updatesKey, 30 * 24 * 60 * 60);

    logger.info('Workflow update added', {
      workflowId,
      updateId,
      type,
    });

    return update;
  } catch (error) {
    logger.error('Error adding workflow update', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      type,
    });
    throw error;
  }
}

/**
 * Get workflow by ID
 */
export async function getWorkflow(workflowId: string): Promise<Workflow | null> {
  try {
    const workflowKey = getWorkflowKey(workflowId);
    const workflowData = await redis.get<string | Workflow>(workflowKey);

    if (!workflowData) {
      return null;
    }

    // Handle both string (manual JSON) and object (auto-deserialized) cases
    const workflow: Workflow = deserializeWorkflow(workflowData);

    // Load steps
    const stepsKey = getWorkflowStepsKey(workflowId);
    const stepIds = ((await redis.smembers(stepsKey)) as string[]) || [];
    const steps: WorkflowStep[] = [];
    
    for (const stepId of stepIds) {
      const stepKey = getWorkflowStepKey(stepId);
      const stepData = await redis.get<string | WorkflowStep>(stepKey);
      if (stepData) {
        steps.push(deserializeWorkflowStep(stepData));
      }
    }

    // Sort steps by order
    steps.sort((a, b) => a.order - b.order);

    // Load updates (last 50)
    const updatesKey = getWorkflowUpdatesKey(workflowId);
    const updateIds = ((await redis.lrange(updatesKey, 0, 49)) as string[]) || [];
    const updates: WorkflowUpdate[] = [];

    for (const updateId of updateIds) {
      const updateKey = getWorkflowUpdateKey(updateId);
      const updateData = await redis.get<string | WorkflowUpdate>(updateKey);
      if (updateData) {
        updates.push(deserializeWorkflowUpdate(updateData));
      }
    }

    // Sort updates by timestamp (descending)
    updates.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return {
      ...workflow,
      steps: steps as any,
      updates: updates as any,
    } as any;
  } catch (error) {
    logger.error('Error getting workflow', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
    });
    throw error;
  }
}

/**
 * Find workflow step by stepId within a workflow
 */
export async function findWorkflowStepByStepId(
  workflowId: string,
  stepId: string
): Promise<WorkflowStep | null> {
  try {
    const stepsKey = getWorkflowStepsKey(workflowId);
    const stepIds = ((await redis.smembers(stepsKey)) as string[]) || [];

    for (const id of stepIds) {
      const stepKey = getWorkflowStepKey(id);
      const stepData = await redis.get<string | WorkflowStep>(stepKey);
      if (stepData) {
        const step = deserializeWorkflowStep(stepData);
        if (step.stepId === stepId) {
          return step;
        }
      }
    }

    return null;
  } catch (error) {
    logger.error('Error finding workflow step', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      stepId,
    });
    throw error;
  }
}
