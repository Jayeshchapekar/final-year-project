/**
 * AgriConnect Platform Site Configuration & Legal Placeholders
 * 
 * IMPORTANT: Replace these placeholders with your verified legal and business details
 * prior to commercial production deployment.
 */

export const siteConfig = {
  // Legal & Corporate Information
  companyLegalName: 'YOUR_COMPANY_LEGAL_NAME',
  registeredAddress: 'YOUR_REGISTERED_BUSINESS_ADDRESS',
  governingLaw: 'YOUR_GOVERNING_LAW',
  grievanceOfficer: 'YOUR_GRIEVANCE_OFFICER',
  
  // Communication & Support Channels
  supportEmail: 'YOUR_SUPPORT_EMAIL',
  privacyEmail: 'YOUR_PRIVACY_EMAIL',
  helplineNumber: 'YOUR_HELPLINE_NUMBER',
  
  // Canonical URLs & Domains
  productionDomain: import.meta.env.VITE_SITE_URL || 'https://YOUR_PRODUCTION_DOMAIN',
  
  // Social Media Channels (Placeholders)
  socialLinks: {
    twitter: 'https://twitter.com/YOUR_TWITTER_HANDLE',
    linkedin: 'https://linkedin.com/company/YOUR_COMPANY_PAGE',
    facebook: 'https://facebook.com/YOUR_FACEBOOK_PAGE',
    youtube: 'https://youtube.com/@YOUR_YOUTUBE_CHANNEL',
  },

  // Privacy-Conscious Analytics (Disabled by default until valid config is provided)
  analytics: {
    domain: import.meta.env.VITE_ANALYTICS_DOMAIN || 'YOUR_ANALYTICS_DOMAIN',
    siteId: import.meta.env.VITE_ANALYTICS_SITE_ID || 'YOUR_ANALYTICS_SITE_ID',
    enabled: Boolean(
      import.meta.env.VITE_ANALYTICS_DOMAIN &&
      import.meta.env.VITE_ANALYTICS_DOMAIN !== 'YOUR_ANALYTICS_DOMAIN'
    ),
  },

  // Disclaimer notice required for informational policy templates
  legalDisclaimer:
    'Disclaimer: This policy template is provided for general informational purposes only. It does not constitute legal advice and must be formally reviewed and ratified by qualified legal counsel before production use.',
};

export default siteConfig;
