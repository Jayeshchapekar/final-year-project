import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sanitizeUrl, safeStorage, maskSensitiveString } from '../../utils/security';
import { validateUploadFile, createSafeObjectUrl, revokeSafeObjectUrl } from '../../utils/fileValidation';

describe('Security Utilities - sanitizeUrl()', () => {
  it('allows safe HTTPS and HTTP URLs', () => {
    expect(sanitizeUrl('https://agriconnect.in/docs')).toBe('https://agriconnect.in/docs');
    expect(sanitizeUrl('http://localhost:8000/api/v1/health')).toBe('http://localhost:8000/api/v1/health');
    expect(sanitizeUrl('https://images.unsplash.com/photo-123?w=500')).toBe('https://images.unsplash.com/photo-123?w=500');
  });

  it('allows safe mailto: and tel: links', () => {
    expect(sanitizeUrl('mailto:support@agriconnect.in')).toBe('mailto:support@agriconnect.in');
    expect(sanitizeUrl('tel:+919876543210')).toBe('tel:+919876543210');
    expect(sanitizeUrl('tel:18003000-2434')).toBe('tel:18003000-2434');
  });

  it('allows safe relative paths and fragment hashes', () => {
    expect(sanitizeUrl('/marketplace')).toBe('/marketplace');
    expect(sanitizeUrl('/owner/equipment/12/availability')).toBe('/owner/equipment/12/availability');
    expect(sanitizeUrl('#main-content')).toBe('#main-content');
    expect(sanitizeUrl('./terms')).toBe('./terms');
  });

  it('neutralizes javascript: pseudo-protocol injections to #', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('#');
    expect(sanitizeUrl('javascript:alert(document.cookie)')).toBe('#');
    expect(sanitizeUrl('JAVASCRIPT:void(0)')).toBe('#');
    expect(sanitizeUrl('   javascript:console.log("pwned")  ')).toBe('#');
  });

  it('neutralizes data: and vbscript: URLs to #', () => {
    expect(sanitizeUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==')).toBe('#');
    expect(sanitizeUrl('vbscript:msgbox("xss")')).toBe('#');
    expect(sanitizeUrl('file:///etc/passwd')).toBe('#');
  });

  it('neutralizes protocol-relative // URLs', () => {
    expect(sanitizeUrl('//attacker.com/malicious')).toBe('#');
  });

  it('handles null, undefined, and empty values gracefully', () => {
    expect(sanitizeUrl('')).toBe('#');
    expect(sanitizeUrl(null)).toBe('#');
    expect(sanitizeUrl(undefined)).toBe('#');
    expect(sanitizeUrl('   ')).toBe('#');
    expect(sanitizeUrl(null, '/fallback')).toBe('/fallback');
  });
});

describe('Security Utilities - safeStorage', () => {
  beforeEach(() => {
    safeStorage.clear();
    localStorage.clear();
  });

  it('stores, retrieves, and removes items safely', () => {
    safeStorage.setItem('test_token', 'jwt.token.secret');
    expect(safeStorage.getItem('test_token')).toBe('jwt.token.secret');

    safeStorage.removeItem('test_token');
    expect(safeStorage.getItem('test_token')).toBeNull();
  });

  it('returns fallback value when key is absent', () => {
    expect(safeStorage.getItem('non_existent', 'default_val')).toBe('default_val');
  });

  it('handles thrown exceptions in storage without crashing', () => {
    const originalGet = localStorage.getItem;
    localStorage.getItem = vi.fn().mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    // Should not throw, returns fallback
    expect(() => safeStorage.getItem('denied_key', 'fallback_res')).not.toThrow();
    expect(safeStorage.getItem('denied_key', 'fallback_res')).toBe('fallback_res');

    localStorage.getItem = originalGet;
  });
});

describe('Security Utilities - maskSensitiveString()', () => {
  it('masks phone numbers keeping only last 4 digits visible', () => {
    expect(maskSensitiveString('9876543210', 4)).toBe('XXXXXX3210');
    expect(maskSensitiveString('+919876543210', 4)).toBe('XXXXXXXXX3210');
  });

  it('masks Aadhaar numbers correctly', () => {
    expect(maskSensitiveString('123456789012', 4)).toBe('XXXXXXXX9012');
  });

  it('returns empty string for null or empty input', () => {
    expect(maskSensitiveString('')).toBe('');
    expect(maskSensitiveString(null)).toBe('');
  });

  it('returns raw string if length is less than or equal to visible digits', () => {
    expect(maskSensitiveString('123', 4)).toBe('123');
  });
});

describe('File Validation Utilities - validateUploadFile()', () => {
  it('accepts valid JPEG, PNG, and WebP files under 5MB', () => {
    const validJpg = new File(['image bytes'], 'tractor.jpg', { type: 'image/jpeg' });
    const validPng = new File(['image bytes'], 'crop.png', { type: 'image/png' });
    const validWebp = new File(['image bytes'], 'fertilizer.webp', { type: 'image/webp' });

    expect(validateUploadFile(validJpg).valid).toBe(true);
    expect(validateUploadFile(validPng).valid).toBe(true);
    expect(validateUploadFile(validWebp).valid).toBe(true);
  });

  it('rejects oversized files exceeding maxSizeBytes', () => {
    // 6 MB file
    const largeContent = new Uint8Array(6 * 1024 * 1024);
    const oversizedFile = new File([largeContent], 'heavy.jpg', { type: 'image/jpeg' });

    const res = validateUploadFile(oversizedFile, { maxSizeBytes: 5 * 1024 * 1024 });
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/exceeds the 5MB limit/i);
  });

  it('rejects disallowed MIME types and extensions', () => {
    const exeFile = new File(['binary'], 'setup.exe', { type: 'application/x-msdownload' });
    const htmlFile = new File(['<h1>xss</h1>'], 'evil.html', { type: 'text/html' });
    const svgFile = new File(['<svg onload=alert(1)>'], 'vector.svg', { type: 'image/svg+xml' });

    expect(validateUploadFile(exeFile).valid).toBe(false);
    expect(validateUploadFile(htmlFile).valid).toBe(false);
    expect(validateUploadFile(svgFile).valid).toBe(false);
  });

  it('rejects files without extensions or invalid formats', () => {
    const noExt = new File(['raw'], 'noextension', { type: 'image/jpeg' });
    expect(validateUploadFile(noExt).valid).toBe(false);
  });

  it('handles null file gracefully', () => {
    expect(validateUploadFile(null).valid).toBe(false);
  });
});

describe('File Validation Utilities - Object URL lifecycle', () => {
  it('creates Object URL and revokes prior URL safely', () => {
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:http://localhost/new-mock-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const file = new File(['content'], 'test.png', { type: 'image/png' });
    const newUrl = createSafeObjectUrl(file, 'blob:http://localhost/old-mock-url');

    expect(revokeSpy).toHaveBeenCalledWith('blob:http://localhost/old-mock-url');
    expect(createSpy).toHaveBeenCalledWith(file);
    expect(newUrl).toBe('blob:http://localhost/new-mock-url');

    revokeSafeObjectUrl(newUrl);
    expect(revokeSpy).toHaveBeenCalledWith('blob:http://localhost/new-mock-url');

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });
});
