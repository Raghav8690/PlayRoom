import {useEffect, useState} from 'react'

export const CONSENT_STORAGE_KEY = 'playroom-consent-v1'
export const OPEN_CONSENT_EVENT = 'playroom:open-consent'

export interface ConsentChoices { analytics: boolean; ads: boolean }

const consentCss = `
.consent-banner{position:fixed;left:12px;right:12px;bottom:12px;z-index:9000;max-width:720px;margin:0 auto;box-sizing:border-box;background:#FFF9EC;border:2px solid #1F1B2E;border-radius:16px;box-shadow:0 12px 32px rgba(31,27,46,.28);padding:18px 20px;color:#1F1B2E;font-size:15px;line-height:1.5}
.consent-banner h2{margin:0 0 8px;font-size:18px}
.consent-banner p{margin:0 0 14px}
.consent-banner a{color:inherit;font-weight:700;text-underline-offset:3px}
.consent-options{display:grid;gap:8px;margin:0 0 14px}
.consent-options label{display:flex;gap:10px;align-items:flex-start;cursor:pointer}
.consent-options input{width:20px;height:20px;margin:2px 0 0;flex:none}
.consent-actions{display:flex;flex-wrap:wrap;gap:10px}
.consent-btn{appearance:none;border:2px solid #1F1B2E;border-radius:999px;background:#fff;color:#1F1B2E;font:inherit;font-weight:700;padding:9px 18px;min-height:44px;cursor:pointer}
.consent-btn-primary{background:#1F1B2E;color:#FFF9EC}
.consent-btn:hover{filter:brightness(1.12)}
`

export function readConsent(): (ConsentChoices & {ts:number}) | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.analytics !== 'boolean' || typeof parsed?.ads !== 'boolean') return null
    return {analytics:parsed.analytics, ads:parsed.ads, ts:parsed.ts || 0}
  } catch { return null }
}

// Pushes a Google Consent Mode v2 update. The matching defaults run inline
// in <head> before GTM/AdSense can load (see vite.config.ts).
export function applyConsent(choices: ConsentChoices) {
  const w = window as unknown as {dataLayer?: unknown[]; gtag?: (...args:unknown[])=>void}
  w.dataLayer = w.dataLayer || []
  const gtag = w.gtag || ((...args:unknown[])=>{w.dataLayer!.push(args)})
  const granted = (on:boolean)=>on ? 'granted' : 'denied'
  gtag('consent','update',{
    ad_storage: granted(choices.ads),
    analytics_storage: granted(choices.analytics),
    ad_user_data: granted(choices.ads),
    ad_personalization: granted(choices.ads),
  })
  window.dispatchEvent(new CustomEvent('playroom:consent',{detail:choices}))
}

export function ConsentBanner() {
  // Starts hidden so server-rendered pages (hub, info pages) hydrate without
  // a mismatch; the effect shows it only when no choice is stored yet.
  const [visible,setVisible] = useState(false)
  const [customising,setCustomising] = useState(false)
  const [analytics,setAnalytics] = useState(false)
  const [ads,setAds] = useState(false)

  useEffect(()=>{
    const saved = readConsent()
    if (saved) {
      applyConsent(saved)
      setAnalytics(saved.analytics)
      setAds(saved.ads)
    } else setVisible(true)
    const reopen = ()=>{
      const current = readConsent()
      setAnalytics(current?.analytics || false)
      setAds(current?.ads || false)
      setCustomising(true)
      setVisible(true)
    }
    window.addEventListener(OPEN_CONSENT_EVENT,reopen)
    return ()=>window.removeEventListener(OPEN_CONSENT_EVENT,reopen)
  },[])

  if (!visible) return null
  const save = (choices:ConsentChoices)=>{
    try { localStorage.setItem(CONSENT_STORAGE_KEY,JSON.stringify({...choices,ts:Date.now(),version:1})) } catch { /* In-memory choice still applies for this visit via applyConsent below. */ }
    applyConsent(choices)
    setVisible(false)
  }
  return <div className="consent-banner" role="dialog" aria-modal="false" aria-label="Cookie consent">
    <style>{consentCss}</style>
    <h2>Cookies on PlayRoom</h2>
    <p>We use cookies and similar storage to run the games, remember your scores and preferences, measure visits with Google Tag Manager, and — once enabled — show ads with Google AdSense. Choose “Accept all” for analytics and advertising cookies, “Reject non-essential” to keep only strictly-necessary storage, or customise below. Read our <a href="/privacy-policy/">Privacy Policy</a>.</p>
    {customising && <div className="consent-options">
      <label><input type="checkbox" checked disabled readOnly/>Strictly necessary — game progress, room access and security. Always on.</label>
      <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/>Analytics cookies — helps us understand which games are played.</label>
      <label><input type="checkbox" checked={ads} onChange={e=>setAds(e.target.checked)}/>Advertising cookies — personalised ads from Google AdSense and partners.</label>
    </div>}
    <div className="consent-actions">
      <button type="button" className="consent-btn consent-btn-primary" onClick={()=>save({analytics:true,ads:true})}>Accept all</button>
      <button type="button" className="consent-btn" onClick={()=>save({analytics:false,ads:false})}>Reject non-essential</button>
      {customising
        ? <button type="button" className="consent-btn" onClick={()=>save({analytics,ads})}>Save choices</button>
        : <button type="button" className="consent-btn" onClick={()=>setCustomising(true)}>Customise cookies</button>}
    </div>
  </div>
}
