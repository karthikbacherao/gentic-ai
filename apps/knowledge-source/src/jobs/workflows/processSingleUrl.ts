import { task } from '@trigger.dev/sdk/v3'

const KNOWLEDGE_SOURCE_BASE_URL = process.env.KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001';

export const processSingleUrl = task({
  id: 'process-single-url',
  run: async (payload: {
    urlId: string
    url: string
    tenantId: string
  }) => {
    const { urlId, url, tenantId } = payload

    console.log(`Processing URL: ${url} ${tenantId}`)

    try {
      const response = await fetch(`${KNOWLEDGE_SOURCE_BASE_URL}/api/trigger/process-one-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          urlId,
          url,
          tenantId,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API call failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'API call failed');
      }

      console.log(`Successfully processed URL: ${result.message}`);
      return result;
    } catch (error) {
      console.error(`Error processing URL ${url}:`, error);
      throw error;
    }
  },
})
