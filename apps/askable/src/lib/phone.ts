/**
 * Phone Number Utilities
 * 
 * Handles phone number normalization and Redis lookups for Exotel phone number to agent ID mappings.
 * Exotel sends phone numbers with a leading 0 (e.g., 8197991999 -> 08197991999).
 */

import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('phone-utils');

/**
 * Normalize phone number for storage/lookup
 * Handles Exotel's leading 0 format (8197991999 -> 08197991999)
 * 
 * @param phoneNumber - Phone number in any format
 * @returns Normalized phone number (with leading 0 if it's a 10-digit number starting with non-zero)
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  if (!phoneNumber) return '';
  
  // Remove all non-digit characters
  const digits = phoneNumber.replace(/\D/g, '');
  
  // If it's a 10-digit number starting with a non-zero digit, add leading 0
  // This handles Exotel's format: 8197991999 -> 08197991999
  if (digits.length === 10 && digits[0] !== '0') {
    return `0${digits}`;
  }
  
  // If it's already 11 digits and starts with 0, return as is
  if (digits.length === 11 && digits[0] === '0') {
    return digits;
  }
  
  // For other formats (with country code, etc.), return digits as is
  return digits;
}

/**
 * Format phone number for outbound calls/APIs (Exotel, etc.) in E.164: +918197991999 or +19197609669.
 * Strips non-digits, then adds country code if missing.
 *
 * @param phoneNumber - Phone number in any format (e.g. "8197991999", "98197991999", "+91 81979 99199", "919761234567")
 * @returns E.164 string (e.g. "+918197991999", "+19197609669") or empty string if invalid
 */
export function formatPhoneToE164(phoneNumber: string): string {
  if (!phoneNumber || typeof phoneNumber !== 'string') return '';
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length < 10) return '';

  // Already has country code: 12 digits starting with 91 (India)
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  // 11 digits starting with 1 (US/NA)
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }
  // 10 digits: assume India (+91) if first digit is 6–9, else US (+1)
  if (digits.length === 10) {
    const first = digits[0];
    if (first >= '6' && first <= '9') return `+91${digits}`;
    if (first >= '2' && first <= '9') return `+1${digits}`;
    return `+91${digits}`;
  }
  // 11 digits starting with 0 (Indian national: 0 + 10 digits) -> +91 + 10 digits
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  // Fallback: prefix + and use as-is (e.g. other country codes)
  return `+${digits}`;
}

/**
 * Get all possible phone number variations for lookup
 * Exotel may send phone numbers in different formats, so we check multiple variations
 * 
 * @param phoneNumber - Phone number in any format
 * @returns Array of normalized phone number variations to check
 */
export function getPhoneNumberVariations(phoneNumber: string): string[] {
  if (!phoneNumber) return [];
  
  const digits = phoneNumber.replace(/\D/g, '');
  const variations: string[] = [];
  
  // Original normalized format (with leading 0 if 10 digits)
  const normalized = normalizePhoneNumber(phoneNumber);
  if (normalized) {
    variations.push(normalized);
  }
  
  // Without leading 0 (if it has one)
  if (normalized.startsWith('0') && normalized.length === 11) {
    variations.push(normalized.substring(1));
  }
  
  // With leading 0 (if it doesn't have one and is 10 digits)
  if (!normalized.startsWith('0') && normalized.length === 10) {
    variations.push(`0${normalized}`);
  }

  // Indian mobile: same subscriber as +91xxxxxxxxxx, 0xxxxxxxxxx (national trunk), and 10-digit local.
  // Exotel inbound "From" is often national (leading 0); customer-call / APIs often use E.164 (+91).
  // Redis may be keyed by either — include all so lookup matches regardless of which format was stored.
  let local10: string | null = null;
  if (digits.length === 12 && digits.startsWith('91')) {
    local10 = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    local10 = digits.slice(1);
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    local10 = digits;
  }
  if (local10 && local10.length === 10 && /^[6-9]/.test(local10)) {
    variations.push(local10);
    variations.push(`0${local10}`);
    variations.push(`91${local10}`);
  }
  
  // Remove duplicates
  return Array.from(new Set(variations));
}

/**
 * Store phone number to agent ID mapping in Redis
 *
 * Writes one key per entry in {@link getPhoneNumberVariations} so direct key reads and deletes
 * stay consistent with how Exotel may represent the same subscriber (+91, 0…, 10-digit).
 * Lookup would still work with a single key; multi-key is optional redundancy.
 *
 * @param phoneNumber - Phone number (any supported format)
 * @param agentId - Agent ID to associate with the phone number
 * @returns Promise that resolves when stored
 */
