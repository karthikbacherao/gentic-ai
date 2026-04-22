/**
 * Approve Email API Route
 * 
 * GET /api/lead-notification-workflow/approve?workflowId=xxx
 * 
 * Displays approval page and handles approval action.
 * POST /api/lead-notification-workflow/approve - Actually approves and sends email
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getWorkflow } from '@/lib/workflow/workflow-manager';

const logger = createLogger('approve-email');

function resolveInternalBaseUrl(req: NextRequest): string {
  if (process.env.LEAD_WORKFLOW_BASE_URL) {
    return process.env.LEAD_WORKFLOW_BASE_URL;
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  const forwardedHost = req.headers.get('x-forwarded-host');
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedHost) {
    const proto = forwardedProto || 'https';
    return `${proto}://${forwardedHost}`;
  }

  const host = req.headers.get('host');
  if (host) {
    const proto = req.nextUrl.protocol?.replace(':', '') || 'http';
    return `${proto}://${host}`;
  }

  return req.nextUrl.origin || 'http://localhost:3000';
}

/**
 * GET handler - Display approval page
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const workflowId = searchParams.get('workflowId');

    if (!workflowId) {
      return new NextResponse('Missing workflowId parameter', { status: 400 });
    }

    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      return new NextResponse('Workflow not found', { status: 404 });
    }

    const leadData = (workflow.config as any)?.leadData || {};
    const emailDraft = (workflow.result as any)?.emailDraft;

    if (!emailDraft) {
      return new NextResponse('Email draft not found', { status: 404 });
    }

    // Use relative paths in HTML actions to ensure browser posts to current origin.
    const approveUrl = '/api/lead-notification-workflow/approve';
    const editUrl = `/api/lead-notification-workflow/edit?workflowId=${workflowId}`;

    // Return HTML page for approval
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Approve Sales Email</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f5f5f5;
      padding: 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      font-size: 28px;
      margin-bottom: 10px;
    }
    .content {
      padding: 30px;
    }
    .lead-info {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .lead-info h3 {
      color: #2c3e50;
      margin-bottom: 15px;
      font-size: 18px;
    }
    .lead-info p {
      margin: 8px 0;
      color: #666;
    }
    .email-preview {
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 25px;
      margin: 30px 0;
      background-color: #fafafa;
    }
    .email-preview h3 {
      color: #666;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 15px;
    }
    .email-subject {
      font-weight: 600;
      font-size: 20px;
      color: #2c3e50;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 2px solid #e0e0e0;
    }
    .email-body {
      color: #555;
      white-space: pre-wrap;
      line-height: 1.8;
      font-size: 15px;
    }
    .actions {
      margin-top: 40px;
      text-align: center;
      display: flex;
      gap: 15px;
      justify-content: center;
      flex-wrap: wrap;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      font-size: 16px;
      cursor: pointer;
      border: none;
      transition: all 0.3s ease;
    }
    .button-approve {
      background-color: #28a745;
      color: white;
    }
    .button-approve:hover {
      background-color: #218838;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
    }
    .button-edit {
      background-color: #007bff;
      color: white;
    }
    .button-edit:hover {
      background-color: #0056b3;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 123, 255, 0.3);
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
      font-size: 12px;
      text-align: center;
    }
    .loading {
      display: none;
      text-align: center;
      padding: 20px;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📧 Sales Email Approval</h1>
      <p>Review the email before sending to the lead</p>
    </div>
    <div class="content">
      <div class="lead-info">
        <h3>Lead Information</h3>
        <p><strong>Name:</strong> ${leadData.name || 'Not provided'}</p>
        <p><strong>Email:</strong> ${leadData.email}</p>
        <p><strong>Phone:</strong> ${leadData.phoneNumber || 'Not provided'}</p>
        ${leadData.website ? `<p><strong>Website:</strong> ${leadData.website}</p>` : ''}
        ${leadData.businessName ? `<p><strong>Business:</strong> ${leadData.businessName}</p>` : ''}
        <p><strong>Workflow ID:</strong> <code>${workflowId}</code></p>
      </div>

      <div class="email-preview">
        <h3>Email Preview</h3>
        <div class="email-subject">Subject: ${emailDraft.subject}</div>
        <div class="email-body">${emailDraft.body}</div>
      </div>

      <div class="actions">
        <form method="POST" action="${approveUrl}" id="approveForm" style="display: inline;">
          <input type="hidden" name="workflowId" value="${workflowId}">
          <button type="submit" class="button button-approve">✓ Approve & Send</button>
        </form>
        <a href="${editUrl}" class="button button-edit">✎ Edit Email</a>
      </div>

      <div class="loading" id="loading">
        Processing approval...
      </div>

      <div class="footer">
        <p>This is an automated email from Askable Lead Notification Workflow.</p>
      </div>
    </div>
  </div>

  <script>
    document.getElementById('approveForm').addEventListener('submit', function(e) {
      e.preventDefault();
      const loadingEl = document.getElementById('loading');
      const actionsEl = document.querySelector('.actions');
      
      loadingEl.style.display = 'block';
      loadingEl.innerHTML = 'Processing approval...';
      if (actionsEl) actionsEl.style.display = 'none';
      
      // Submit form
      const formData = new FormData(this);
      const approveUrl = ${JSON.stringify(approveUrl)};
      
      console.log('Submitting to:', approveUrl);
      
      fetch(approveUrl, {
        method: 'POST',
        body: formData
      })
      .then(response => {
        console.log('Response status:', response.status);
        if (response.ok) {
          return response.text();
        }
        return response.text().then(text => {
          throw new Error('Server error: ' + response.status + ' - ' + text.substring(0, 200));
        });
      })
      .then(html => {
        document.body.innerHTML = html;
      })
      .catch(error => {
        console.error('Error:', error);
        loadingEl.innerHTML = '<div style="color: red; padding: 20px;"><h3>Error</h3><p>' + error.message + '</p><button onclick="location.reload()">Retry</button></div>';
        if (actionsEl) actionsEl.style.display = 'block';
      });
    });
  </script>
</body>
</html>
    `.trim();

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
      },
    });
  } catch (error) {
    logger.error('Error displaying approval page', {
      error: error instanceof Error ? error.message : String(error),
    });

    return new NextResponse('Internal server error', { status: 500 });
  }
}

/**
 * POST handler - Approve and send email
 */
