/**
 * E-commerce Service
 * 
 * Service layer for e-commerce operations:
 * - Product search (using Storefront API - optional, requires token)
 * - Cart management (using AJAX API - no token needed)
 * - Checkout redirect (simple URL redirect)
 * 
 * Note: Cart operations use Shopify's AJAX API which manages cart state
 * via cookies. No server-side cart storage needed.
 */

import { createLogger } from '@/lib/utils/logger';
import { ShopifyClient, ShopifyProduct } from './shopify-client';

const logger = createLogger('ecommerce-service');

export interface ECommerceServiceConfig {
  shopifyUrl: string;
  storefrontAccessToken?: string; // Optional: only needed for product search
}

/**
 * E-commerce Service
 * Manages product search, cart operations, and checkout
 * Uses AJAX API for cart operations (no authentication required)
 */
export class ECommerceService {
  private shopifyClient: ShopifyClient;
  private sessionId: string;

  constructor(config: ECommerceServiceConfig, sessionId: string) {
    this.shopifyClient = new ShopifyClient(config);
    this.sessionId = sessionId;
  }

  /**
   * Search products
   * Requires Storefront API token
   */
  async searchProducts(query: string, limit: number = 10): Promise<ShopifyProduct[]> {
    try {
      const products = await this.shopifyClient.searchProducts(query, limit);
      logger.info('Product search completed', {
        sessionId: this.sessionId,
        query,
        resultCount: products.length,
      });
      return products;
    } catch (error) {
      logger.error('Product search failed', {
        error: error instanceof Error ? error.message : String(error),
        sessionId: this.sessionId,
        query,
      });
      throw error;
    }
  }

  /**
   * Get add to cart information for client-side execution
   * Returns URLs and data that the client can use to add items to cart
   * Note: Cart operations require browser cookies, so must be executed client-side
   */
  getAddToCartInfo(variantId: number, quantity: number = 1): {
    ajaxUrl: string;
    ajaxPayload: { items: Array<{ id: number; quantity: number }> };
    formUrl: string;
    checkoutUrl: string;
    cartUrl: string;
  } {
    const ajaxData = this.shopifyClient.getAddToCartData(variantId, quantity);
    const formUrl = this.shopifyClient.getAddToCartFormUrl(variantId, quantity);
    
    logger.info('Add to cart info generated', {
      sessionId: this.sessionId,
      variantId,
      quantity,
      ajaxUrl: ajaxData.url,
      formUrl,
    });

    return {
      ajaxUrl: ajaxData.url,
      ajaxPayload: ajaxData.payload,
      formUrl,
      checkoutUrl: this.shopifyClient.getCheckoutUrl(),
      cartUrl: this.shopifyClient.getCartUrl(),
    };
  }

  /**
   * Begin checkout (get checkout URL)
   * Items should already be in cart via addToCart
   * Simply returns /checkout URL - Shopify handles the rest
   */
  async beginCheckout(): Promise<string> {
    try {
      const checkoutUrl = this.shopifyClient.getCheckoutUrl();

      logger.info('Checkout URL generated', {
        sessionId: this.sessionId,
        checkoutUrl,
      });

      return checkoutUrl;
    } catch (error) {
      logger.error('Begin checkout failed', {
        error: error instanceof Error ? error.message : String(error),
        sessionId: this.sessionId,
      });
      throw error;
    }
  }

  /**
   * Get cart URL (for viewing cart)
   */
  getCartUrl(): string {
    return this.shopifyClient.getCartUrl();
  }
}