export async function storePhoneNumberMapping(
  phoneNumber: string,
  agentId: string
): Promise<void> {
  try {
    if (!agentId || !agentId.trim()) {
      throw new Error('Agent ID is required');
    }

    const variations = getPhoneNumberVariations(phoneNumber);
    if (!variations.length) {
      throw new Error('Invalid phone number');
    }

    const value = agentId.trim();
    const keys = variations.map((v) => `exotel:phone:agent:${v}`);

    await Promise.all(keys.map((key) => redis.set(key, value)));

    logger.info('Phone number mapping stored', {
      phoneNumber: variations[0],
      variationCount: variations.length,
      agentId: value,
      keys,
    });
  } catch (error) {
    logger.error('Error storing phone number mapping', {
      error: error instanceof Error ? error.message : String(error),
      phoneNumber,
      agentId,
    });
    throw error;
  }
}

/**
 * Get agent ID from phone number lookup in Redis (Exotel mapping is not stored in Postgres).
 * Checks multiple normalizations for format differences.
 */
export async function getAgentIdFromPhoneNumber(
  phoneNumber: string
): Promise<string | null> {
  try {
    if (!phoneNumber) {
      return null;
    }
    
    // Get all variations to check
    const variations = getPhoneNumberVariations(phoneNumber);
    
    // Try each variation
    for (const variation of variations) {
      const key = `exotel:phone:agent:${variation}`;
      const agentId = await redis.get<string>(key);
      
      if (agentId) {
        logger.info('Agent ID found for phone number', {
          phoneNumber: variation,
          agentId,
          key,
        });
        return agentId;
      }
    }
    
    logger.debug('No agent ID found for phone number', {
      phoneNumber,
      variations,
    });
    
    return null;
  } catch (error) {
    logger.error('Error looking up agent ID from phone number', {
      error: error instanceof Error ? error.message : String(error),
      phoneNumber,
    });
    // Fail open - return null instead of throwing
    return null;
  }
}

/**
 * Delete phone number to agent ID mapping from Redis
 *
 * Removes keys for every {@link getPhoneNumberVariations} entry so deletion works whether the
 * mapping was stored from E.164, national (0…), or 10-digit local — and matches multi-key store.
 *
 * @param phoneNumber - Phone number (any supported format)
 * @returns Promise that resolves when deleted
 */
export async function deletePhoneNumberMapping(
  phoneNumber: string
): Promise<void> {
  try {
    const variations = getPhoneNumberVariations(phoneNumber);
    if (!variations.length) {
      throw new Error('Invalid phone number');
    }

    const keys = variations.map((v) => `exotel:phone:agent:${v}`);
    await redis.del(...keys);

    logger.info('Phone number mapping deleted', {
      phoneNumber: variations[0],
      keys,
    });
  } catch (error) {
    logger.error('Error deleting phone number mapping', {
      error: error instanceof Error ? error.message : String(error),
      phoneNumber,
    });
    throw error;
  }
}

/**
 * List all phone number mappings (for admin/debugging)
 * Note: This scans all keys with the pattern, use sparingly
 * 
 * @returns Array of { phoneNumber, agentId } mappings
 */
export async function listPhoneNumberMappings(): Promise<
  Array<{ phoneNumber: string; agentId: string }>
