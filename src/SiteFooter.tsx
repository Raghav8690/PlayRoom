import {OPEN_CONSENT_EVENT} from './ConsentBanner'

const footerCss = `
.site-footer{margin-top:auto;padding:28px 18px 36px;text-align:center;color:#4a4358;font-size:14px;line-height:1.6}
.site-footer nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;margin-bottom:8px}
.site-footer a,.site-footer button{color:inherit;font:inherit;font-weight:700;text-underline-offset:3px;background:none;border:0;padding:4px 2px;cursor:pointer;text-decoration:underline}
.site-footer p{margin:0}
`

export function SiteFooter() {
  return <footer className="site-footer">
    <style>{footerCss}</style>
    <nav aria-label="Site">
      <a href="/about/">About Us</a>
      <a href="/contact/">Contact Us</a>
      <a href="/privacy-policy/">Privacy Policy</a>
      <a href="/terms/">Terms &amp; Conditions</a>
      <button type="button" onClick={()=>window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>Cookie settings</button>
    </nav>
    <p>© {new Date().getFullYear()} PlayRoom Gaming World. Free browser games — no download, no account.</p>
  </footer>
}
