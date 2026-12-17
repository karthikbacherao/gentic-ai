/**
 * JWT Token Utilities for WebSocket Authentication (CommonJS version)
 * 
 * Implements JWT-based authentication for WebSocket connections.
 * Tokens are generated during session creation and validated on WebSocket upgrade.
 */

const jwt = require('jsonwebtoken');

const JWT_ALGORITHM = 'HS256';
const JWT_EXPIRATION = '1h'; // 1 hour, matches session TTL

function getJwtSecret() {
  const secret =
    (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) ||
    (process.env.WEBSOCKET_JWT_SECRET && process.env.WEBSOCKET_JWT_SECRET.trim()) ||
    '';
  if (!secret) {
    throw new Error(
      'JWT_SECRET (or WEBSOCKET_JWT_SECRET) is required — refusing insecure default',
    );
  }
  return secret;
}

/**
 * Generate JWT token for WebSocket authentication
 * 
 * @param {string} sessionId - Session identifier
 * @param {string} siteId - Site/agent identifier
 * @param {string} fingerprint - Browser fingerprint (will be hashed)
 * @returns {string} JWT token string
 */
function generateWebSocketToken(sessionId, siteId, fingerprint) {
  // Hash fingerprint for security (simple hash, in production use crypto.createHash)
  const hashedFingerprint = Buffer.from(fingerprint).toString('base64').substring(0, 32);
  
  const payload = {
    sessionId,
    siteId,
    fingerprint: hashedFingerprint,
  };

  const token = jwt.sign(payload, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    expiresIn: JWT_EXPIRATION,
  });

  return token;
}

/**
 * Verify and decode JWT token
 * 
 * @param {string} token - JWT token string
 * @returns {object|null} Decoded token payload or null if invalid
 */
function verifyWebSocketToken(token) {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
    });

    return decoded;
  } catch (error) {
    if (error instanceof Error && error.message.includes('JWT_SECRET')) {
      throw error;
    }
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
 * @param {string|URL} url - WebSocket URL or request URL
 * @param {object} headers - Request headers (optional, for Authorization header)
 * @returns {string|null} Token string or null
 */
function extractTokenFromRequest(url, headers) {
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

module.exports = {
  generateWebSocketToken,
  verifyWebSocketToken,
  extractTokenFromRequest,
};
