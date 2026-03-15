/**
 * Gemini Tools for E-commerce Integration
 * 
 * Defines Gemini function declarations for e-commerce operations.
 */

import { SessionInfo } from '../websocket/protocols/types';

/**
 * Build e-commerce tools array for Gemini setup
 */
export function buildEcommerceTools(session: SessionInfo): any[] | undefined {
  if (!session.enableEcommerce || !session.eCommerceConfig) {
    return undefined;
  }

  const config = session.eCommerceConfig;
  const tools: any[] = [];

  // Product search tool (if enabled)
  if (config.enableSearchProducts) {
    tools.push({
      functionDeclarations: [
        {
          name: 'search_products',
          description:
            'Search for products in the e-commerce store. Use this tool when users ask about products, want to find items, are looking for something specific, or mention products they want to add to cart. You MUST use this tool to find products before adding them to cart if you don\'t already have the product variant ID. Call this tool immediately when users ask about products or want to shop.',
          parameters: {
            type: 'OBJECT',
            properties: {
              query: {
                type: 'STRING',
                description: 'Search query describing what products the user is looking for (e.g., "red jacket", "laptop under $1000", "running shoes", "all products", "skincare products")',
              },
              limit: {
                type: 'NUMBER',
                description: 'Maximum number of products to return (default: 10, max: 20)',
              },
            },
            required: ['query'],
          },
        },
      ],
    });
  }

  // Add to cart tool (if enabled)
  if (config.enableAddToCart) {
    tools.push({
      functionDeclarations: [
        {
          name: 'add_to_cart',
          description:
            'Add a product to the shopping cart. Call this tool IMMEDIATELY when the user asks to add a product to cart, add items to cart, or put something in their cart. You MUST use this tool - do not say you cannot add to cart. If you have product search results, use the variantId from those results. If the user mentions a specific product but you don\'t have its variantId, first search for the product using search_products, then use the variantId from the search results. The variant ID can be the GID (gid://shopify/ProductVariant/123) or numeric ID. Returns URLs that the client can use to add items to cart.',
          parameters: {
            type: 'OBJECT',
            properties: {
              variantId: {
                type: 'STRING',
                description: 'Product variant ID (GID or numeric ID from search_products results). If you don\'t have this, search for products first.',
              },
              quantity: {
                type: 'NUMBER',
                description: 'Quantity to add (default: 1)',
              },
            },
            required: ['variantId'],
          },
        },
      ],
    });
  }

  // Begin checkout tool (if enabled)
  if (config.enableBeginCheckout) {
    tools.push({
      functionDeclarations: [
        {
          name: 'begin_checkout',
          description:
            'Generate a checkout URL. Use this when the user wants to proceed to checkout or complete their purchase. Returns the checkout URL that the client should redirect to. Note: Items should already be in the cart (via add_to_cart) before calling this.',
          parameters: {
            type: 'OBJECT',
            properties: {},
            required: [],
          },
        },
      ],
    });
  }

  // Product recommendation workflow tool (always available when e-commerce is enabled)
  tools.push({
    functionDeclarations: [
      {
        name: 'send_product_recommendation',
        description:
          'Send a product recommendation to the customer via email, SMS, or WhatsApp. Use this when the user wants to share a product with someone, save it for later, or receive product details via a different channel.',
        parameters: {
          type: 'OBJECT',
          properties: {
            productId: {
              type: 'STRING',
              description: 'Product ID from search_products results',
            },
            productTitle: {
              type: 'STRING',
              description: 'Product title',
            },
            productUrl: {
              type: 'STRING',
              description: 'Product URL',
            },
            customerEmail: {
              type: 'STRING',
              description: 'Customer email address (optional, if available)',
            },
            customerPhone: {
              type: 'STRING',
              description: 'Customer phone number (optional, if available)',
            },
            message: {
              type: 'STRING',
              description: 'Optional custom message to include with the recommendation',
            },
          },
          required: ['productId', 'productTitle', 'productUrl'],
        },
      },
    ],
  });

  // Customer call workflow tool (gated by session.enableTriggerCustomerCall; default enabled)
  if (session.enableTriggerCustomerCall !== false) {
    tools.push({
      functionDeclarations: [
        {
          name: 'trigger_customer_call',
          description:
            'Trigger a phone call to the customer. Use this when the user requests a callback, wants to speak with someone, or when follow-up is needed.',
          parameters: {
            type: 'OBJECT',
            properties: {
              customerPhone: {
                type: 'STRING',
                description: 'Customer phone number',
              },
              reason: {
                type: 'STRING',
                description: 'Reason for the call (e.g., "product_recommendation", "cart_abandonment", "order_followup", "customer_support")',
              },
              productId: {
                type: 'STRING',
                description: 'Optional product ID if call is related to a specific product',
              },
              productTitle: {
                type: 'STRING',
                description: 'Optional product title if call is related to a specific product',
              },
            },
            required: ['customerPhone', 'reason'],
          },
        },
      ],
    });
  }

  return tools.length > 0 ? tools : undefined;
}
