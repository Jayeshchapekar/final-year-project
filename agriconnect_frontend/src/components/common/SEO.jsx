import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';

/**
 * Lightweight, dependency-free dynamic SEO component
 * Updates document.title and standard Open Graph / Twitter meta tags
 */
export default function SEO({
  title,
  description = 'On-demand farm equipment rental, certified agri-inputs marketplace, live APMC Mandi rates, and localized crop weather advisory for Indian farmers.',
  canonicalPath,
  ogImage = '/og-image.png',
  noindex = false,
}) {
  const location = useLocation();

  useEffect(() => {
    // 1. Title
    const fullTitle = title
      ? `${title} | AgriConnect`
      : 'AgriConnect | Smart Agricultural Equipment Sharing & Agri-Marketplace';
    document.title = fullTitle;

    // Helper to update or create meta tags
    const setMetaTag = (attribute, name, content) => {
      if (!content) return;
      let element = document.querySelector(`meta[${attribute}="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 2. Standard Meta
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    // 3. Open Graph
    const canonicalUrl = `${siteConfig.productionDomain}${canonicalPath || location.pathname}`;
    const fullOgImage = ogImage.startsWith('http') ? ogImage : `${siteConfig.productionDomain}${ogImage}`;

    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:site_name', 'AgriConnect');
    setMetaTag('property', 'og:image', fullOgImage);

    // 4. Twitter Card
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', fullOgImage);

    // 5. Canonical Link
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
  }, [title, description, canonicalPath, ogImage, noindex, location.pathname]);

  return null;
}