export async function POST(request: NextRequest) {
  try {
    // Try to parse as form data first, then JSON
    let workflowId: string | null = null;
    let emailDraft: any = null;

    const contentType = request.headers.get('content-type') || '';
    
    logger.info('POST request received', { contentType });
    
    if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded') || contentType.includes('form-data')) {
      // Handle form data (FormData sends as multipart/form-data)
      try {
        const formData = await request.formData();
        workflowId = formData.get('workflowId') as string;
        logger.info('Form data parsed', { workflowId });
        
        // emailDraft will be fetched from workflow, not from form
      } catch (e) {
        logger.error('Error parsing form data', { error: e });
        return new NextResponse(
          `<html><body><h1>Error</h1><p>Failed to parse form data: ${e instanceof Error ? e.message : String(e)}</p></body></html>`,
          {
            status: 400,
            headers: { 'Content-Type': 'text/html' },
          }
        );
      }
    } else {
      // Handle JSON
      try {
        const body = await request.json();
        workflowId = body.workflowId;
        emailDraft = body.emailDraft;
        logger.info('JSON body parsed', { workflowId, hasEmailDraft: !!emailDraft });
      } catch (e) {
        logger.error('Error parsing JSON body', { error: e });
        return new NextResponse(
          `<html><body><h1>Error</h1><p>Invalid request format</p></body></html>`,
          {
            status: 400,
            headers: { 'Content-Type': 'text/html' },
          }
        );
      }
    }

    if (!workflowId) {
      return new NextResponse(
        `<html><body><h1>Error</h1><p>Missing workflowId</p></body></html>`,
        {
          status: 400,
          headers: { 'Content-Type': 'text/html' },
        }
      );
    }

    // If emailDraft is not provided, get it from workflow
    if (!emailDraft) {
      const workflow = await getWorkflow(workflowId);
      if (!workflow) {
        return new NextResponse(
          `<html><body><h1>Error</h1><p>Workflow not found</p></body></html>`,
          {
            status: 404,
            headers: { 'Content-Type': 'text/html' },
          }
        );
      }
      emailDraft = (workflow.result as any)?.emailDraft;
      if (!emailDraft) {
        return new NextResponse(
          `<html><body><h1>Error</h1><p>Email draft not found in workflow</p></body></html>`,
          {
            status: 400,
            headers: { 'Content-Type': 'text/html' },
          }
        );
      }
    }

    // Call send-sales-email API
    const baseUrl = resolveInternalBaseUrl(request);
    const authSecret = process.env.LEAD_NOTIFICATION_AUTH_SECRET;

    logger.info('Calling send-sales-email API', { workflowId, baseUrl });

    const response = await fetch(`${baseUrl}/api/lead-notification-workflow/send-sales-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-secret': authSecret || '',
      },
      body: JSON.stringify({
        workflowId,
        emailDraft,
      }),
    });

    const result = await response.json();

    logger.info('Send-sales-email API response', { 
      status: response.status, 
      success: result.success,
      error: result.error 
    });

    if (!response.ok) {
      return new NextResponse(
        `<html><body><h1>Error</h1><p>${result.error || 'Failed to send email'}</p><a href="/api/lead-notification-workflow/approve?workflowId=${workflowId}">Go back</a></body></html>`,
        {
          status: response.status,
          headers: { 'Content-Type': 'text/html' },
        }
      );
    }

    // Return success page
    const successHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Email Sent Successfully</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background-color: #f5f5f5;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      text-align: center;
      max-width: 500px;
    }
    .success-icon {
      font-size: 64px;
      margin-bottom: 20px;
    }
    h1 {
      color: #28a745;
      margin-bottom: 15px;
    }
    p {
      color: #666;
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="success-icon">✓</div>
    <h1>Email Sent Successfully!</h1>
    <p>The sales email has been sent to the lead.</p>
    <p><strong>Sent to:</strong> ${result.sentTo}</p>
    ${result.cc && result.cc.length > 0 ? `<p><strong>CC:</strong> ${result.cc.join(', ')}</p>` : ''}
  </div>
</body>
</html>
    `.trim();

    return new NextResponse(successHtml, {
      headers: {
        'Content-Type': 'text/html',
      },
    });
  } catch (error) {
    logger.error('Error approving email', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return new NextResponse(
      `<html><body><h1>Internal Server Error</h1><p>${error instanceof Error ? error.message : String(error)}</p></body></html>`,
      { 
        status: 500,
        headers: { 'Content-Type': 'text/html' },
      }
    );
  }
}
