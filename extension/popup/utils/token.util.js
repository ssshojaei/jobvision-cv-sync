/**
 * JobVision CV Sync Pro — Token Utilities
 */

/**
 * Strips whitespace, quotes, and Bearer prefix from a JWT token string.
 * @param {string} token 
 * @returns {string}
 */
export function cleanToken(token) {
  if (!token || typeof token !== 'string') return '';
  let cleaned = token.trim().replace(/^["']|["']$/g, '');
  if (cleaned.toLowerCase().startsWith('bearer ')) {
    cleaned = cleaned.substring(7).trim();
  }
  return cleaned;
}

/**
 * Checks if string is a reasonably valid JWT format.
 * @param {string} token 
 * @returns {boolean}
 */
export function isValidJwtFormat(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  return parts.length === 3 && parts[0].length > 10 && parts[1].length > 10;
}

/**
 * Parses payload from JWT without external dependencies.
 * @param {string} token 
 * @returns {object|null}
 */
export function decodeJwtPayload(token) {
  try {
    const cleaned = cleanToken(token);
    const parts = cleaned.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}
