# Lead Notification Workflow

This document describes the Lead Notification Workflow system that automates the process of handling new leads, creating demos, drafting sales emails, and managing approval workflows.

## Overview

When a new lead is created in the system, the workflow:
1. **Determines lead type**: Checks if the lead has a business domain or uses a generic email provider (Gmail, Yahoo, etc.)
2. **For business leads** (has website or business email domain):
   - Creates a demo for the lead
   - Drafts a personalized sales email with demo link using AI
3. **For generic email leads** (Gmail, Yahoo, etc.):
   - Skips demo creation
   - Drafts a standard sales email without demo link
4. Sends the draft email to Askable admins for approval
5. Allows admins to approve or edit the email
6. Sends the final email to the customer and CCs the sales team

### Lead Type Detection

The system automatically detects if a lead is a business lead or uses a generic email provider:

- **Business Lead**: Has a website OR email domain is NOT in the generic email provider list
- **Generic Email Lead**: Email domain matches known generic providers (Gmail, Yahoo, Hotmail, Outlook, etc.)

Generic email providers include: Gmail, Yahoo, Hotmail, Outlook, Live, MSN, AOL, iCloud, ProtonMail, Zoho, Mail.com, GMX, Yandex, Rediffmail, and others.

## API Endpoints

### 1. Main Workflow Endpoint

**POST** `/api/lead-notification-workflow`

Initiates the workflow when a new lead is created.

**Headers:**
- `x-auth-secret`: Authentication secret (or `Authorization: Bearer <secret>`)

**Request Body:**
```json
{
  "record": {
    "email": "customer@example.com",
    "name": "John Doe",
    "phoneNumber": "+1234567890",
    "website": "https://example.com",
    "businessName": "Example Corp"
  }
}
```

**Response:**
```json
{
  "success": true,
  "workflowId": "clx123...",
  "message": "Lead notification workflow initiated successfully",
  "status": "waiting_for_approval"
}
```

### 2. Approval Page

**GET** `/api/lead-notification-workflow/approve?workflowId=<id>`

Displays the approval page with the email draft and approve/edit buttons.

**POST** `/api/lead-notification-workflow/approve`

Approves and sends the email (called from the approval page form).

### 3. Edit Page

**GET** `/api/lead-notification-workflow/edit?workflowId=<id>`

Displays the edit form for modifying the email draft.

**POST** `/api/lead-notification-workflow/edit`

Updates the email draft and resubmits for approval.

**Request Body:**
```json
{
  "workflowId": "clx123...",
  "emailDraft": {
    "subject": "Updated Subject",
    "body": "Updated email body..."
  }
}
```

### 4. Send Sales Email

**POST** `/api/lead-notification-workflow/send-sales-email`

Sends the approved email to the customer.

**Headers:**
- `x-auth-secret`: Authentication secret

**Request Body:**
```json
{
  "workflowId": "clx123...",
  "emailDraft": {
    "subject": "Welcome to Askable",
    "body": "Email body..."
  }
}
```

## Environment Variables

Required environment variables:

- `LEAD_NOTIFICATION_AUTH_SECRET`: Secret key for authenticating API calls from external systems
- `ADMIN_EMAILS` or `ASKABLE_ADMIN_EMAILS`: Comma-separated list of admin email addresses for approval
- `SALES_EMAILS` or `ASKABLE_SALES_EMAILS`: Comma-separated list of sales email addresses to CC on final emails
- `GOOGLE_GENERATIVE_AI_API_KEY`: API key for Gemini AI (used for drafting emails)
- `EMAIL_SERVER`, `EMAIL_USER`, `EMAIL_PASS`: Email server configuration for sending emails
- `EMAIL_FROM`: From email address (optional, defaults to EMAIL_USER)
- `NEXT_PUBLIC_APP_URL`: Base URL of the application (for generating approval/edit links)
- `SYSTEM_USER_ID`: User ID for system workflows (optional, defaults to 'system')
- `LEAD_WORKFLOW_TENANT_ID`: Tenant ID for workflows (optional, defaults to 'askable-global')

## Workflow Steps

The workflow uses Redis to track progress (see `WORKFLOW_README.md` for architecture details):

### For Business Leads:
1. **Create Demo** (`create-demo`): Creates a demo using the `/api/create-customer-demo` endpoint with the business domain
2. **Draft Email** (`draft-email`): Uses Gemini AI to generate a personalized sales email with demo link
3. **Send Approval** (`send-approval`): Sends approval email to admins with approve/edit links
4. **Wait for Approval**: Workflow pauses until admin action
5. **Send Email** (`send-sales-email`): Sends final email to customer and CCs sales team

### For Generic Email Leads:
1. **Skip Demo**: No demo is created (workflow logs this decision)
2. **Draft Standard Email** (`draft-standard-email`): Uses Gemini AI to generate a standard sales email without demo link
3. **Send Approval** (`send-approval`): Sends approval email to admins with approve/edit links
4. **Wait for Approval**: Workflow pauses until admin action
5. **Send Email** (`send-sales-email`): Sends final email to customer and CCs sales team

## Integration

To integrate this workflow with your external API:

1. When a new lead is created, make a POST request to `/api/lead-notification-workflow`
2. Include the `x-auth-secret` header with the configured secret
3. The workflow will automatically handle the rest

Example integration code:

```typescript
async function onLeadCreated(leadRecord: LeadRecord) {
  const response = await fetch('https://your-domain.com/api/lead-notification-workflow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-secret': process.env.LEAD_NOTIFICATION_AUTH_SECRET,
    },
    body: JSON.stringify({
      record: {
        email: leadRecord.email,
        name: leadRecord.name,
        phoneNumber: leadRecord.phoneNumber,
        website: leadRecord.website,
        businessName: leadRecord.businessName,
      },
    }),
  });

  const result = await response.json();
  console.log('Workflow initiated:', result.workflowId);
}
```

## File Structure

- `apps/askable/src/lib/workflow/workflow-manager.ts`: Core workflow management utilities
- `apps/askable/src/lib/workflow/lead-notification.ts`: Lead notification workflow step functions
- `apps/askable/src/app/api/lead-notification-workflow/route.ts`: Main workflow endpoint
- `apps/askable/src/app/api/lead-notification-workflow/approve/route.ts`: Approval page and handler
- `apps/askable/src/app/api/lead-notification-workflow/edit/route.ts`: Edit page and handler
- `apps/askable/src/app/api/lead-notification-workflow/send-sales-email/route.ts`: Email sending endpoint
- `apps/askable/src/lib/email.ts`: Email utilities (includes generic `sendEmail` function)

## Notes

- The workflow continues even if demo creation fails (demo is optional)
- Email drafting must succeed for the workflow to continue
- Approval emails include links that allow admins to approve or edit directly
- The edit form includes a live preview of the email
- All emails are sent using the configured email server (nodemailer)
- Workflow state is stored in the database for tracking and debugging
