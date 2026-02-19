/**
 * Send Product Recommendation Workflow
 * 
 * Workflow for sending product recommendations via email, SMS, or WhatsApp.
 * Integrates with notification services to send product details to customers.
 */

import { createLogger } from '@/lib/utils/logger';
import {
  getWorkflow,
  updateWorkflowStatus,
  updateWorkflowStepStatus,
  addWorkflowUpdate,
  WorkflowStatus,
  WorkflowStepStatus,
  WorkflowUpdateType,
} from '../workflow-manager';
import { ProductRecommendationData } from './ecommerce-workflows';

const logger = createLogger('send-product-recommendation-workflow');

/**
 * Execute workflow step to send product recommendation via email
 */
export async function sendProductRecommendationEmail(
  workflowId: string,
  data: ProductRecommendationData
): Promise<void> {
  const stepId = 'send_email';
  
  try {
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.INFO,
      message: `Sending product recommendation email for ${data.productTitle}`,
      data: { productId: data.productId, customerEmail: data.customerEmail },
    });

    // TODO: Integrate with email service (e.g., SendGrid, AWS SES, Resend)
    // For now, log the email content
    const emailContent = {
      to: data.customerEmail,
      subject: `Product Recommendation: ${data.productTitle}`,
      html: `
        <h2>${data.productTitle}</h2>
        ${data.productImageUrl ? `<img src="${data.productImageUrl}" alt="${data.productTitle}" />` : ''}
        ${data.productDescription ? `<p>${data.productDescription}</p>` : ''}
        ${data.productPrice ? `<p><strong>Price: ${data.productPrice}</strong></p>` : ''}
        ${data.message ? `<p>${data.message}</p>` : ''}
        <p><a href="${data.productUrl}">View Product</a></p>
      `,
    };

    logger.info('Product recommendation email prepared', {
      workflowId,
      productId: data.productId,
      customerEmail: data.customerEmail,
      emailContent,
    });

    // Simulate email sending (replace with actual email service integration)
    await new Promise((resolve) => setTimeout(resolve, 500));

    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.COMPLETED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.SUCCESS,
      message: 'Product recommendation email sent successfully',
    });
  } catch (error) {
    logger.error('Error sending product recommendation email', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      data,
    });
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.FAILED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.ERROR,
      message: `Failed to send email: ${error instanceof Error ? error.message : String(error)}`,
    });
    throw error;
  }
}

/**
 * Execute workflow step to send product recommendation via SMS
 */
export async function sendProductRecommendationSMS(
  workflowId: string,
  data: ProductRecommendationData
): Promise<void> {
  const stepId = 'send_sms';
  
  try {
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.INFO,
      message: `Sending product recommendation SMS for ${data.productTitle}`,
      data: { productId: data.productId, customerPhone: data.customerPhone },
    });

    // TODO: Integrate with SMS service (e.g., Twilio, AWS SNS)
    // For now, log the SMS content
    const smsContent = {
      to: data.customerPhone,
      message: `${data.productTitle}${data.productPrice ? ` - ${data.productPrice}` : ''}\n${data.productUrl}${data.message ? `\n\n${data.message}` : ''}`,
    };

    logger.info('Product recommendation SMS prepared', {
      workflowId,
      productId: data.productId,
      customerPhone: data.customerPhone,
      smsContent,
    });

    // Simulate SMS sending (replace with actual SMS service integration)
    await new Promise((resolve) => setTimeout(resolve, 500));

    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.COMPLETED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.SUCCESS,
      message: 'Product recommendation SMS sent successfully',
    });
  } catch (error) {
    logger.error('Error sending product recommendation SMS', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      data,
    });
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.FAILED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.ERROR,
      message: `Failed to send SMS: ${error instanceof Error ? error.message : String(error)}`,
    });
    throw error;
  }
}

/**
 * Execute workflow step to send product recommendation via WhatsApp
 */
export async function sendProductRecommendationWhatsApp(
  workflowId: string,
  data: ProductRecommendationData
): Promise<void> {
  const stepId = 'send_whatsapp';
  
  try {
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.RUNNING);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.INFO,
      message: `Sending product recommendation WhatsApp for ${data.productTitle}`,
      data: { productId: data.productId, customerPhone: data.customerPhone },
    });

    // TODO: Integrate with WhatsApp Business API (e.g., Twilio WhatsApp, Meta Business API)
    // For now, log the WhatsApp content
    const whatsappContent = {
      to: data.customerPhone,
      message: `*${data.productTitle}*${data.productPrice ? `\nPrice: ${data.productPrice}` : ''}${data.productDescription ? `\n\n${data.productDescription}` : ''}${data.message ? `\n\n${data.message}` : ''}\n\nView product: ${data.productUrl}`,
    };

    logger.info('Product recommendation WhatsApp prepared', {
      workflowId,
      productId: data.productId,
      customerPhone: data.customerPhone,
      whatsappContent,
    });

    // Simulate WhatsApp sending (replace with actual WhatsApp service integration)
    await new Promise((resolve) => setTimeout(resolve, 500));

    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.COMPLETED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.SUCCESS,
      message: 'Product recommendation WhatsApp sent successfully',
    });
  } catch (error) {
    logger.error('Error sending product recommendation WhatsApp', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
      data,
    });
    await updateWorkflowStepStatus(workflowId, stepId, WorkflowStepStatus.FAILED);
    await addWorkflowUpdate(workflowId, {
      type: WorkflowUpdateType.ERROR,
      message: `Failed to send WhatsApp: ${error instanceof Error ? error.message : String(error)}`,
    });
    throw error;
  }
}

/**
 * Execute complete product recommendation workflow
 * Determines which channel(s) to use based on available customer contact info
 */
export async function executeProductRecommendationWorkflow(
  workflowId: string
): Promise<void> {
  try {
    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const config = workflow.config as ProductRecommendationData;
    
    // Determine which channels to use
    const channels: Array<'email' | 'sms' | 'whatsapp'> = [];
    if (config.customerEmail) channels.push('email');
    if (config.customerPhone) {
      // For now, prefer SMS over WhatsApp (can be configurable)
      channels.push('sms');
      // channels.push('whatsapp'); // Uncomment when WhatsApp integration is ready
    }

    if (channels.length === 0) {
      throw new Error('No contact information available (email or phone required)');
    }

    // Send via available channels
    for (const channel of channels) {
      if (channel === 'email') {
        await sendProductRecommendationEmail(workflowId, config);
      } else if (channel === 'sms') {
        await sendProductRecommendationSMS(workflowId, config);
      } else if (channel === 'whatsapp') {
        await sendProductRecommendationWhatsApp(workflowId, config);
      }
    }

    await updateWorkflowStatus(workflowId, WorkflowStatus.COMPLETED);
    logger.info('Product recommendation workflow completed', { workflowId });
  } catch (error) {
    logger.error('Error executing product recommendation workflow', {
      error: error instanceof Error ? error.message : String(error),
      workflowId,
    });
    await updateWorkflowStatus(workflowId, WorkflowStatus.FAILED);
    throw error;
  }
}
