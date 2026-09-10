import { siteConfig } from '../config/siteConfig';

/**
 * Privacy-Conscious Analytics Module
 * 
 * Rules:
 * 1. OFF by default until user explicitly consents via CookieConsentBanner AND valid domain/siteId is supplied.
 * 2. Strictly honors browser Do Not Track (DNT) headers.
 * 3. Zero PII: Never logs passwords, auth tokens, phone numbers, private chat messages, or form contents.
 * 4. Lightweight event tracking without invasive cross-site cookies.
 */

let consentGranted = false;

export function updateAnalyticsConsent(granted) {
  consentGranted = Boolean(granted);
}

export function isAnalyticsAllowed() {
  // 1. Must have explicit user consent
  if (!consentGranted) return false;

  // 2. Check browser Do Not Track
  if (typeof navigator !== 'undefined') {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1') {
      return false;
    }
  }

  // 3. Must have valid non-placeholder configuration
  const { domain, siteId, enabled } = siteConfig.analytics;
  if (!enabled || !domain || domain === 'YOUR_ANALYTICS_DOMAIN' || !siteId || siteId === 'YOUR_ANALYTICS_SITE_ID') {
    return false;
  }

  return true;
}

/**
 * Track route view without capturing query params that might contain tokens
 */
export function trackPageView(pathname = window.location.pathname) {
  if (!isAnalyticsAllowed()) {
    return;
  }

  // In production with Plausible / Umami:
  if (typeof window !== 'undefined' && window.plausible) {
    window.plausible('pageview', { u: pathname });
  }
}

/**
 * Track high-level conversion events (e.g. "rent_equipment_clicked")
 */
export function trackEvent(eventName, eventProps = {}) {
  if (!isAnalyticsAllowed()) {
    return;
  }

  // Sanitize eventProps to strip any accidental sensitive keys
  const sanitized = {};
  const forbiddenKeys = ['password', 'token', 'jwt', 'auth', 'phone', 'email', 'secret', 'otp'];

  for (const [key, val] of Object.entries(eventProps)) {
    if (!forbiddenKeys.some(f => key.toLowerCase().includes(f))) {
      sanitized[key] = typeof val === 'object' ? JSON.stringify(val) : val;
    }
  }

  if (typeof window !== 'undefined' && window.plausible) {
    window.plausible(eventName, { props: sanitized });
  }
}

export default {
  updateAnalyticsConsent,
  isAnalyticsAllowed,
  trackPageView,
  trackEvent,
};
