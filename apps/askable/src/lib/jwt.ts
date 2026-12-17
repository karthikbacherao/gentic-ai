/**
 * JWT Token Utilities for WebSocket Authentication
 * 
 * Implements JWT-based authentication for WebSocket connections.
 * Tokens are generated during session creation and validated on WebSocket upgrade.
 */

import jwt from 'jsonwebtoken';

const JWT_ALGORITHM: jwt.Algorithm = 'HS256';
const DEFAULT_JWT_EXPIRATION = '1h'; // 1 hour, matches session TTL

function getJwtSecret(): string {
  const secret =
    process.env.JWT_SECRET?.trim() || process.env.WEBSOCKET_JWT_SECRET?.trim() || '';
  if (!secret) {
    throw new Error(
      'JWT_SECRET (or WEBSOCKET_JWT_SECRET) is required — refusing insecure default',
    );
  }
  return secret;
}

function getJwtExpiration(): string {
  return process.env.JWT_EXPIRATION || DEFAULT_JWT_EXPIRATION;
}

export interface WebSocketTokenPayload {
  sessionId: string;
  siteId: string;
  fingerprint: string; // Hashed fingerprint
  exp: number; // Expiration timestamp
  iat: number; // Issued at timestamp
}

/**
 * Generate JWT token for WebSocket authentication
 * 
 * @param sessionId - Session identifier
 * @param siteId - Site/agent identifier
 * @param fingerprint - Browser fingerprint (will be hashed)
 * @returns JWT token string
 */
export function generateWebSocketToken(
  sessionId: string,
  siteId: string,
  fingerprint: string
): string {
  // Hash fingerprint for security (simple hash, in production use crypto.createHash)
  const hashedFingerprint = Buffer.from(fingerprint).toString('base64').substring(0, 32);
  
  const payload: Omit<WebSocketTokenPayload, 'exp' | 'iat'> = {
    sessionId,
    siteId,
    fingerprint: hashedFingerprint,
  };

  const expiration = getJwtExpiration();
  const secret = getJwtSecret();
  const token = jwt.sign(payload, secret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: expiration as jwt.SignOptions['expiresIn'],
  });

  return token;
}

/**
 * Verify and decode JWT token
 * 
 * @param token - JWT token string
 * @returns Decoded token payload or null if invalid
 */
export function verifyWebSocketToken(token: string): WebSocketTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
    }) as WebSocketTokenPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      console.error('[JWT] Token verification failed:', error.message);
    } else if (error instanceof jwt.TokenExpiredError) {
      console.error('[JWT] Token expired:', error.message);
    } else if (error instanceof jwt.NotBeforeError) {
      console.error('[JWT] Token not active yet:', error.message);
    } else {
      console.error('[JWT] Unexpected error during token verification:', error);
    }
    return null;
  }
}

/**
 * Extract token from WebSocket URL query parameters or Authorization header
 * 
 * @param url - WebSocket URL or request URL
 * @param headers - Request headers (optional, for Authorization header)
 * @returns Token string or null
 */
export function extractTokenFromRequest(
  url: string | URL,
  headers?: Record<string, string | string[] | undefined>
): string | null {
  // Try query parameter first
  if (typeof url === 'string') {
    try {
      const urlObj = new URL(url, 'http://localhost');
      const token = urlObj.searchParams.get('token');
      if (token) {
        return token;
      }
    } catch (error) {
      // URL parsing failed, try string extraction
      const match = url.match(/[?&]token=([^&]+)/);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
    }
  } else {
    // URL object
    const token = url.searchParams.get('token');
    if (token) {
      return token;
    }
  }

  // Try Authorization header (Bearer token)
  if (headers) {
    const authHeader = headers['authorization'] || headers['Authorization'];
    if (authHeader) {
      const authValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;
      if (authValue && authValue.startsWith('Bearer ')) {
        return authValue.substring(7);
      }
    }
  }

  return null;
}
