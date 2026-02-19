/**
 * E-commerce Workflow Utilities
 * 
 * Core workflow functions for e-commerce operations:
 * - Product recommendation workflows
 * - Cart management workflows
 * - Customer engagement workflows
 */

import { createLogger } from '@/lib/utils/logger';
import {
  createWorkflow,
  createWorkflowStep,
  updateWorkflowStepStatus,
  addWorkflowUpdate,
  updateWorkflowStatus,
  WorkflowStatus,
  WorkflowStepStatus,
  WorkflowUpdateType,
} from '../workflow-manager';

const logger = createLogger('ecommerce-workflows');

export interface ProductRecommendationData {
  productId: string;
  productTitle: string;
  productUrl: string;
  productImageUrl?: string;
  productPrice?: string;
  productDescription?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerName?: string;
  message?: string; // Custom message to include
}

export interface CustomerCallData {
  customerPhone: string;
  customerName?: string;
  reason: string; // e.g., "product_recommendation", "cart_abandonment", "order_followup"
  productId?: string;
  productTitle?: string;
  productUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * Create workflow for sending product recommendation
 */
export async function createProductRecommendationWorkflow(
  tenantId: string,
  userId: string,
  data: ProductRecommendationData
): Promise<string> {
  try {
    const workflow = await createWorkflow({
      tenantId,
      userId,
      title: `Product Recommendation: ${data.productTitle}`,
      description: `Send product recommendation for ${data.productTitle} to customer`,
      type: 'ecommerce_product_recommendation',
      config: {
        productId: data.productId,
        productTitle: data.productTitle,
        productUrl: data.productUrl,
        productImageUrl: data.productImageUrl,
        productPrice: data.productPrice,
        productDescription: data.productDescription,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        customerName: data.customerName,
        message: data.message,
      },
      metadata: {
        createdAt: new Date().toISOString(),
      },
    });

    logger.info('Product recommendation workflow created', {
      workflowId: workflow.id,
      productId: data.productId,
      tenantId,
    });

    return workflow.id;
  } catch (error) {
    logger.error('Error creating product recommendation workflow', {
      error: error instanceof Error ? error.message : String(error),
      data,
    });
    throw error;
  }
}

/**
 * Create workflow for triggering customer phone call
 */
export async function createCustomerCallWorkflow(
  tenantId: string,
  userId: string,
  data: CustomerCallData
): Promise<string> {
  try {
    const workflow = await createWorkflow({
      tenantId,
      userId,
      title: `Customer Call: ${data.reason}`,
      description: `Trigger phone call to ${data.customerPhone} for ${data.reason}`,
      type: 'ecommerce_customer_call',
      config: {
        customerPhone: data.customerPhone,
        customerName: data.customerName,
        reason: data.reason,
        productId: data.productId,
        productTitle: data.productTitle,
        productUrl: data.productUrl,
        metadata: data.metadata || {},
      },
      metadata: {
        createdAt: new Date().toISOString(),
      },
    });

    logger.info('Customer call workflow created', {
      workflowId: workflow.id,
      customerPhone: data.customerPhone,
      reason: data.reason,
      tenantId,
    });

    return workflow.id;
  } catch (error) {
    logger.error('Error creating customer call workflow', {
      error: error instanceof Error ? error.message : String(error),
      data,
    });
    throw error;
  }
}
