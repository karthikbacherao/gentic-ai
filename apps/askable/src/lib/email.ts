/**
 * Email Utilities
 * 
 * Handles sending emails using nodemailer for conversation summaries.
 * Supports both Exotel phone call summaries and website conversation summaries.
 * 
 * Note: For conversation summary emails, use sendConversationSummaryEmail
 * from conversation-summary.ts which provides unified email formatting
 * for both phone calls and website conversations.
 */

import { createTransport } from 'nodemailer';
import { createLogger } from '@/lib/utils/logger';
import { CallSummary } from './phone';

const logger = createLogger('email');

/**
 * Create nodemailer transport
 */
function createEmailTransport() {
  const emailServer = process.env.EMAIL_SERVER;
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  const emailFrom = process.env.EMAIL_FROM || emailUser;

  if (!emailServer || !emailUser || !emailPass) {
    throw new Error('Email configuration missing. Required: EMAIL_SERVER, EMAIL_USER, EMAIL_PASS');
  }

  return createTransport({
    host: emailServer,
    port: 465,
    //secure: true, // true for 465, false for other ports
    auth: {
      user: emailUser,
      pass: emailPass,
    },
  });
}

/**
 * Format call duration in human-readable format
 */
function formatCallDuration(durationMs?: number): string {
  if (!durationMs) {
    return 'N/A';
  }

  const seconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}

/**
 * Format timestamp in readable format
 */
function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', {
    timeZone: 'UTC',
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

/** Escape HTML for use in email body. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Send call summary email
 * 
 * @param callSummary - Call summary data
 * @param toEmail - Recipient email address
 * @param fromPhoneNumber - Caller's phone number (From)
 * @param toPhoneNumber - Called phone number (To) - optional
 * @param collectedData - Lead/customer data from send_collected_data tool (optional)
 * @returns Promise that resolves when email is sent
 */
