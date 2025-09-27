// Polyfills first
import './polyfills'
// Import all job definitions to register them
import './workflows/indexWebsite'
import './workflows/processSingleUrl'
import './workflows/weeklyRescan'

// Re-export tasks so the Trigger.dev indexer can discover them
export { indexWebsite } from './workflows/indexWebsite'
export { processSingleUrl } from './workflows/processSingleUrl'
export { weeklyRescan } from './workflows/weeklyRescan'
