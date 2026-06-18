// Staging seed entrypoint.
// This script runs all representative seed routines to populate the staging database
// with realistic data for Askable / website agent flows and test models.
//
// Usage (example):
//   npx dotenv -e .env.development -- ts-node prisma/seed-staging.ts

import './seed'; // Website agent + default users and WA* tables
//import './seed-data/test-seed'; // TEST* models for analytics-style data
import './seed-data/seed-core'; // Core auth, tasks, workflows, Askable, onboarding models
import './seed-data/gentic-dashboard-demo'; // Gentic Dashboard demo@gentic.in fixture (GD-17a)

