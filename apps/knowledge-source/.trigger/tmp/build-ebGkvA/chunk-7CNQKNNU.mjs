import {
  logger,
  task
} from "./chunk-ZJWUTLXJ.mjs";
import {
  init_esm
} from "./chunk-D2EOVFY5.mjs";

// src/jobs/workflows/indexWebsite.ts
init_esm();
var KNOWLEDGE_SOURCE_BASE_URL = process.env.KNOWLEDGE_SOURCE_BASE_URL || "http://localhost:3001";
var indexWebsite = task({
  id: "index-website",
  maxDuration: 300,
  // 5 minutes
  run: async (payload, { ctx }) => {
    console.log(`Starting indexing for website: ${payload.url} ${payload.tenantId}`);
    try {
      const response = await fetch(`${KNOWLEDGE_SOURCE_BASE_URL}/api/trigger/index-website`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          websiteId: payload.websiteId,
          tenantId: payload.tenantId,
          url: payload.url
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API call failed: ${response.status} ${errorText}`);
      }
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || "API call failed");
      }
      logger.log(`Successfully indexed website: ${result.message}`);
      return result;
    } catch (error) {
      logger.error("Error in website indexing workflow:", error);
      throw error;
    }
  }
});

export {
  indexWebsite
};
//# sourceMappingURL=chunk-7CNQKNNU.mjs.map
