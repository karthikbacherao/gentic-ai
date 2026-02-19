/**
 * Simple test to verify Playwright is working
 */

import { test, expect } from '@playwright/test';

test.describe('Simple Playwright Test', () => {
  test('should load the homepage', async ({ page }) => {
    console.log('🚀 Test starting...');
    
    await page.goto('/');
    
    console.log('✅ Page loaded');
    
    // Just check that the page has a title or some content
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    expect(title).toBeTruthy();
    
    console.log('✅ Test completed successfully');
  });
});
