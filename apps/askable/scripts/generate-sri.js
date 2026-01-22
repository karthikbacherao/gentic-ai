/**
 * Generate Subresource Integrity (SRI) hash for widget scripts
 * 
 * This script generates SHA-384 hashes for widget scripts and stores them
 * in a JSON file for use in script tags with integrity attributes.
 * 
 * Usage: node scripts/generate-sri.js [script-name]
 * Example: node scripts/generate-sri.js askable-ws.js
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const SRI_FILE = path.join(__dirname, '..', 'public', 'sri-hashes.json');

/**
 * Generate SHA-384 hash of a file
 * @param {string} filePath - Path to the file
 * @returns {string} Base64-encoded SHA-384 hash
 */
function generateHash(filePath) {
  const fileContent = fs.readFileSync(filePath);
  const hash = crypto.createHash('sha384');
  hash.update(fileContent);
  return hash.digest('base64');
}

/**
 * Generate SRI hash string (format: sha384-<hash>)
 * @param {string} filePath - Path to the file
 * @returns {string} SRI hash string
 */
function generateSRIHash(filePath) {
  const hash = generateHash(filePath);
  return `sha384-${hash}`;
}

/**
 * Generate SRI hashes for all widget scripts or a specific script
 * @param {string[]} scriptNames - Array of script names to process (empty = all)
 */
function generateSRIHashes(scriptNames = []) {
  const widgetScripts = [
    'askable-ws.js',
    'askable.js',
    'askable-live.js',
    'askable-native.js',
    'widget.js',
  ];

  const scriptsToProcess = scriptNames.length > 0 
    ? scriptNames.filter(name => widgetScripts.includes(name))
    : widgetScripts;

  const hashes = {};

  // Load existing hashes if file exists
  if (fs.existsSync(SRI_FILE)) {
    try {
      const existing = JSON.parse(fs.readFileSync(SRI_FILE, 'utf8'));
      Object.assign(hashes, existing);
    } catch (error) {
      console.warn('⚠️  Could not read existing SRI hashes file, creating new one');
    }
  }

  let updated = false;

  for (const scriptName of scriptsToProcess) {
    const scriptPath = path.join(PUBLIC_DIR, scriptName);
    
    if (!fs.existsSync(scriptPath)) {
      console.warn(`⚠️  Script not found: ${scriptName}, skipping...`);
      continue;
    }

    try {
      const sriHash = generateSRIHash(scriptPath);
      const fileStats = fs.statSync(scriptPath);
      
      hashes[scriptName] = {
        hash: sriHash,
        algorithm: 'sha384',
        size: fileStats.size,
        lastModified: fileStats.mtime.toISOString(),
        generatedAt: new Date().toISOString(),
      };

      console.log(`✅ Generated SRI hash for ${scriptName}:`);
      console.log(`   Hash: ${sriHash}`);
      console.log(`   Size: ${fileStats.size} bytes`);
      console.log(`   Last Modified: ${fileStats.mtime.toISOString()}`);
      console.log('');
      
      updated = true;
    } catch (error) {
      console.error(`❌ Error processing ${scriptName}:`, error.message);
    }
  }

  if (updated) {
    // Write hashes to file
    fs.writeFileSync(SRI_FILE, JSON.stringify(hashes, null, 2), 'utf8');
    console.log(`✅ SRI hashes written to: ${SRI_FILE}`);
  } else {
    console.log('ℹ️  No hashes were updated');
  }

  return hashes;
}

// Main execution
if (require.main === module) {
  const scriptNames = process.argv.slice(2);
  const hashes = generateSRIHashes(scriptNames);
  
  // Print summary
  console.log('\n📋 Summary:');
  console.log(`   Total scripts with SRI hashes: ${Object.keys(hashes).length}`);
  Object.keys(hashes).forEach(name => {
    console.log(`   - ${name}: ${hashes[name].hash}`);
  });
}

module.exports = { generateSRIHash, generateSRIHashes };
