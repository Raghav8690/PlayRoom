import {ADSENSE_CLIENT_ID, FUNDING_CHOICES_SRC} from './site-config'

// Loads Google Funding Choices (when configured) and then AdSense, at most
// once per page. Both stay inert while their config values are empty, which
// is the state until AdSense approves this site. Consent Mode defaults are
// emitted inline in <head> (see vite.config.ts) before any tag loads, and
// ConsentBanner updates them from the visitor's stored choice.
export function loadAdSense() {
  if (typeof document === 'undefined') return
  if (FUNDING_CHOICES_SRC && !document.querySelector('script[data-funding-choices]')) {
    const fc = document.createElement('script')
    fc.async = true
    fc.dataset.fundingChoices = ''
    fc.src = FUNDING_CHOICES_SRC
    document.head.appendChild(fc)
  }
  if (!ADSENSE_CLIENT_ID || document.querySelector('script[data-adsense]')) return
  const ads = document.createElement('script')
  ads.async = true
  ads.crossOrigin = 'anonymous'
  ads.dataset.adsense = ''
  ads.src = `https://pagead2.googlesyndication.com/pagead2/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`
  document.head.appendChild(ads)
}