> {
  try {
    // Use SCAN to find all keys matching the pattern
    const pattern = 'exotel:phone:agent:*';
    const mappings: Array<{ phoneNumber: string; agentId: string }> = [];
    
    // Note: Upstash Redis may have limitations on SCAN
    // For now, we'll use a simple approach - in production you might want to use a different pattern
    // This is a simplified version - you may need to adjust based on your Redis setup
    
    // Since Upstash Redis doesn't support SCAN directly in the same way,
    // we'll need to maintain a separate index or use a different approach
    // For now, this function is a placeholder
    
    logger.warn('listPhoneNumberMappings not fully implemented - Redis SCAN limitations');
    
    return mappings;
  } catch (error) {
    logger.error('Error listing phone number mappings', {
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

/**
 * Call Summary Interface
 */
export interface CallSummary {
  sessionId: string;
  phoneNumber: string; // From phone number (caller)
  toPhoneNumber?: string; // To phone number (called number) - optional
  summary: string;
  callDuration?: number;
  timestamp: number;
  agentId?: string;
}

/**
 * Store call summary in Redis
 * 
 * @param sessionId - Session ID of the call
 * @param phoneNumber - Phone number (From - will be normalized)
 * @param summary - Call summary text
 * @param callDuration - Call duration in milliseconds (optional)
 * @param agentId - Agent ID used for the call (optional)
 * @param toPhoneNumber - To phone number (called number - optional, will be normalized)
 * @returns Promise that resolves when stored
 */
export async function storeCallSummary(
  sessionId: string,
  phoneNumber: string,
  summary: string,
  callDuration?: number,
  agentId?: string,
  toPhoneNumber?: string
): Promise<void> {
  try {
    const normalized = normalizePhoneNumber(phoneNumber);
    if (!normalized) {
      throw new Error('Invalid phone number');
    }
    
    if (!sessionId || !sessionId.trim()) {
      throw new Error('Session ID is required');
    }
    
    if (!summary || !summary.trim()) {
      throw new Error('Summary is required');
    }
    
    const normalizedTo = toPhoneNumber ? normalizePhoneNumber(toPhoneNumber) : undefined;
    
    const callSummary: CallSummary = {
      sessionId: sessionId.trim(),
      phoneNumber: normalized,
      toPhoneNumber: normalizedTo,
      summary: summary.trim(),
      callDuration,
      timestamp: Date.now(),
      agentId: agentId?.trim(),
    };
    
    // Store with session ID as primary key
    const sessionKey = `exotel:call:summary:${sessionId}`;
    await redis.set(sessionKey, JSON.stringify(callSummary), { ex: 86400 * 7 }); // 7 days expiry
    
    // Also store with phone number for lookup
    const phoneKey = `exotel:call:summary:phone:${normalized}:${sessionId}`;
    await redis.set(phoneKey, JSON.stringify(callSummary), { ex: 86400 * 7 }); // 7 days expiry
    
    logger.info('Call summary stored', {
      sessionId,
      phoneNumber: normalized,
      summaryLength: summary.length,
      callDuration,
      agentId,
    });
  } catch (error) {
    logger.error('Error storing call summary', {
      error: error instanceof Error ? error.message : String(error),
      sessionId,
      phoneNumber,
    });
    throw error;
  }
}

/**
 * Get call summary by session ID
 * 
 * @param sessionId - Session ID of the call
 * @returns Call summary if found, null otherwise
 */
export async function getCallSummaryBySessionId(
  sessionId: string
): Promise<CallSummary | null> {
  try {
    if (!sessionId) {
      return null;
    }
    
    const sessionKey = `exotel:call:summary:${sessionId}`;
    const summary = await redis.get<string>(sessionKey);
    
    if (summary) {
      return JSON.parse(summary) as CallSummary;
    }
    
    return null;
  } catch (error) {
    logger.error('Error getting call summary by session ID', {
      error: error instanceof Error ? error.message : String(error),
      sessionId,
    });
    return null;
  }
}

/**
 * Get call summaries by phone number
 * 
 * @param phoneNumber - Phone number (will be normalized)
 * @param limit - Maximum number of summaries to return (default: 10)
 * @returns Array of call summaries
 */
export async function getCallSummariesByPhoneNumber(
  phoneNumber: string,
  limit: number = 10
): Promise<CallSummary[]> {
  try {
    const normalized = normalizePhoneNumber(phoneNumber);
    if (!normalized) {
      return [];
    }
    
    // Note: Upstash Redis doesn't support SCAN directly
    // For now, we'll need to maintain a separate index or use a different approach
    // This is a simplified version - in production you might want to use a sorted set
    // with timestamps as scores for efficient retrieval
    
    logger.warn('getCallSummariesByPhoneNumber not fully implemented - Redis SCAN limitations');
    
    // Placeholder - would need to implement proper key scanning or indexing
    return [];
  } catch (error) {
    logger.error('Error getting call summaries by phone number', {
      error: error instanceof Error ? error.message : String(error),
      phoneNumber,
    });
    return [];
  }
}

/**
 * Store call SID to phone number mapping in Redis
 * This allows lookup of phone number from call SID for call summaries
 * 
 * @param callSid - Exotel call SID
 * @param phoneNumber - Phone number (will be normalized)
 * @returns Promise that resolves when stored
 */
export async function storeCallSidToPhoneMapping(
  callSid: string,
  phoneNumber: string
): Promise<void> {
  try {
    if (!callSid || !callSid.trim()) {
      throw new Error('Call SID is required');
    }
    
    const normalized = normalizePhoneNumber(phoneNumber);
    if (!normalized) {
      throw new Error('Invalid phone number');
    }
    
    const key = `exotel:call:phone:${callSid}`;
    
    // Store with 1 hour expiry (calls typically don't last longer)
    await redis.set(key, normalized, { ex: 3600 });
    
    logger.info('Call SID to phone mapping stored', {
      callSid,
      phoneNumber: normalized,
      key,
    });
  } catch (error) {
    logger.error('Error storing call SID to phone mapping', {
      error: error instanceof Error ? error.message : String(error),
      callSid,
      phoneNumber,
    });
    throw error;
  }
}

/**
 * Get phone number from call SID lookup in Redis
 * 
 * @param callSid - Exotel call SID
 * @returns Phone number if found, null otherwise
 */
export async function getPhoneNumberFromCallSid(
  callSid: string
): Promise<string | null> {
  try {
    if (!callSid || !callSid.trim()) {
      return null;
    }
    
    const key = `exotel:call:phone:${callSid}`;
    const phoneNumber = await redis.get<string>(key);
    
    if (phoneNumber) {
      logger.info('Phone number found for call SID', {
        callSid,
        phoneNumber,
        key,
      });
      return phoneNumber;
    }
    
    logger.debug('No phone number found for call SID', {
      callSid,
      key,
    });
    
    return null;
  } catch (error) {
    logger.error('Error looking up phone number from call SID', {
      error: error instanceof Error ? error.message : String(error),
      callSid,
    });
    // Fail open - return null instead of throwing
    return null;
  }
}
