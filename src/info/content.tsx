import {useEffect} from 'react'
import {SiteFooter} from '../SiteFooter'
import {SiteServices} from '../SiteServices'
import {dismissBootLoader} from '../loader/PlayRoomLoader'
import {CONTACT_WHATSAPP, FEEDBACK_WHATSAPP} from '../site-config'

const infoCss = `
.info-page{max-width:760px;margin:0 auto;padding:36px 18px 8px;line-height:1.65;font-size:16px;font-family:'Nunito Variable',system-ui,sans-serif}
.info-page h1{font-family:'Archivo Black',system-ui,sans-serif;font-weight:400;font-size:clamp(2rem,6vw,3rem);line-height:1.15;margin:0 0 10px}
.info-page h2{font-family:'Archivo Black',system-ui,sans-serif;font-weight:400}
.info-page h2{font-size:1.3rem;margin:30px 0 8px}
.info-page p,.info-page li{margin:0 0 10px}
.info-page ul{margin:0 0 10px;padding-left:22px}
.info-page a{color:inherit;font-weight:700;text-underline-offset:3px}
.info-updated{opacity:.72;margin:0 0 18px}
`

function PrivacyPolicy() {
  return <article>
    <h1>Privacy Policy</h1>
    <p className="info-updated">Last updated: 28 December 2026</p>
    <p>PlayRoom Gaming World (“PlayRoom”, “we”) operates free browser games at playroom.gamingworld.workers.dev. This policy explains what information is used by the games, what our service providers collect, and the choices you have. By playing, you accept this policy.</p>
    <h2>Information stored on your device</h2>
    <p>Your browser’s local and session storage keeps game progress and preferences on your device, including scores, unlocked levels, chosen names and avatars, sound and caption settings, saved room identities, and your cookie choice. This storage is not an account: clearing browser storage removes it, and the games still work without it.</p>
    <h2>Multiplayer room information</h2>
    <p>In Fake Expert private rooms, information you enter — such as a nickname, emoji, clue, chat message, drawing, vote and score — is sent through our server to the other players in your room so the game can be played. Room codes act as access links. Please do not share personal information about yourself or anyone else in a room.</p>
    <h2>Analytics and hosting information</h2>
    <p>We use Google Tag Manager to manage measurement tags, including Google Analytics when configured there. These providers may receive your IP address, device and browser details, pages visited and approximate interaction data. Cloudflare hosts the site and provides privacy-focused web analytics and security logs, which may include IP address, user agent, timestamps and request data.</p>
    <h2>Advertising and cookies</h2>
    <p>PlayRoom is supported by advertising served by Google AdSense. When ads are enabled, Google and its advertising partners may set cookies and similar identifiers, and may collect information such as your IP address, device and browser details, visits to this and other websites, and ad interactions, in order to serve, measure and personalise ads. Personalised advertising is only used with your consent where required, managed through the cookie banner described below.</p>
    <ul>
      <li><b>Strictly necessary</b> storage keeps games running, remembers progress and room access, and stores your consent choice. It is always on.</li>
      <li><b>Analytics</b> storage measures visits and helps us improve the games. It runs only if you accept it.</li>
      <li><b>Advertising</b> storage is used by Google AdSense and partners for personalised ads and ad measurement. It runs only if you accept it.</li>
    </ul>
    <h2>Your choices</h2>
    <p>You can change or withdraw your analytics and advertising choices at any time with the <b>Cookie settings</b> button in the footer of every page. You can also clear cookies and site storage in your browser. To opt out of personalised Google advertising, visit <a href="https://www.google.com/settings/ads" rel="noopener noreferrer">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer">aboutads.info</a>. We respect browser “Do Not Track” signals as a preference where technically supported, although they do not by themselves control third-party advertising cookies.</p>
    <h2>How we share information</h2>
    <p>Room content is shared with the other players in that room. Service providers — including Google and Cloudflare — process data on our behalf to host the site, measure visits and serve ads. We may disclose information where required by law or to protect the safety and integrity of the games. We do not sell personal information.</p>
    <h2>Children</h2>
    <p>PlayRoom is a general-audience service and is not directed at children under 13. We do not knowingly collect personal information from children under 13; if you believe a child has provided information through a room, contact us and we will remove it.</p>
    <h2>Retention and security</h2>
    <p>Data stored on your device stays until you clear it. Room data is kept only as long as needed to run the room and your session. Connections use HTTPS/WSS encryption where available, but no internet transmission or storage system is completely secure.</p>
    <h2>Changes and contact</h2>
    <p>If this policy changes, we will post the updated version here with a new date. Questions or privacy requests: <a href={CONTACT_WHATSAPP} rel="noopener noreferrer">message us on WhatsApp</a>.</p>
  </article>
}

