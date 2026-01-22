/**
 * Subresource Integrity (SRI) Utilities
 * 
 * Provides utilities to retrieve SRI hashes for widget scripts
 * and generate script tags with integrity attributes.
 */

import fs from 'fs';
import path from 'path';

const SRI_FILE = path.join(process.cwd(), 'public', 'sri-hashes.json');

export interface SRIHashInfo {
  hash: string;
  algorithm: string;
  size: number;
  lastModified: string;
  generatedAt: string;
}

export interface SRIHashes {
  [scriptName: string]: SRIHashInfo;
}

/**
 * Load SRI hashes from JSON file
 * @returns SRI hashes object or null if file doesn't exist
 */
export function loadSRIHashes(): SRIHashes | null {
  try {
    if (!fs.existsSync(SRI_FILE)) {
      return null;
    }
    const content = fs.readFileSync(SRI_FILE, 'utf8');
    return JSON.parse(content) as SRIHashes;
  } catch (error) {
    console.error('[SRI] Error loading SRI hashes:', error);
    return null;
  }
}

/**
 * Get SRI hash for a specific script
 * @param scriptName - Name of the script (e.g., 'askable-ws.js')
 * @returns SRI hash string (format: sha384-<hash>) or null if not found
 */
export function getSRIHash(scriptName: string): string | null {
  const hashes = loadSRIHashes();
  if (!hashes || !hashes[scriptName]) {
    return null;
  }
  return hashes[scriptName].hash;
}

/**
 * Generate script tag with SRI integrity attribute
 * @param scriptSrc - Source URL of the script
 * @param scriptName - Name of the script file (e.g., 'askable-ws.js')
 * @param additionalAttributes - Additional attributes to include in script tag
 * @returns HTML script tag string with integrity attribute
 */
export function generateScriptTagWithSRI(
  scriptSrc: string,
  scriptName: string,
  additionalAttributes: Record<string, string> = {}
): string {
  const sriHash = getSRIHash(scriptName);
  
  if (!sriHash) {
    console.warn(`[SRI] No SRI hash found for ${scriptName}, generating script tag without integrity`);
    // Return script tag without integrity if hash not found
    const attrs = Object.entries(additionalAttributes)
      .map(([key, value]) => `${key}="${value}"`)
      .join(' ');
    return `<script src="${scriptSrc}"${attrs ? ' ' + attrs : ''}></script>`;
  }

  const attrs = Object.entries(additionalAttributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ');

  return `<script src="${scriptSrc}" integrity="${sriHash}" crossorigin="anonymous"${attrs ? ' ' + attrs : ''}></script>`;
}

/**
 * Get all available SRI hashes
 * @returns Object mapping script names to SRI hash info
 */
export function getAllSRIHashes(): SRIHashes {
  return loadSRIHashes() || {};
}
