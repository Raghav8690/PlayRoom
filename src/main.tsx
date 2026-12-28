import {Instructions} from './games/fake-expert/guide.tsx'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { cast, Portrait } from './characters'
import { caption } from './captions'
import { GameDialog } from './GameDialog'
import { EvidenceBoard } from './EvidenceBoard'
import { PrivateRoom, lastRoom } from './PrivateRoom'
import { previewCharacter, setSoundEnabled, soundEnabled, unlockAudio } from './audio'
import { dismissBootLoader } from './loader/PlayRoomLoader'
import { SiteFooter } from './SiteFooter'
import { SiteServices } from './SiteServices'
import '@fontsource-variable/fredoka'
import './styles.css'

function preference(key:string) {
  try { return localStorage.getItem(key) === 'true' } catch { return false }
}
function remember(key:string, value:boolean) {
  try { localStorage.setItem(key,String(value)) } catch { /* Local preferences are optional. */ }
}
function titleLetters(word: string, startIndex: number) {
  return Array.from(word, (letter, index) =>
    <span className="title-letter" key={index} style={{ animationDelay: `${(startIndex + index) * 95}ms` }}>{letter}</span>
  )
}
function App() {
  const [privateMode,setPrivateMode]=useState<'join'|'create'|null>(()=>lastRoom() || new URLSearchParams(location.search).has('room')?'join':null)
  const [privateAvatar,setPrivateAvatar]=useState<string>()
  const [captionOffset] = useState(() => Math.floor(Math.random()*2))
  const [en,setEnglish] = useState(() => preference('captions-english'))
  const [sound,setSound] = useState(soundEnabled)
  const [motionPaused,setMotionPaused] = useState(false)
  useEffect(() => { dismissBootLoader() }, [])
  useEffect(() => {
    const scroll = new Lenis({ autoRaf: true, allowNestedScroll: true, respectReducedMotion: true })
    function releaseKeyboardScroll(event: KeyboardEvent) {
      const scrollKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab']
      if (scroll.isScrolling === 'smooth' && scrollKeys.includes(event.key)) scroll.reset()
    }
    window.addEventListener('keydown', releaseKeyboardScroll)
    return () => {
      window.removeEventListener('keydown', releaseKeyboardScroll)
      scroll.destroy()
    }
  }, [])
  useEffect(()=>{
    document.addEventListener('click',unlockAudio,true)
    document.addEventListener('keydown',unlockAudio,true)
    return ()=>{
      document.removeEventListener('click',unlockAudio,true)
      document.removeEventListener('keydown',unlockAudio,true)
    }
  },[])
  return <><header><div className="brand"><img className="brand-logo" src="/logo.webp" width="52" height="52" alt=""/> Fake Expert</div><div className="preferences">
    {import.meta.env.MODE !== 'standalone' && !privateMode && <a className="all-games" href="/">← All games</a>}
      <GameDialog title="How to play" trigger="How to play" triggerClass="guide-trigger">
        <Instructions/>
      </GameDialog>
    <label><span className="sr-only">Caption language</span><select value={en?'en':'hi'} onChange={e=>{const english=e.target.value==='en'; setEnglish(english); remember('captions-english',english)}}><option value="hi">Hinglish</option><option value="en">English</option></select></label>
    <button type="button" className="sound-switch" role="switch" aria-label="Sound" aria-checked={sound}
      onClick={()=>{setSoundEnabled(!sound);setSound(!sound)}}>
      <span className="sound-track" aria-hidden="true"/>
      <span>Sound {sound?'on':'off'}</span>
    </button></div></header><main className={privateMode?'screen-room':'screen-home'}>
    {privateMode ? <PrivateRoom mode={privateMode} en={en} initialAvatar={privateAvatar} onExit={()=>setPrivateMode(null)}/> : <>
      <div className="hero" data-motion-paused={motionPaused}><div className="pitch"><small>◉ &nbsp; Social deduction / Private rooms</small>
        <h1 aria-label="Fake Expert"><span className="title-fake">{titleLetters('Fake', 0)}<svg className="pencil-circle" aria-hidden="true" viewBox="0 0 240 96" preserveAspectRatio="none">
          <path pathLength="1" d="M211 15C168 -1 75 0 31 18C-14 37 0 72 47 83C104 97 203 87 229 60C250 37 225 12 183 9"/>
        </svg></span><br/><em className="title-expert">{titleLetters('Expert', 4)}</em><span className="title-dot">.</span></h1>
        <p className="tagline">
          <span><span>Bluff</span> <span>the</span> <span>Room,</span></span>{' '}
          <span lang="hi-Latn"><span>Sab</span> <span>Expert</span> <span>H</span></span>
        </p>
        <p>One friend has a different topic. Read the live clues. Spot the fake.</p>
        <div className="actions">
          <button onClick={() => setPrivateMode('create')}>Create private room →</button>
          <button className="alt" onClick={() => setPrivateMode('join')}>Join private room</button>
        </div>
        <a className="feedback-link" href="https://wa.me/918690616629?text=Hi%21%20I%20have%20feedback%20about%20Fake%20Expert."
          target="_blank" rel="noopener noreferrer">
          Feedback on WhatsApp <span aria-hidden="true">↗</span>
        </a>
      </div>
      <EvidenceBoard note={caption('home',en,captionOffset)} paused={motionPaused} onToggleMotion={()=>setMotionPaused(!motionPaused)}/></div>
      <div className="lineup-title"><h2>Meet the lineup</h2><span>Pick a character to play</span></div><div className="lineup">{cast.map(([id,name,color])=><button key={id} style={{backgroundColor:color}} onClick={()=>{previewCharacter(id);setPrivateAvatar(id);setPrivateMode('create')}}><Portrait id={id}/><span>{name}</span></button>)}</div>
      <details><summary>Privacy and table rules</summary><p>Keep personal information out of chat, be kind and keep the topic secret.</p></details></>}
  </main><SiteFooter/><SiteServices/></>
}

createRoot(document.getElementById('root')!).render(<App />)