function Terms() {
  return <article>
    <h1>Terms &amp; Conditions</h1>
    <p className="info-updated">Last updated: 28 December 2026</p>
    <p>These terms govern your use of PlayRoom Gaming World and its games. By opening or playing any game you accept these terms. If you do not agree, please do not use the service.</p>
    <h2>Accounts and private rooms</h2>
    <p>PlayRoom has no registration or passwords. Fake Expert private-room codes and invite links are access credentials: keep them private, and you are responsible for activity in rooms you create or join from your device. Anyone with a room link may be able to join that room.</p>
    <h2>Player conduct</h2>
    <p>Nicknames, clues, chat messages and drawings may be visible to other players. You agree not to post personal information about yourself or others, and not to use the games for harassment, hateful or sexual content, spam, cheating, impersonation, illegal activity, or attempts to disrupt the service or exploit bugs. We may disconnect rooms, remove content, or restrict access where these terms are broken.</p>
    <h2>Scores and progress</h2>
    <p>Scores, saved progress and challenge targets are stored on your device for fun and friendly comparison. They have no monetary value, shared challenge scores are unverified, and clearing browser storage may lose saved progress.</p>
    <h2>Content and intellectual property</h2>
    <p>PlayRoom’s games, names, artwork and software belong to us or our licensors. Content you submit in a room remains yours, but you allow us to display and transmit it to the players in that room as needed to operate the game.</p>
    <h2>Advertising</h2>
    <p>PlayRoom is free and supported by advertising from Google AdSense and other third-party providers. Ads are provided by third parties; clicking an ad takes you to the advertiser’s site, whose own terms and privacy policy apply. We do not endorse advertiser products or services.</p>
    <h2>Availability and liability</h2>
    <p>The games are provided “as is”, without warranties of any kind. We may change, suspend or discontinue any game or feature at any time. To the extent permitted by law, we are not liable for indirect or consequential loss arising from use of the service.</p>
    <h2>Changes</h2>
    <p>We may update these terms and will post the new version here with a new date. Continued use after a change means you accept the updated terms.</p>
    <h2>Contact</h2>
    <p>Questions about these terms: <a href={CONTACT_WHATSAPP} rel="noopener noreferrer">message us on WhatsApp</a> or see the <a href="/contact/">Contact Us</a> page.</p>
  </article>
}

function About() {
  return <article>
    <h1>About Us</h1>
    <p>PlayRoom Gaming World is a free collection of browser games you can play instantly on your phone or computer — no downloads and no account needed. Open a game and start playing.</p>
    <h2>Our games</h2>
    <ul>
      <li><a href="/games/fake-expert/">Fake Expert</a> — a multiplayer imposter word game for 4–8 friends. Create a private room, share clues, and vote to catch the player bluffing with a different secret topic.</li>
      <li><a href="/games/perfect-cut/">Perfect Cut</a> — a daily cut-in-half puzzle. Split each shape exactly 50/50 with one swipe.</li>
      <li><a href="/games/one-move/">One Move</a> — a one-shot physics puzzle. One marble, one launch, a wall of dominoes.</li>
      <li><a href="/games/escape-your-past/">Escape Your Past</a> — a ghost arcade survival game. Every 10 seconds a ghost replays your route: dodge your past self.</li>
    </ul>
    <h2>How PlayRoom works</h2>
    <p>Solo games run entirely in your browser and remember scores and progress on your device. Fake Expert private rooms are hosted by our servers so friends can play together live from separate devices using a room code or invite link.</p>
    <h2>How the site is supported</h2>
    <p>PlayRoom is free to play and supported by advertising, including Google AdSense. Ads help cover hosting costs so the games can stay free for everyone. You can manage advertising cookies any time with the <b>Cookie settings</b> button in the footer.</p>
    <h2>Get in touch</h2>
    <p>Questions, ideas or bug reports are welcome via the <a href="/contact/">Contact Us</a> page.</p>
  </article>
}

function Contact() {
  return <article>
    <h1>Contact Us</h1>
    <p>PlayRoom Gaming World has no sign-up or accounts, so the fastest way to reach us is WhatsApp:</p>
    <ul>
      <li><a href={CONTACT_WHATSAPP} rel="noopener noreferrer">General questions about PlayRoom</a></li>
      <li><a href={FEEDBACK_WHATSAPP} rel="noopener noreferrer">Fake Expert feedback</a></li>
    </ul>
    <h2>Help us help you</h2>
    <p>For a bug report, please include the game name, what happened, your device and browser, and a screenshot if you can. Please never send passwords (there are none), private room codes, or personal information about other players.</p>
    <h2>Privacy requests</h2>
    <p>For questions about the <a href="/privacy-policy/">Privacy Policy</a>, use the general WhatsApp link above. Because progress and scores are stored only on your device, clearing your browser storage removes them immediately. For the <a href="/terms/">Terms &amp; Conditions</a>, see that page.</p>
  </article>
}

const pages: Record<string,()=>JSX.Element> = {
  '/privacy-policy/': PrivacyPolicy,
  '/terms/': Terms,
  '/about/': About,
  '/contact/': Contact,
}

export function InfoPage({path}:{path:string}) {
  const Content = pages[path] || About
  return <>
    <style>{infoCss}</style>
    <main className="info-page"><Content/></main>
    <SiteFooter/>
  </>
}

// Client route: same prerendered content, plus the cookie banner and the
// boot-splash dismissal once the page is interactive.
export function InfoRoute({path}:{path:string}) {
  useEffect(()=>{dismissBootLoader()},[])
  return <><InfoPage path={path}/><SiteServices/></>
}
