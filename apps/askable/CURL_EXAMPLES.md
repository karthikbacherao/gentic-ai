# cURL Examples for Lead Notification Workflow

## Basic cURL Command

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: YOUR_SECRET_HERE" \
  -d '{
    "record": {
      "email": "customer@example.com",
      "name": "John Doe",
      "phoneNumber": "+1234567890",
      "website": "https://example.com",
      "businessName": "Example Corp"
    }
  }'
```

## Minimal Example (only email required)

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: YOUR_SECRET_HERE" \
  -d '{
    "record": {
      "email": "customer@example.com"
    }
  }'
```

## Using Authorization Header (alternative)

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SECRET_HERE" \
  -d '{
    "record": {
      "email": "customer@example.com",
      "name": "Jane Smith",
      "phoneNumber": "+9876543210",
      "website": "https://janesbusiness.com"
    }
  }'
```

## Pretty Print Response

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: YOUR_SECRET_HERE" \
  -d '{
    "record": {
      "email": "customer@example.com",
      "name": "John Doe"
    }
  }' | jq
```

## With Verbose Output (for debugging)

```bash
curl -v -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: YOUR_SECRET_HERE" \
  -d '{
    "record": {
      "email": "customer@example.com",
      "name": "John Doe",
      "phoneNumber": "+1234567890",
      "website": "https://example.com",
      "businessName": "Example Corp"
    }
  }'
```

## Using Environment Variable for Secret

```bash
export LEAD_SECRET="your-secret-here"

curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: $LEAD_SECRET" \
  -d '{
    "record": {
      "email": "customer@example.com",
      "name": "John Doe"
    }
  }'
```

## One-liner (compact)

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow -H "Content-Type: application/json" -H "x-auth-secret: YOUR_SECRET_HERE" -d '{"record":{"email":"customer@example.com","name":"John Doe"}}'
```

## Test with Invalid Secret (should return 401)

```bash
curl -X POST http://localhost:3001/api/lead-notification-workflow \
  -H "Content-Type: application/json" \
  -H "x-auth-secret: wrong-secret" \
  -d '{
    "record": {
      "email": "customer@example.com"
    }
  }'
```

## Expected Success Response

```json
{
  "success": true,
  "workflowId": "clx1234567890abcdef",
  "message": "Lead notification workflow initiated successfully",
  "status": "waiting_for_approval"
}
```

## Expected Error Response (401 Unauthorized)

```json
{
  "error": "Unauthorized - Invalid or missing auth secret"
}
```
