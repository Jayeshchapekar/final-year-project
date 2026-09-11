/**
 * AgriConnect Client-Side Security Utilities
 * 
 * Guidelines:
 * 1. React naturally escapes JSX text nodes, preventing XSS in content rendering.
 *    DOMPurify is reserved only if dangerouslySetInnerHTML is ever introduced in the future.
 * 2. Dynamic anchor URLs (<a href="...">) must be strictly allow-listed to prevent
 *    javascript: and other malicious script execution.
 * 3. Reverse tabnabbing is prevented by enforcing rel="noopener noreferrer" on target="_blank".
 * 4. LocalStorage access is wrapped to prevent white-screen crashes in restricted browsing contexts.
 */

// In-memory storage fallback for private/sandboxed environments
const memoryStorage = new Map();

/**
 * Resilient storage wrapper around window.localStorage with in-memory fallback.
 * Prevents unhandled DOMException / SecurityError in restricted environments
 * (e.g. private browsing in Safari/Firefox, sandboxed iframes, disabled cookies).
 */
export const safeStorage = {
  getItem: (key, fallback = null) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = window.localStorage.getItem(key);
        return item !== null ? item : fallback;
      }
    } catch {
      // Storage unavailable or disabled
    }
    return memoryStorage.has(key) ? memoryStorage.get(key) : fallback;
  },

  setItem: (key, value) => {
    const strVal = String(value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, strVal);
        return true;
      }
    } catch {
      // Fallback to memory
    }
    memoryStorage.set(key, strVal);
    return true;
  },

  removeItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Fallback to memory
    }
    memoryStorage.delete(key);
    return true;
  },

  clear: () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }
    } catch {
      // Fallback to memory
    }
    memoryStorage.clear();
    return true;
  },
};

/**
 * Strict allow-list URL sanitizer for dynamic links.
 * 
 * Only allows:
 * - https://
 * - http://
 * - mailto:
 * - tel:
 * - Relative paths starting with '/' or '#' or './' (with no protocol colon before slash)
 * 
 * Everything else (including javascript:, data:, vbscript:, file:) is neutralized to '#'.
 * 
 * @param {string} url - The candidate URL
 * @param {string} [fallback='#'] - Fallback URL if invalid
 * @returns {string} Safe sanitized URL
 */
export function sanitizeUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') {
    return fallback;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return fallback;
  }

  // Safe relative paths: /path, #hash, ./path
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('./')) {
    // Disallow protocol-relative URLs like '//evil.com' which load external schemes
    if (trimmed.startsWith('//')) {
      return fallback;
    }
    return trimmed;
  }

  // Check for safe protocol prefixes
  const lower = trimmed.toLowerCase();
  const allowedProtocols = ['https:', 'http:', 'mailto:', 'tel:'];

  try {
    // Attempt standard URL parsing
    const parsed = new URL(trimmed, window.location?.origin || 'http://localhost');
    if (allowedProtocols.includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    // For non-standard formats (e.g. mailto: without slashes, or tel:+91...), test protocol directly
    for (const proto of allowedProtocols) {
      if (lower.startsWith(proto)) {
        // Ensure no control characters or script injections
        if (!/[\u0000-\u001F\u007F-\u009F]/.test(trimmed)) {
          return trimmed;
        }
      }
    }
  }

  return fallback;
}

/**
 * Mask sensitive PII string (e.g. phone number or Aadhaar) displaying only last digits.
 * @param {string} str - Raw input
 * @param {number} [visibleDigits=4] - Number of trailing characters to keep visible
 * @param {string} [maskChar='X'] - Mask replacement character
 * @returns {string}
 */
export function maskSensitiveString(str, visibleDigits = 4, maskChar = 'X') {
  if (!str || typeof str !== 'string') return '';
  const clean = str.trim();
  if (clean.length <= visibleDigits) return clean;
  const maskedSection = maskChar.repeat(clean.length - visibleDigits);
  const visibleSection = clean.slice(-visibleDigits);
  return `${maskedSection}${visibleSection}`;
}
