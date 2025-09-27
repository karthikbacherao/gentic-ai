#!/usr/bin/env node

/**
 * Simple script to run the website-agent seed file
 * This script ensures the database is properly seeded with website-agent data
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🌱 Starting Website Agent Database Seeding...\n');

try {
  // Check if we're in the right directory
  const packageJsonPath = path.join(process.cwd(), 'package.json');
  const packageJson = require(packageJsonPath);
  
  if (packageJson.name !== '@repo/database') {
    console.error('❌ This script must be run from the @repo/database package directory');
    process.exit(1);
  }

  console.log('📦 Package: @repo/database');
  console.log('🔧 Running database seeding...\n');

  // Run the corrected seed file
  execSync('npx tsx prisma/seed-corrected.ts', { 
    stdio: 'inherit',
    cwd: process.cwd()
  });

  console.log('\n✅ Website Agent seeding completed successfully!');
  console.log('🚀 You can now start building your dashboard application.');

} catch (error) {
  console.error('\n❌ Error during seeding:', error.message);
  
  if (error.message.includes('tsx')) {
    console.log('\n💡 Try installing tsx first: npm install -g tsx');
  }
  
  if (error.message.includes('prisma')) {
    console.log('\n💡 Make sure Prisma is set up: npm run generate');
  }
  
  process.exit(1);
} 