export async function sendCallSummaryEmail(
  callSummary: CallSummary,
  toEmail: string,
  fromPhoneNumber: string,
  toPhoneNumber?: string,
  collectedData?: Record<string, unknown>,
  bcc?: string
): Promise<void> {
  try {
    if (!toEmail || !toEmail.trim()) {
      throw new Error('Recipient email address is required');
    }

    const transport = createEmailTransport();
    const emailFrom = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@askable.ai';
    const fromName = process.env.EMAIL_FROM_NAME || 'Askable Sales Team';

    // Format call details
    const callDuration = formatCallDuration(callSummary.callDuration);
    const callDate = formatTimestamp(callSummary.timestamp);

    // Build email subject
    const subject = `Call Summary - ${fromPhoneNumber}${toPhoneNumber ? ` → ${toPhoneNumber}` : ''}`;

    // Build email HTML content
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .header h1 {
      margin: 0 0 10px 0;
      color: #2c3e50;
      font-size: 24px;
    }
    .details {
      background-color: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
    }
    .details-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .details-row:last-child {
      border-bottom: none;
    }
    .details-label {
      font-weight: 600;
      color: #666;
      min-width: 120px;
    }
    .details-value {
      color: #333;
      text-align: right;
      flex: 1;
    }
    .summary {
      background-color: #f8f9fa;
      border-left: 4px solid #007bff;
      padding: 20px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .summary h2 {
      margin: 0 0 15px 0;
      color: #2c3e50;
      font-size: 20px;
    }
    .summary-content {
      color: #555;
      white-space: pre-wrap;
      line-height: 1.8;
    }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      color: #999;
      font-size: 12px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📞 Call Summary</h1>
    <p style="margin: 0; color: #666;">Exotel Voice Call Report</p>
  </div>

  <div class="details">
    <div class="details-row">
      <span class="details-label">From Number:</span>
      <span class="details-value">${fromPhoneNumber}</span>
    </div>
    ${toPhoneNumber ? `
    <div class="details-row">
      <span class="details-label">To Number:</span>
      <span class="details-value">${toPhoneNumber}</span>
    </div>
    ` : ''}
    <div class="details-row">
      <span class="details-label">Call Date:</span>
      <span class="details-value">${callDate}</span>
    </div>
    <div class="details-row">
      <span class="details-label">Call Duration:</span>
      <span class="details-value">${callDuration}</span>
    </div>
    ${callSummary.agentId ? `
    <div class="details-row">
      <span class="details-label">Agent ID:</span>
      <span class="details-value">${callSummary.agentId}</span>
    </div>
    ` : ''}
    <div class="details-row">
      <span class="details-label">Session ID:</span>
      <span class="details-value" style="font-family: monospace; font-size: 12px;">${callSummary.sessionId}</span>
    </div>
  </div>

  <div class="summary">
    <h2>Summary</h2>
    <div class="summary-content">${callSummary.summary.replace(/\n/g, '<br>')}</div>
  </div>
  ${collectedData && Object.keys(collectedData).length > 0 ? `
  <div class="summary" style="margin-top: 20px;">
    <h2>Data collected</h2>
    <div class="details">
      ${Object.entries(collectedData)
        .map(
          ([key, value]) => `
      <div class="details-row">
        <span class="details-label">${escapeHtml(String(key))}:</span>
        <span class="details-value">${escapeHtml(value != null ? (typeof value === 'object' ? JSON.stringify(value) : String(value)) : '')}</span>
      </div>`
        )
        .join('')}
    </div>
  </div>
  ` : ''}

  <div class="footer">
    <p>This is an automated email from Askable Exotel Integration.</p>
    <p>Generated at ${new Date().toISOString()}</p>
  </div>
</body>
</html>
    `.trim();

    // Build plain text version
    const textContent = `
CALL SUMMARY
============

From Number: ${fromPhoneNumber}
${toPhoneNumber ? `To Number: ${toPhoneNumber}\n` : ''}Call Date: ${callDate}
Call Duration: ${callDuration}
${callSummary.agentId ? `Agent ID: ${callSummary.agentId}\n` : ''}Session ID: ${callSummary.sessionId}

SUMMARY
-------
${callSummary.summary}
${collectedData && Object.keys(collectedData).length > 0 ? `

DATA COLLECTED
--------------
${Object.entries(collectedData)
  .map(([k, v]) => `${k}: ${v != null ? String(v) : ''}`)
  .join('\n')}
` : ''}

---
This is an automated email from Askable Exotel Integration.
Generated at ${new Date().toISOString()}
    `.trim();

    logger.info('Sending call summary email', {
      to: toEmail,
      from: `"${fromName}" <${emailFrom}>`,
      subject,
      fromPhoneNumber,
      toPhoneNumber,
      sessionId: callSummary.sessionId,
    });

    const result = await transport.sendMail({
      from: `"${fromName}" <${emailFrom}>`,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
      ...(bcc && bcc.trim() ? { bcc: bcc.trim() } : {}),
    });

    const failed = result.rejected.concat(result.pending).filter(Boolean);
    if (failed.length) {
      throw new Error(`Email(s) (${failed.join(', ')}) could not be sent`);
    }

    logger.info('Call summary email sent successfully', {
      to: toEmail,
      messageId: result.messageId,
      sessionId: callSummary.sessionId,
    });
  } catch (error) {
    logger.error('Error sending call summary email', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      toEmail,
      sessionId: callSummary.sessionId,
    });
    throw error;
  }
}

/**
 * Generic email sending function
 * 
 * @param options - Email options
 * @returns Promise that resolves when email is sent
 */
export async function sendEmail(options: {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
}): Promise<void> {
  try {
    if (!options.to || (Array.isArray(options.to) && options.to.length === 0)) {
      throw new Error('Recipient email address is required');
    }

    const transport = createEmailTransport();
    const emailFrom = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@askable.ai';
    const fromName = process.env.EMAIL_FROM_NAME || 'Askable Sales Team';

    const toEmails = Array.isArray(options.to) ? options.to : [options.to];
    const ccEmails = options.cc ? (Array.isArray(options.cc) ? options.cc : [options.cc]) : undefined;
    const bccEmails = options.bcc ? (Array.isArray(options.bcc) ? options.bcc : [options.bcc]) : undefined;

    logger.info('Sending email', {
      to: toEmails,
      cc: ccEmails,
      bcc: bccEmails,
      from: `"${fromName}" <${emailFrom}>`,
      subject: options.subject,
    });

    const result = await transport.sendMail({
      from: `"${fromName}" <${emailFrom}>`,
      to: toEmails.join(', '),
      cc: ccEmails?.join(', '),
      bcc: bccEmails?.join(', '),
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    const failed = result.rejected.concat(result.pending).filter(Boolean);
    if (failed.length) {
      throw new Error(`Email(s) (${failed.join(', ')}) could not be sent`);
    }

    logger.info('Email sent successfully', {
      to: toEmails,
      messageId: result.messageId,
    });
  } catch (error) {
    logger.error('Error sending email', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      to: options.to,
      subject: options.subject,
    });
    throw error;
  }
}
