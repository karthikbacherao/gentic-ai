/**
 * Edit Email API Route
 * 
 * GET /api/lead-notification-workflow/edit?workflowId=xxx
 * 
 * Displays edit form for the email draft.
 * POST /api/lead-notification-workflow/edit - Submits edited email for approval
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { getWorkflow, updateWorkflowStatus, addWorkflowUpdate, WorkflowStatus, WorkflowUpdateType } from '@/lib/workflow/workflow-manager';

const logger = createLogger('edit-email');

/**
 * GET handler - Display edit form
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

    // Use same-origin relative paths in browser HTML to avoid internal/proxy origins
    // (e.g. https://localhost:8080) leaking into client-side fetch URLs.
    const submitUrl = '/api/lead-notification-workflow/edit';
    const approveUrl = `/api/lead-notification-workflow/approve?workflowId=${workflowId}`;

    // Return HTML form for editing
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Edit Sales Email</title>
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
      max-width: 900px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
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
    .form-group {
      margin-bottom: 25px;
    }
    .form-group label {
      display: block;
      font-weight: 600;
      color: #2c3e50;
      margin-bottom: 8px;
      font-size: 14px;
    }
    .form-group input,
    .form-group textarea {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 6px;
      font-size: 15px;
      font-family: inherit;
      transition: border-color 0.3s ease;
    }
    .form-group input:focus,
    .form-group textarea:focus {
      outline: none;
      border-color: #007bff;
    }
    .form-group input {
      font-size: 16px;
    }
    .form-group textarea {
      min-height: 300px;
      resize: vertical;
    }
    .form-group .help-text {
      font-size: 12px;
      color: #666;
      margin-top: 5px;
    }
    .actions {
      margin-top: 30px;
      display: flex;
      gap: 15px;
      justify-content: flex-end;
      flex-wrap: wrap;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      font-size: 16px;
      cursor: pointer;
      border: none;
      transition: all 0.3s ease;
    }
    .button-submit {
      background-color: #28a745;
      color: white;
    }
    .button-submit:hover {
      background-color: #218838;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
    }
    .button-cancel {
      background-color: #6c757d;
      color: white;
    }
    .button-cancel:hover {
      background-color: #5a6268;
      transform: translateY(-2px);
    }
    .preview-section {
      margin-top: 30px;
      padding-top: 30px;
      border-top: 2px solid #e0e0e0;
    }
    .preview-section h3 {
      color: #2c3e50;
      margin-bottom: 15px;
    }
    .email-preview {
      background-color: #fafafa;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 20px;
      margin-top: 15px;
    }
    .email-preview .subject {
      font-weight: 600;
      font-size: 18px;
      color: #2c3e50;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e0e0e0;
    }
    .email-preview .body {
      color: #555;
      white-space: pre-wrap;
      line-height: 1.8;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✎ Edit Sales Email</h1>
      <p>Modify the email draft before sending</p>
    </div>
    <div class="content">
      <div class="lead-info">
        <h3>Lead Information</h3>
        <p><strong>Name:</strong> ${leadData.name || 'Not provided'}</p>
        <p><strong>Email:</strong> ${leadData.email}</p>
        <p><strong>Phone:</strong> ${leadData.phoneNumber || 'Not provided'}</p>
        ${leadData.website ? `<p><strong>Website:</strong> ${leadData.website}</p>` : ''}
        ${leadData.businessName ? `<p><strong>Business:</strong> ${leadData.businessName}</p>` : ''}
      </div>

      <form method="POST" action="${submitUrl}" id="editForm">
        <input type="hidden" name="workflowId" value="${workflowId}">
        
        <div class="form-group">
          <label for="subject">Email Subject *</label>
          <input 
            type="text" 
            id="subject" 
            name="subject" 
            value="${(emailDraft.subject || '').replace(/"/g, '&quot;')}" 
            required
            placeholder="Enter email subject"
          >
        </div>

        <div class="form-group">
          <label for="body">Email Body *</label>
          <textarea 
            id="body" 
            name="body" 
            required
            placeholder="Enter email body (HTML supported)"
          >${(emailDraft.body || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
          <div class="help-text">You can use HTML formatting in the email body.</div>
        </div>

        <div class="actions">
          <a href="${approveUrl}" class="button button-cancel">Cancel</a>
          <button type="submit" class="button button-submit">Submit for Approval</button>
        </div>
      </form>

      <div class="preview-section">
        <h3>Live Preview</h3>
        <div class="email-preview">
          <div class="subject" id="previewSubject">${emailDraft.subject || 'Email Subject'}</div>
          <div class="body" id="previewBody">${emailDraft.body || 'Email body will appear here...'}</div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const subjectInput = document.getElementById('subject');
    const bodyInput = document.getElementById('body');
    const previewSubject = document.getElementById('previewSubject');
    const previewBody = document.getElementById('previewBody');

    function updatePreview() {
      previewSubject.textContent = subjectInput.value || 'Email Subject';
      previewBody.innerHTML = bodyInput.value || 'Email body will appear here...';
    }

    subjectInput.addEventListener('input', updatePreview);
    bodyInput.addEventListener('input', updatePreview);

    document.getElementById('editForm').addEventListener('submit', function(e) {
      e.preventDefault();
      
      const formData = new FormData(this);
      const workflowId = formData.get('workflowId');
      const subject = formData.get('subject');
      const body = formData.get('body');

      // Submit via fetch
      fetch('${submitUrl}', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workflowId,
          emailDraft: {
            subject,
            body,
          },
        }),
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          window.location.href = '${approveUrl}';
        } else {
          alert('Error: ' + (data.error || 'Failed to update email'));
        }
      })
      .catch(error => {
        alert('Error: ' + error.message);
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
    logger.error('Error displaying edit form', {
      error: error instanceof Error ? error.message : String(error),
    });

    return new NextResponse('Internal server error', { status: 500 });
  }
}

/**
 * POST handler - Update email draft and resubmit for approval
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { workflowId, emailDraft } = body;

    if (!workflowId || !emailDraft || !emailDraft.subject || !emailDraft.body) {
      return NextResponse.json(
        { error: 'Missing required fields: workflowId, emailDraft.subject, emailDraft.body' },
        { status: 400 }
      );
    }

    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Update workflow with new email draft
    await updateWorkflowStatus(workflowId, WorkflowStatus.PAUSED, {
      waitingForApproval: true,
      emailDraft,
      updatedAt: new Date().toISOString(),
    });

    await addWorkflowUpdate(
      workflowId,
      workflow.userId,
      WorkflowUpdateType.INFO,
      'Email draft updated and resubmitted for approval'
    );

    logger.info('Email draft updated', {
      workflowId,
    });

    return NextResponse.json({
      success: true,
      message: 'Email draft updated successfully',
      workflowId,
    });
  } catch (error) {
    logger.error('Error updating email draft', {
      error: error instanceof Error ? error.message : String(error),
    });

    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
