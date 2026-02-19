# E-commerce Workflows

This directory contains workflow implementations for e-commerce operations in Askable agents.

## Overview

E-commerce workflows enable agents to:
- Send product recommendations via email, SMS, or WhatsApp
- Trigger phone calls to customers
- Manage product discovery and cart operations (via e-commerce service)

## Workflow Types

### 1. Product Recommendation Workflow (`send-product-recommendation.ts`)

Sends product recommendations to customers via multiple channels.

**Workflow ID:** `ecommerce_product_recommendation`

**Input Data:**
- `productId`: Product ID from Shopify
- `productTitle`: Product title
- `productUrl`: Product URL
- `productImageUrl`: Optional product image URL
- `productPrice`: Optional product price
- `productDescription`: Optional product description
- `customerEmail`: Customer email (optional)
- `customerPhone`: Customer phone (optional)
- `message`: Custom message to include

**Channels:**
- **Email**: Sent if `customerEmail` is provided
- **SMS**: Sent if `customerPhone` is provided
- **WhatsApp**: Future support (commented out)

**Workflow Steps:**
1. `send_email` - Send product recommendation via email
2. `send_sms` - Send product recommendation via SMS
3. `send_whatsapp` - Send product recommendation via WhatsApp (future)

**Usage:**
```typescript
import { createProductRecommendationWorkflow, executeProductRecommendationWorkflow } from './e-commerce';

// Create workflow
const workflowId = await createProductRecommendationWorkflow(tenantId, userId, {
  productId: 'gid://shopify/Product/123',
  productTitle: 'Red Jacket',
  productUrl: 'https://store.myshopify.com/products/red-jacket',
  customerEmail: 'customer@example.com',
  message: 'I thought you might like this!',
});

// Execute workflow (async)
executeProductRecommendationWorkflow(workflowId);
```

### 2. Customer Call Workflow (`trigger-customer-call.ts`)

Triggers phone calls to customers for follow-up, support, or product recommendations.

**Workflow ID:** `ecommerce_customer_call`

**Input Data:**
- `customerPhone`: Customer phone number (required)
- `customerName`: Optional customer name
- `reason`: Reason for call (e.g., "product_recommendation", "cart_abandonment", "order_followup", "customer_support")
- `productId`: Optional product ID if call is product-related
- `productTitle`: Optional product title
- `productUrl`: Optional product URL
- `metadata`: Optional additional metadata

**Workflow Steps:**
1. `trigger_call` - Trigger phone call via telephony service

**Usage:**
```typescript
import { createCustomerCallWorkflow, executeCustomerCallWorkflow } from './e-commerce';

// Create workflow
const workflowId = await createCustomerCallWorkflow(tenantId, userId, {
  customerPhone: '+1234567890',
  reason: 'product_recommendation',
  productId: 'gid://shopify/Product/123',
  productTitle: 'Red Jacket',
});

// Execute workflow (async)
executeCustomerCallWorkflow(workflowId);
```

## Integration with Gemini Tools

These workflows are triggered via Gemini tool calls:

- `send_product_recommendation` - Triggers product recommendation workflow
- `trigger_customer_call` - Triggers customer call workflow

See `apps/askable/src/lib/ecommerce/gemini-tools.ts` for tool definitions.

## Future Enhancements

- **Email Service Integration**: Connect to SendGrid, AWS SES, or Resend
- **SMS Service Integration**: Connect to Twilio, AWS SNS, or similar
- **WhatsApp Integration**: Connect to WhatsApp Business API (Twilio or Meta)
- **Telephony Integration**: Connect to Exotel, Twilio, or other telephony services
- **Abandoned Cart Recovery**: Workflow for cart abandonment follow-up
- **Order Follow-up**: Workflow for post-purchase follow-up calls
- **Multi-channel Orchestration**: Send via multiple channels with fallback logic

## Configuration

Workflows are configured per agent via agent configuration:

```json
{
  "enableEcommerce": true,
  "eCommerce": {
    "shopifyUrl": "https://store.myshopify.com",
    "enableSearchProducts": true,
    "enableAddToCart": true,
    "enableBeginCheckout": true
  }
}
```

## Environment Variables

- `SHOPIFY_STOREFRONT_ACCESS_TOKEN`: Shopify Storefront API access token (required for e-commerce operations)

## Related Files

- `apps/askable/src/lib/ecommerce/` - E-commerce service and Shopify client
- `apps/askable/src/lib/ecommerce/gemini-tools.ts` - Gemini tool definitions
- `apps/askable/src/lib/ecommerce/tool-handlers.ts` - Tool call handlers
- `apps/askable/src/lib/workflow/workflow-manager.ts` - Core workflow management
