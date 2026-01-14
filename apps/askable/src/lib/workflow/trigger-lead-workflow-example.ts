/**
 * Example: Trigger Lead Notification Workflow
 * 
 * This is an example of how to call the lead notification workflow API
 * from your external system when a new lead is created.
 */

interface LeadRecord {
  email: string;
  name?: string;
  phoneNumber?: string;
  website?: string;
  businessName?: string;
  companyName?: string;
  [key: string]: any;
}

/**
 * Trigger the lead notification workflow
 * 
 * @param leadRecord - The lead record from your database/system
 * @returns Promise with workflow result
 */
export async function triggerLeadNotificationWorkflow(
  leadRecord: LeadRecord
): Promise<{
  success: boolean;
  workflowId?: string;
  message?: string;
  error?: string;
}> {
  // Get the API endpoint URL
  const apiUrl = process.env.LEAD_WORKFLOW_API_URL || 
                 process.env.NEXT_PUBLIC_APP_URL + '/api/lead-notification-workflow' ||
                 'http://localhost:3000/api/lead-notification-workflow';
  
  // Get the auth secret from environment
  const authSecret = process.env.LEAD_NOTIFICATION_AUTH_SECRET;
  
  if (!authSecret) {
    throw new Error('LEAD_NOTIFICATION_AUTH_SECRET environment variable is not set');
  }

  if (!leadRecord.email) {
    throw new Error('Lead record must have an email address');
  }

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-secret': authSecret,
        // Alternative: You can also use Authorization header
        // 'Authorization': `Bearer ${authSecret}`,
      },
      body: JSON.stringify({
        record: {
          email: leadRecord.email,
          name: leadRecord.name || leadRecord.email,
          phoneNumber: leadRecord.phoneNumber,
          website: leadRecord.website,
          businessName: leadRecord.businessName || leadRecord.companyName,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return {
      success: true,
      workflowId: data.workflowId,
      message: data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Example usage in a webhook handler or database trigger
 */
export async function exampleUsage() {
  // Example: When a new lead is created in Supabase/webhook
  const newLead: LeadRecord = {
    email: 'customer@example.com',
    name: 'John Doe',
    phoneNumber: '+1234567890',
    website: 'https://example.com',
    businessName: 'Example Corp',
  };

  const result = await triggerLeadNotificationWorkflow(newLead);
  
  if (result.success) {
    console.log('✅ Workflow initiated successfully:', result.workflowId);
  } else {
    console.error('❌ Failed to trigger workflow:', result.error);
  }
}

/**
 * Example: Supabase webhook handler
 * 
 * Use this in your Supabase webhook or Edge Function
 */
export async function supabaseWebhookHandler(req: any, res: any) {
  try {
    // Parse Supabase webhook payload
    const { record } = req.body;
    
    // Extract lead data
    const leadRecord: LeadRecord = {
      email: record.email,
      name: record.name || record.email,
      phoneNumber: record.phoneNumber || record.phone_number,
      website: record.website,
      businessName: record.businessName || record.business_name || record.companyName || record.company_name,
    };

    // Trigger workflow
    const result = await triggerLeadNotificationWorkflow(leadRecord);

    if (result.success) {
      return res.status(200).json({
        success: true,
        workflowId: result.workflowId,
        message: 'Lead notification workflow initiated',
      });
    } else {
      return res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in webhook handler:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Example: Direct fetch call (simplest version)
 */
export async function simpleExample() {
  const response = await fetch('https://your-domain.com/api/lead-notification-workflow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-secret': process.env.LEAD_NOTIFICATION_AUTH_SECRET!,
    },
    body: JSON.stringify({
      record: {
        email: 'customer@example.com',
        name: 'John Doe',
        phoneNumber: '+1234567890',
        website: 'https://example.com',
      },
    }),
  });

  const result = await response.json();
  console.log('Workflow result:', result);
}
