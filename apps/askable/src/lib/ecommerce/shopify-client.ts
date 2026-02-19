/**
 * Shopify AJAX Cart API Client
 * 
 * Client for interacting with Shopify's public AJAX Cart API.
 * Uses /cart/add.js for adding items and /checkout for checkout redirect.
 * Product search uses Storefront API (still needed for product discovery).
 */

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('shopify-client');

export interface ShopifyProduct {
  id: string;
  title: string;
  description: string;
  handle: string;
  price: string;
  compareAtPrice?: string;
  availableForSale: boolean;
  images: Array<{ url: string; altText?: string }>;
  variants: Array<{
    id: string;
    title: string;
    price: string;
    availableForSale: boolean;
    selectedOptions: Array<{ name: string; value: string }>;
    variantId: number; // Numeric variant ID for AJAX API
  }>;
  url: string;
}

export interface ShopifyCartItem {
  variantId: number;
  quantity: number;
}

export interface ShopifyClientConfig {
  shopifyUrl: string;
  storefrontAccessToken?: string; // Optional: only needed for product search
}

/**
 * Shopify AJAX Cart API Client
 * Uses public AJAX endpoints - no authentication required for cart operations
 */
export class ShopifyClient {
  private shopifyUrl: string;
  private storefrontAccessToken?: string;
  private graphqlEndpoint?: string;

  constructor(config: ShopifyClientConfig) {
    this.shopifyUrl = config.shopifyUrl.replace(/\/$/, ''); // Remove trailing slash
    this.storefrontAccessToken = config.storefrontAccessToken;
    if (this.storefrontAccessToken) {
      this.graphqlEndpoint = `${this.shopifyUrl}/api/2024-01/graphql.json`;
    }
  }

  /**
   * Execute GraphQL query/mutation (for product search only)
   */
  private async executeGraphQL<T>(query: string, variables?: Record<string, any>): Promise<T> {
    if (!this.graphqlEndpoint || !this.storefrontAccessToken) {
      throw new Error('Storefront access token required for product search');
    }

    try {
      const response = await fetch(this.graphqlEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': this.storefrontAccessToken,
        },
        body: JSON.stringify({ query, variables }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Shopify API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();

      if (data.errors) {
        throw new Error(`Shopify GraphQL errors: ${JSON.stringify(data.errors)}`);
      }

      return data.data as T;
    } catch (error) {
      logger.error('Shopify API request failed', {
        error: error instanceof Error ? error.message : String(error),
        endpoint: this.graphqlEndpoint,
      });
      throw error;
    }
  }

  /**
   * Search products using Storefront API (GraphQL)
   * Note: This still requires Storefront API for product discovery
   */
  async searchProducts(query: string, limit: number = 10): Promise<ShopifyProduct[]> {
    if (!this.storefrontAccessToken) {
      throw new Error('Storefront access token required for product search');
    }

    const graphqlQuery = `
      query searchProducts($query: String!, $first: Int!) {
        products(first: $first, query: $query) {
          edges {
            node {
              id
              title
              description
              handle
              availableForSale
              images(first: 3) {
                edges {
                  node {
                    url
                    altText
                  }
                }
              }
              variants(first: 10) {
                edges {
                  node {
                    id
                    title
                    price {
                      amount
                      currencyCode
                    }
                    availableForSale
                    selectedOptions {
                      name
                      value
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    try {
      const data = await this.executeGraphQL<{
        products: {
          edges: Array<{
            node: {
              id: string;
              title: string;
              description: string;
              handle: string;
              availableForSale: boolean;
              images: { edges: Array<{ node: { url: string; altText?: string } }> };
              variants: {
                edges: Array<{
                  node: {
                    id: string;
                    title: string;
                    price: { amount: string; currencyCode: string };
                    availableForSale: boolean;
                    selectedOptions: Array<{ name: string; value: string }>;
                  };
                }>;
              };
            };
          }>;
        };
      }>(graphqlQuery, { query, first: limit });

      return data.products.edges.map((edge) => {
        const product = edge.node;
        // Extract numeric variant ID from GID (format: gid://shopify/ProductVariant/123456789)
        const variants = product.variants.edges.map((v) => {
          const gidParts = v.node.id.split('/');
          const variantId = parseInt(gidParts[gidParts.length - 1], 10);
          return {
            id: v.node.id,
            title: v.node.title,
            price: v.node.price.amount,
            availableForSale: v.node.availableForSale,
            selectedOptions: v.node.selectedOptions,
            variantId, // Numeric ID for AJAX API
          };
        });

        return {
          id: product.id,
          title: product.title,
          description: product.description || '',
          handle: product.handle,
          price: variants[0]?.price || '0',
          availableForSale: product.availableForSale,
          images: product.images.edges.map((img) => ({
            url: img.node.url,
            altText: img.node.altText,
          })),
          variants,
          url: `${this.shopifyUrl}/products/${product.handle}`,
        };
      });
    } catch (error) {
      logger.error('Product search failed', {
        error: error instanceof Error ? error.message : String(error),
        query,
      });
      throw error;
    }
  }

  /**
   * Get add to cart URL and data for client-side AJAX call
   * Returns URL and payload that client can POST to /cart/add.js
   * Note: AJAX API requires browser cookies, so this should be called from client
   */
  getAddToCartData(variantId: number, quantity: number = 1): {
    url: string;
    method: string;
    payload: { items: Array<{ id: number; quantity: number }> };
  } {
    return {
      url: `${this.shopifyUrl}/cart/add.js`,
      method: 'POST',
      payload: {
        items: [
          {
            id: variantId,
            quantity: quantity,
          },
        ],
      },
    };
  }

  /**
   * Get add to cart form URL (alternative method - redirects to cart)
   * Format: /cart/add?id={variantId}&quantity={quantity}
   */
  getAddToCartFormUrl(variantId: number, quantity: number = 1): string {
    return `${this.shopifyUrl}/cart/add?id=${variantId}&quantity=${quantity}`;
  }

  /**
   * Get checkout URL
   * Simply returns /checkout URL - items are already in cart via AJAX API
   */
  getCheckoutUrl(): string {
    return `${this.shopifyUrl}/checkout`;
  }

  /**
   * Get cart URL (for viewing cart)
   */
  getCartUrl(): string {
    return `${this.shopifyUrl}/cart`;
  }
}
