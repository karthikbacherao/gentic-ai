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

  // Some scripts may be emitted into versioned folders rather than directly
  // under /public. Map those overrides here so the generator can find them.
  // NOTE: The keys are the script names as they will appear in sri-hashes.json.
  const SCRIPT_PATH_OVERRIDES = {
    // askable-ws widget now builds into /public/versions/dev/askable-ws.js
    'askable-ws.js': path.join(PUBLIC_DIR, 'versions', 'dev', 'askable-ws.js'),
  };

  const scriptsToProcess = scriptNames.length > 0 
    ? scriptNames.filter(name => widgetScripts.includes(name))
    : widgetScripts;

  // Track hashes by their target directory
  const hashesByDir = {};

  let updated = false;

  for (const scriptName of scriptsToProcess) {
    // Prefer an explicit override path for the script (e.g. versioned output),
    // but fall back to the legacy location directly under /public.
    const candidatePaths = [];

    if (SCRIPT_PATH_OVERRIDES[scriptName]) {
      candidatePaths.push(SCRIPT_PATH_OVERRIDES[scriptName]);
    }

    candidatePaths.push(path.join(PUBLIC_DIR, scriptName));

    const scriptPath = candidatePaths.find((p) => fs.existsSync(p));
    
    if (!scriptPath) {
      console.warn(`⚠️  Script not found: ${scriptName}, skipping...`);
      continue;
    }

    // Determine the directory where the script is located
    const scriptDir = path.dirname(scriptPath);
    const sriFileForDir = path.join(scriptDir, 'sri-hashes.json');

    // Initialize hashes object for this directory if needed
    if (!hashesByDir[scriptDir]) {
      hashesByDir[scriptDir] = {};
      
      // Load existing hashes from this directory if file exists
      if (fs.existsSync(sriFileForDir)) {
        try {
          const existing = JSON.parse(fs.readFileSync(sriFileForDir, 'utf8'));
          Object.assign(hashesByDir[scriptDir], existing);
        } catch (error) {
          console.warn(`⚠️  Could not read existing SRI hashes file at ${sriFileForDir}, creating new one`);
        }
      }
    }

    try {
      const sriHash = generateSRIHash(scriptPath);
      const fileStats = fs.statSync(scriptPath);
      
      hashesByDir[scriptDir][scriptName] = {
        hash: sriHash,
        algorithm: 'sha384',
        size: fileStats.size,
        lastModified: fileStats.mtime.toISOString(),
        generatedAt: new Date().toISOString(),
      };

      console.log(`✅ Generated SRI hash for ${scriptName}:`);
      console.log(`   Hash: ${sriHash}`);
      console.log(`   Size: ${fileStats.size} bytes`);
      console.log(`   Location: ${scriptPath}`);
      console.log(`   SRI file: ${sriFileForDir}`);
      console.log('');
      
      updated = true;
    } catch (error) {
      console.error(`❌ Error processing ${scriptName}:`, error.message);
    }
  }

  // Write hashes to their respective directories
  if (updated) {
    for (const [scriptDir, hashes] of Object.entries(hashesByDir)) {
      const sriFileForDir = path.join(scriptDir, 'sri-hashes.json');
      fs.writeFileSync(sriFileForDir, JSON.stringify(hashes, null, 2), 'utf8');
      console.log(`✅ SRI hashes written to: ${sriFileForDir}`);
    }
  } else {
    console.log('ℹ️  No hashes were updated');
  }

  // Return combined hashes for backward compatibility
  const allHashes = {};
  for (const hashes of Object.values(hashesByDir)) {
    Object.assign(allHashes, hashes);
  }

  return allHashes;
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
