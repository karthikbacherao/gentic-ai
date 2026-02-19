/**
 * E-commerce Tool Handlers
 * 
 * Handlers for Gemini e-commerce tool calls.
 */

import { createLogger } from '@/lib/utils/logger';
import { GeminiFunctionCall, GeminiFunctionResponse } from '../websocket/protocols/gemini-connection';
import { ECommerceService } from './ecommerce-service';
import {
  createProductRecommendationWorkflow,
  createCustomerCallWorkflow,
} from '../workflow/e-commerce/ecommerce-workflows';
import { executeProductRecommendationWorkflow } from '../workflow/e-commerce/send-product-recommendation';
import { executeCustomerCallWorkflow } from '../workflow/e-commerce/trigger-customer-call';

const logger = createLogger('ecommerce-tool-handlers');

export interface ECommerceToolHandlerConfig {
  sessionId: string;
  tenantId: string;
  userId: string;
  shopifyUrl: string;
  storefrontAccessToken?: string; // Optional: only needed for product search
}

/**
 * Handle e-commerce tool calls
 */
export async function handleEcommerceToolCall(
  functionCall: GeminiFunctionCall,
  config: ECommerceToolHandlerConfig
): Promise<GeminiFunctionResponse | null> {
  const { name, args, id } = functionCall;

  if (!args || typeof args !== 'object') {
    return {
      id,
      name,
      response: { success: false, error: 'Invalid arguments' },
    };
  }

  try {
    switch (name) {
      case 'search_products': {
        const query = args.query as string;
        const limit = (args.limit as number) || 10;

        if (!query) {
          return {
            id,
            name,
            response: { success: false, error: 'Query is required' },
          };
        }

        const service = new ECommerceService(
          {
            shopifyUrl: config.shopifyUrl,
            storefrontAccessToken: config.storefrontAccessToken,
          },
          config.sessionId
        );

        const products = await service.searchProducts(query, Math.min(limit, 20));

        return {
          id,
          name,
          response: {
            success: true,
            products: products.map((p) => ({
              id: p.id,
              title: p.title,
              description: p.description,
              price: p.price,
              url: p.url,
              images: p.images,
              variants: p.variants.map((v) => ({
                id: v.id,
                title: v.title,
                price: v.price,
                availableForSale: v.availableForSale,
              })),
            })),
            count: products.length,
          },
        };
      }

      case 'add_to_cart': {
        // variantId can be either GID (from search) or numeric ID
        const variantIdInput = args.variantId as string | number;
        const quantity = (args.quantity as number) || 1;

        if (!variantIdInput) {
          return {
            id,
            name,
            response: { success: false, error: 'Variant ID is required' },
          };
        }

        // Convert GID to numeric ID if needed (format: gid://shopify/ProductVariant/123456789)
        let variantId: number;
        if (typeof variantIdInput === 'string' && variantIdInput.startsWith('gid://')) {
          const gidParts = variantIdInput.split('/');
          variantId = parseInt(gidParts[gidParts.length - 1], 10);
          if (isNaN(variantId)) {
            return {
              id,
              name,
              response: { success: false, error: 'Invalid variant ID format' },
            };
          }
        } else if (typeof variantIdInput === 'number') {
          variantId = variantIdInput;
        } else {
          // Try to parse as number
          variantId = parseInt(String(variantIdInput), 10);
          if (isNaN(variantId)) {
            return {
              id,
              name,
              response: { success: false, error: 'Variant ID must be numeric or GID' },
            };
          }
        }

        const service = new ECommerceService(
          {
            shopifyUrl: config.shopifyUrl,
            storefrontAccessToken: config.storefrontAccessToken,
          },
          config.sessionId
        );

        const cartInfo = service.getAddToCartInfo(variantId, quantity);

        return {
          id,
          name,
          response: {
            success: true,
            ajaxUrl: cartInfo.ajaxUrl,
            ajaxPayload: cartInfo.ajaxPayload,
            formUrl: cartInfo.formUrl,
            checkoutUrl: cartInfo.checkoutUrl,
            cartUrl: cartInfo.cartUrl,
            message: 'Add to cart information generated. Client should POST to ajaxUrl or redirect to formUrl.',
            instructions: 'To add to cart: POST ajaxPayload to ajaxUrl (requires browser cookies), or redirect user to formUrl. Then redirect to checkoutUrl.',
          },
        };
      }

      case 'begin_checkout': {
        const service = new ECommerceService(
          {
            shopifyUrl: config.shopifyUrl,
            storefrontAccessToken: config.storefrontAccessToken,
          },
          config.sessionId
        );

        // Note: Items should already be in cart via add_to_cart
        // This just returns the checkout URL
        const checkoutUrl = await service.beginCheckout();

        return {
          id,
          name,
          response: {
            success: true,
            checkoutUrl,
            message: 'Checkout URL generated. Items should already be in cart.',
          },
        };
      }

      case 'send_product_recommendation': {
        const productId = args.productId as string;
        const productTitle = args.productTitle as string;
        const productUrl = args.productUrl as string;
        const customerEmail = args.customerEmail as string | undefined;
        const customerPhone = args.customerPhone as string | undefined;
        const message = args.message as string | undefined;

        if (!productId || !productTitle || !productUrl) {
          return {
            id,
            name,
            response: { success: false, error: 'Product ID, title, and URL are required' },
          };
        }

        if (!customerEmail && !customerPhone) {
          return {
            id,
            name,
            response: { success: false, error: 'Customer email or phone is required' },
          };
        }

        // Create workflow
        const workflowId = await createProductRecommendationWorkflow(
          config.tenantId,
          config.userId,
          {
            productId,
            productTitle,
            productUrl,
            customerEmail,
            customerPhone,
            message,
          }
        );

        // Execute workflow asynchronously (don't wait)
        executeProductRecommendationWorkflow(workflowId).catch((error) => {
          logger.error('Product recommendation workflow failed', {
            error: error instanceof Error ? error.message : String(error),
            workflowId,
          });
        });

        return {
          id,
          name,
          response: {
            success: true,
            workflowId,
            message: 'Product recommendation workflow started',
          },
        };
      }

      case 'trigger_customer_call': {
        const customerPhone = args.customerPhone as string;
        const reason = args.reason as string;
        const productId = args.productId as string | undefined;
        const productTitle = args.productTitle as string | undefined;

        if (!customerPhone || !reason) {
          return {
            id,
            name,
            response: { success: false, error: 'Customer phone and reason are required' },
          };
        }

        // Create workflow
        const workflowId = await createCustomerCallWorkflow(
          config.tenantId,
          config.userId,
          {
            customerPhone,
            reason,
            productId,
            productTitle,
            productUrl: productId ? `${config.shopifyUrl}/products/${productId}` : undefined,
          }
        );

        // Execute workflow asynchronously (don't wait)
        executeCustomerCallWorkflow(workflowId).catch((error) => {
          logger.error('Customer call workflow failed', {
            error: error instanceof Error ? error.message : String(error),
            workflowId,
          });
        });

        return {
          id,
          name,
          response: {
            success: true,
            workflowId,
            message: 'Customer call workflow started',
          },
        };
      }

      default:
        return null; // Not an e-commerce tool
    }
  } catch (error) {
    logger.error('E-commerce tool call failed', {
      error: error instanceof Error ? error.message : String(error),
      toolName: name,
      sessionId: config.sessionId,
    });
    return {
      id,
      name,
      response: {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}
