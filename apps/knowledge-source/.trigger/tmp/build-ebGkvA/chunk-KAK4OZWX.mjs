import {
  task
} from "./chunk-ZJWUTLXJ.mjs";
import {
  init_esm
} from "./chunk-D2EOVFY5.mjs";

// src/jobs/workflows/weeklyRescan.ts
init_esm();
var KNOWLEDGE_SOURCE_BASE_URL = process.env.KNOWLEDGE_SOURCE_BASE_URL || "http://localhost:3001";
var weeklyRescan = task({
  id: "weekly-rescan",
  run: async () => {
    console.log("Starting weekly rescan of all websites");
    try {
      const response = await fetch(`${KNOWLEDGE_SOURCE_BASE_URL}/api/trigger/rescan-website`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API call failed: ${response.status} ${errorText}`);
      }
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || "API call failed");
      }
      console.log(`Weekly rescan completed: ${result.message}`);
      return result;
    } catch (error) {
      console.error("Error in weekly rescan:", error);
      throw error;
    }
  }
});

export {
  weeklyRescan
};
//# sourceMappingURL=chunk-KAK4OZWX.mjs.map
