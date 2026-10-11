import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, Shield, Check, X, Settings2 } from 'lucide-react';
import { updateAnalyticsConsent } from '../../utils/analytics';

const CONSENT_STORAGE_KEY = 'agriconnect_cookie_consent';

function CookieConsentBannerComponent() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!saved) {
      // Small delay before showing banner for smooth visual entrance
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    } else {
      try {
        const parsed = JSON.parse(saved);
        updateAnalyticsConsent(Boolean(parsed.analytics));
      } catch {
        setVisible(true);
      }
    }

    const handleReset = () => {
      setVisible(true);
      setShowPreferences(true);
    };

    window.addEventListener('cookie_consent_reset', handleReset);
    return () => window.removeEventListener('cookie_consent_reset', handleReset);
  }, []);

  const saveConsent = (analyticsGranted) => {
    const consentRecord = {
      necessary: true,
      analytics: analyticsGranted,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consentRecord));
    updateAnalyticsConsent(analyticsGranted);
    window.dispatchEvent(new CustomEvent('cookie_consent_updated', { detail: consentRecord }));
    setVisible(false);
    setShowPreferences(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie preferences and consent"
      role="region"
      className="fixed bottom-3 left-3 right-3 sm:left-6 sm:right-auto sm:max-w-md z-50 bg-slate-900/95 backdrop-blur-md text-white p-5 rounded-card border border-slate-700 shadow-2xl shadow-black/40 text-xs animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-forest-800/30 border border-forest-600/30 flex items-center justify-center text-forest-400 shrink-0 mt-0.5">
          <Cookie className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-white tracking-wide">Cookie &amp; Privacy Preferences</h2>
          <p className="text-charcoal-400 mt-1.5 leading-relaxed">
            We use essential technical cookies to enable secure logins and equipment transactions. With your permission, we also use privacy-first analytics to improve platform performance. Read our{' '}
            <Link to="/privacy-policy" className="text-forest-400 font-semibold underline hover:text-forest-400">
              Privacy Policy
            </Link>.
          </p>

          {/* Preferences detail panel */}
          {showPreferences && (
            <div className="mt-4 pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <div>
                  <p className="font-bold text-white text-xs">Essential System Cookies</p>
                  <p className="text-[10px] text-charcoal-400">Required for authentication, security &amp; bookings.</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-950 text-forest-400 border border-emerald-800 rounded-md">
                  Always Active
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <div>
                  <p className="font-bold text-white text-xs">Privacy-First Analytics</p>
                  <p className="text-[10px] text-charcoal-400">Aggregated page views without personal identification or tracking across sites.</p>
                </div>
                <input
                  type="checkbox"
                  id="cookie-analytics-toggle"
                  checked={analyticsConsent}
                  onChange={(e) => setAnalyticsConsent(e.target.checked)}
                  className="w-4 h-4 rounded text-forest-600 focus:ring-forest-600 cursor-pointer accent-emerald-500"
                  aria-label="Allow privacy-first analytics cookies"
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {showPreferences ? (
              <>
                <button
                  type="button"
                  onClick={() => saveConsent(analyticsConsent)}
                  className="flex-1 py-2 px-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors text-center cursor-pointer shadow-md shadow-emerald-700/30"
                >
                  Save Choices
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreferences(false)}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-charcoal-400 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => saveConsent(true)}
                  className="flex-1 py-2 px-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors text-center cursor-pointer shadow-md shadow-emerald-700/30"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={() => saveConsent(false)}
                  className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 transition-colors text-center cursor-pointer"
                >
                  Necessary Only
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreferences(true)}
                  className="p-2 text-charcoal-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                  title="Customize Preferences"
                  aria-label="Customize Cookie Preferences"
                >
                  <Settings2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

const CookieConsentBanner = React.memo(CookieConsentBannerComponent);
export default CookieConsentBanner;
