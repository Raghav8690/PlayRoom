// Single source for public site/ad configuration.
//
// Google AdSense: after AdSense approves this site, set ADSENSE_CLIENT_ID to
// the publisher ID (ca-pub-…) issued for this property. That activates the
// adsbygoogle.js loader in src/ads.ts. Also create the Funding Choices
// consent message in the AdSense console and paste its script URL here —
// Funding Choices is Google's certified CMP for EEA/UK personalised ads.
// Until both are filled in, no ad script loads and the built-in Consent
// Mode banner in src/ConsentBanner.tsx governs analytics/ad storage.
export const ADSENSE_CLIENT_ID = ''

export const FUNDING_CHOICES_SRC = ''

// General contact channel published on the Contact and Privacy pages.
// This is the same number already used for Fake Expert feedback.
export const CONTACT_WHATSAPP =
  'https://wa.me/918690616629?text=Hi%21%20I%20have%20a%20question%20about%20PlayRoom.'
export const FEEDBACK_WHATSAPP =
  'https://wa.me/918690616629?text=Hi%21%20I%20have%20feedback%20about%20Fake%20Expert.'
