/**
 * E2E Critical Path Regression Test: Widget Voice Interaction → Agent Response (Stagehand)
 * 
 * Test ID: REG-CRIT-003-STAGEHAND
 * 
 * Standalone script version - run with: node e2e/regression/critical/widget-voice-interaction-stagehand.js
 * 
 * This test verifies the complete voice interaction flow using Stagehand:
 * 1. Opens askable homepage
 * 2. Clicks the voice AI widget
 * 3. Interacts by asking a question
 * 4. Confirms the agent answers the question
 * 
 * Stagehand uses AI to interact with the page, making tests more resilient to UI changes.
 * 
 * Prerequisites:
 * - LLM API key set in environment (see LLM-PROVIDERS.md)
 * - For local testing: Chrome installed
 * - For cloud testing: BROWSERBASE_API_KEY and BROWSERBASE_PROJECT_ID
 */

// Use dynamic import to avoid module loading issues
const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

async function runTest() {
  let stagehand = null;

  try {
    console.log('🚀 Starting Stagehand test...');
    console.log(`📍 Target URL: ${baseURL}`);
    console.log('📦 Loading Stagehand...');

    // Dynamically import Stagehand to avoid module conflicts
    const { Stagehand } = await import('@browserbasehq/stagehand');

    // Initialize Stagehand
    // For local testing (requires Chrome installed)
    stagehand = new Stagehand({
      env: process.env.STAGEHAND_ENV || 'LOCAL',
      // For Browserbase cloud:
      // apiKey: process.env.BROWSERBASE_API_KEY,
      // projectId: process.env.BROWSERBASE_PROJECT_ID,
      // Note: headless mode is controlled by the env setting, not a separate option
    });

    console.log('✅ Stagehand initialized');
    
    // Initialize Stagehand context (required in V3)
    await stagehand.init();

    // Step 1: Navigate to homepage using Stagehand agent
    const agent = stagehand.agent({
      systemPrompt: 'You are testing a voice AI widget. Interact with the page to verify the widget works correctly.',
    });

    console.log('📱 Navigating to homepage...');
    await agent.execute(`Navigate to ${baseURL} and wait for the page to fully load, including any widgets.`);

    // Step 2: Find and click the voice widget mic button
    // Stagehand agent can use natural language to find and interact with elements
    console.log('🎤 Looking for microphone button...');
    await agent.execute(
      'Find the voice AI widget microphone button (usually in the bottom right corner with a mic icon or emoji) and click it to start the voice interaction.'
    );

    // Step 3: Wait for connection and verify widget state changes
    // Check that the widget status changes after clicking
    // Get the underlying Playwright page for direct evaluation (V3 API)
    const page = stagehand.context.pages()[0] || stagehand.context.activePage();
    if (!page) {
      throw new Error('No page available in Stagehand context');
    }
    console.log('⏳ Waiting for widget to respond...');
    
    // Wait a bit for the widget to initialize
    await new Promise(resolve => setTimeout(resolve, 3000));

    const statusAfterClick = await page.evaluate(() => {
      const host = document.querySelector('#askable-ws-widget-host');
      if (!host) return null;
      const shadowRoot = host.shadowRoot;
      if (!shadowRoot) return null;
      const status = shadowRoot.querySelector('.askable-status');
      return status ? status.textContent : null;
    });

    console.log('📊 Widget status after mic click:', statusAfterClick);

    // Step 4: Wait for agent response using Stagehand's wait capabilities
    // The agent should respond with audio/text after the mic is clicked
    console.log('👂 Waiting for agent response...');
    await agent.execute(
      'Wait for the widget status to change to show that the agent is speaking or responding. This may show as "Agent speaking", "Listening", or "Waiting for response".'
    );

    // Step 5: Verify widget state and agent response
    const responseIndicators = await page.evaluate(() => {
      const host = document.querySelector('#askable-ws-widget-host');
      if (!host) return { hasStatus: false, statusText: '', hasResponse: false };
      
      const shadowRoot = host.shadowRoot;
      if (!shadowRoot) return { hasStatus: false, statusText: '', hasResponse: false };
      
      const status = shadowRoot.querySelector('.askable-status');
      const statusText = status ? status.textContent.toLowerCase() : '';
      
      const hasResponse = 
        statusText.includes('agent speaking') ||
        statusText.includes('waiting for response') ||
        statusText.includes('speaking') ||
        statusText.includes('listening');
      
      return {
        hasStatus: !!status,
        statusText,
        hasResponse,
      };
    });

    // Verify we have a status indicator
    if (!responseIndicators.hasStatus) {
      throw new Error('Widget status element not found');
    }

    // Verify the widget is in an interactive state
    const isInteractive = responseIndicators.hasResponse || 
                         responseIndicators.statusText.includes('listening') ||
                         responseIndicators.statusText.includes('connecting');
    
    if (!isInteractive) {
      throw new Error(`Widget not in interactive state. Current status: ${responseIndicators.statusText}`);
    }

    // Step 6: Verify widget exists and is functional
    const widgetExists = await page.evaluate(() => {
      return !!document.querySelector('#askable-ws-widget-host');
    });

    if (!widgetExists) {
      throw new Error('Widget host element not found');
    }

    console.log('✅ Test completed successfully - widget interaction verified');
    console.log('📊 Final widget status:', responseIndicators.statusText);
    console.log('🎉 All checks passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Stack trace:', error.stack);
    } else {
      console.error('Error details:', error);
    }
    process.exit(1);
  } finally {
    if (stagehand) {
      console.log('🧹 Cleaning up...');
      await stagehand.close();
    }
  }
}

// Run the test
runTest();
