/**
 * File Upload Security Validation & Memory Management Utilities
 * 
 * Rules:
 * 1. Enforce strict maximum file size to prevent browser OOM and payload exhaustion.
 * 2. Whitelist permitted MIME types and verify extension matching.
 * 3. Safely manage Object URLs (revoking previous allocations to prevent memory leaks).
 */

const DEFAULT_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DEFAULT_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

/**
 * Validate a candidate file before reading into memory or uploading.
 * @param {File} file - Browser File object
 * @param {Object} [options]
 * @param {number} [options.maxSizeBytes] - Max allowed file size in bytes
 * @param {string[]} [options.allowedMimeTypes] - Allowed MIME types
 * @param {string[]} [options.allowedExtensions] - Allowed extensions (including leading dot)
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateUploadFile(file, options = {}) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const maxSizeBytes = options.maxSizeBytes || DEFAULT_IMAGE_MAX_BYTES;
  const allowedMimeTypes = options.allowedMimeTypes || DEFAULT_IMAGE_MIME_TYPES;
  const allowedExtensions = options.allowedExtensions || DEFAULT_IMAGE_EXTENSIONS;

  // 1. File size check
  if (file.size > maxSizeBytes) {
    const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File size exceeds the ${maxMb}MB limit.` };
  }

  // 2. MIME type check
  if (file.type && !allowedMimeTypes.includes(file.type.toLowerCase())) {
    return { valid: false, error: `Unsupported file format (${file.type}). Allowed: JPG, PNG, WebP.` };
  }

  // 3. Extension consistency check
  const fileName = file.name || '';
  const lastDotIndex = fileName.lastIndexOf('.');
  if (lastDotIndex === -1) {
    return { valid: false, error: 'File must have a valid extension (.jpg, .png, .webp).' };
  }

  const ext = fileName.slice(lastDotIndex).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return { valid: false, error: `Disallowed extension (${ext}). Allowed: ${allowedExtensions.join(', ')}` };
  }

  return { valid: true };
}

/**
 * Revoke an Object URL safely to prevent browser memory leaks.
 * @param {string} [url] - Object URL to revoke
 */
export function revokeSafeObjectUrl(url) {
  if (url && typeof url === 'string' && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore if already revoked or invalid
    }
  }
}

/**
 * Generate a new Object URL while safely revoking the previous one.
 * @param {File|Blob} file
 * @param {string} [previousUrl]
 * @returns {string} New Object URL
 */
export function createSafeObjectUrl(file, previousUrl) {
  revokeSafeObjectUrl(previousUrl);
  if (!file) return null;
  try {
    return URL.createObjectURL(file);
  } catch {
    return null;
  }
}
