import {useEffect, useReducer, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GameDialog} from '../../GameDialog'
import {SiteFooter} from '../../SiteFooter'
import {SiteServices} from '../../SiteServices'
import {compare, seconds} from './challenge.ts'
import {Session} from './scene.ts'
import {scoreImage, shareText} from './share.ts'
import {CAP, LOOP} from './tracks.ts'
import {displayName} from './storage.ts'
import {Instructions} from './guide.tsx'
import {CLEAR, TARGET, theme} from './boards.ts'
import {Icon} from './icons.tsx'
import {Player} from './player.tsx'
import {dismissBootLoader} from '../../loader/PlayRoomLoader'
import '@fontsource-variable/fredoka'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import './game.css'

function Results({session:s}:{session:Session}) {
  const [image,setImage] = useState<{file:File, url:string}>()
  const [message,setMessage] = useState('')
  const {target,seed} = s.challenge
  const data = shareText(seed,s.frame)
  const difference = target && compare(s.run,target)
  useEffect(() => {
    let url = '', live = true
    scoreImage(seed,s.frames,s.profile.avatar).then(file => {
      if (!live || !file) return
      url = URL.createObjectURL(file)
      setImage({file,url})
    }).catch(()=> setMessage('Image unavailable. You can still copy the link.'))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  },[seed,s.frames,s.profile.avatar])

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.url)
      setMessage('Challenge link copied.')
    } catch { setMessage(data.url) }
  }
  async function share() {
    if (!navigator.share) return copy()
    try {
      const files = image && [image.file]
      if (files && navigator.canShare?.({...data,files})) await navigator.share({...data,files})
      else await navigator.share(data)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') await copy()
    }
  }

  return <>
    <div className="loser"><span>{s.profile.avatar}</span> {displayName(s.profile)}</div>
    <h2>Caught by your past!</h2>
    <strong className="result">{seconds(s.run.ticks)} s</strong>
    <b className="board-result">Board {s.frame.level+1} · {theme(s.frame.level).name} · {s.frame.points} pts</b>
    <p>That was your move at {seconds(s.run.killer!)} s.</p>
    <p>{s.record ? 'New personal best! ' : ''}Previous best {seconds(s.previous.best.ticks)} s.</p>
    {difference !== undefined && <b className="highlight">{difference > 0 ? 'Challenge won!' : difference < 0 ? 'Your friend won this time.' : 'It’s a draw.'}</b>}
    <button autoFocus className="primary" onClick={()=>s.retry()}>Try again</button>
    <button onClick={()=>s.watch()}><Icon name="next"/>Watch last 5 s</button>
    <button onClick={share}>Challenge a friend</button>
    <div className="links">
      <button onClick={copy}>Copy link</button>
      {image && <a href={image.url} download={image.file.name}>Save image</a>}
      <button onClick={()=>s.retry(true)}>New arena</button>
    </div>
    <output>{message}</output>
  </>
}

function Effects({session:s}:{session:Session}) {
  const f = s.frame
  const board = theme(f.level)
  const {target,notice} = s.challenge
  if (s.mode==='over') return <div className="effects">{board.joke}</div>
  if (s.mode==='ready') return <div className="effects">
    {notice || (target ? 'Friend’s target · '+seconds(target.ticks)+' s · '+target.points+' pts'
      : 'Grab '+TARGET+' diamonds to unlock the gold tunnel.')}
  </div>
  const remaining = TARGET-f.collected
  return <div className="effects">
    <span className="hint">{f.warp ? 'See you on the other side…'
      : f.tunnel ? <b className="rush">Enter the gold tunnel!</b>
      : f.age<CLEAR && f.level>0 ? <>{board.tip} · {Math.ceil((CLEAR-f.age)/60)} s</>
      : f.wind ? <b className="warning">{f.wind.active?'Push against the wind!':'Gust incoming!'}</b>
      : f.warnings.length ? <b className="warning">Dodge the dashed circles!</b>
      : remaining<=10 ? <b className="rush">Final {remaining}! Keep moving!</b>
      : f.age<CLEAR ? 'First ghost at 10 s'
      : <>{remaining} more for the tunnel</>}</span>
    {!f.warp && !f.vanish && !f.rush && <b className="score">{f.points} pts</b>}
    {f.vanish>0 && <b className="vanish"><Icon name="vanish"/>Invisible {Math.ceil(f.vanish/6)/10} s</b>}
    {f.rush>0 && <b className="rush"><Icon name="rush"/>Rush {Math.ceil(f.rush/6)/10} s</b>}
  </div>
}

function Game() {
  const [s] = useState(()=>new Session())
  const [,update] = useReducer(n=>n+1,0)
  const board = useRef<HTMLDivElement>(null), surface = useRef<HTMLDivElement>(null)
  const pad = useRef<HTMLDivElement>(null), boost = useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    s.refresh = update
    const cleanup = s.mount(board.current!,surface.current!,pad.current!,boost.current!)
    dismissBootLoader()
    return cleanup
  },[s])
  const {mode,frame:f} = s
  const remaining = LOOP-f.age%LOOP
  const playing = mode==='playing', ready = mode==='ready'
  const arena = theme(f.level)
  return <><main className={mode} style={{'--accent':arena.accent} as React.CSSProperties}>
    <header>
      <a href="/" aria-label="All games" title="All games"><Icon name="back"/></a>
      <div className="map" aria-live="polite">
        <strong>{String(f.level+1).padStart(2,'0')}</strong>
        <b><small>Board</small>{arena.name}</b>
      </div>
      <div className="stats">
        <b title="Survival time"><Icon name="time"/><span className="sr-only">Time</span>{seconds(f.tick)}<small>s</small></b>
        <b title="Board diamonds"><Icon name="diamond"/><span className="sr-only">Diamonds</span>{f.collected}<small>/{TARGET}</small></b>
        <b title="Ghosts"><Icon name="ghost"/><span className="sr-only">Ghosts</span>{f.ghosts.length}<small>/{CAP}</small></b>
        <b title="Next ghost" className={remaining<=60?'warning':''}><Icon name="next"/><span className="sr-only">Next ghost</span>{Math.ceil(remaining/6)/10}<small>s</small></b>
        <div className="meter"><i style={{width:(100*f.collected/TARGET)+'%'}}/></div>
      </div>
      <div className="actions">
        <button aria-label={s.sound?'Sound on':'Sound off'} title="Sound" aria-pressed={s.sound} onClick={()=>s.toggleSound()}>
          <Icon name={s.sound?'sound':'mute'}/>
        </button>
        <GameDialog triggerClass="help" title="How to play" trigger={<><Icon name="help"/><span>How to play</span></>} onOpen={()=>s.pause()}>
          <Instructions/>
        </GameDialog>
        {playing && <button className="pause" aria-label="Pause" title="Pause" onClick={()=>s.pause()}><Icon name="dots"/></button>}
      </div>
    </header>
    <div className="stage">
      <div ref={board} className="canvas" role="img" aria-label={arena.name+'. Move your emoji to collect mint diamonds, blue eyes and yellow bolts. Avoid ghosts and head into the gold tunnel.'}/>
      <div ref={surface} className="surface" hidden={!playing && !ready} aria-label="Drag to move"><i/></div>
      {ready && <div className="opening">
        <h1>Escape <em>Your Past</em></h1>
        <div className="launch">
          <button className="primary" aria-label="Play" title="Play" onClick={()=>s.start()}><Icon name="play"/></button>
          <div><span className="keys">WASD / Arrows · Shift to boost · </span>Drag to move</div>
        </div>
      </div>}
      {mode==='paused' && <div className="overlay"><h2>Paused</h2>
        <button className="primary" aria-label="Resume" title="Resume" autoFocus onClick={()=>s.resume()}><Icon name="play"/></button>
        <button onClick={()=>s.retry()}>Restart</button>
      </div>}
      {mode==='countdown' && <div className="overlay"><strong className="result">{s.countdown}</strong></div>}
      {playing && !!f.warp && <div className="destination" role="status">
        <small>Board {f.level+2}</small>{theme(f.level+1).name}
      </div>}
      {mode==='replay' && <div className="replay-label">Replay · {seconds(f.tick)} s</div>}
      {mode==='over' && <div className="overlay"><div className="results"><Results session={s}/></div></div>}
    </div>
    {mode==='replay' ? <div className="effects">
      <span>The red ghost is you at {seconds(s.run.killer!)} s.</span>
      <button className="primary" onClick={()=>s.finishReplay()}>Stop replay</button>
    </div> : <Effects session={s}/>}
    <div className="pilot" hidden={!playing}>
      <div ref={pad} className="joystick" aria-label="Steering joystick"><i/></div>
      <button className="booster" ref={boost} aria-label="Hold to boost" aria-pressed={f.boosting}
        title="Hold to boost · Shift or Space">
        <Icon name="boost"/><span>Hold<br/>Boost</span>
      </button>
    </div>
    {ready && <footer>
      <Player session={s}/>
      <button className="shuffle-arena" aria-label="New arena" title="New arena" onClick={()=>s.retry(true)}><Icon name="shuffle"/><span>New arena</span></button>
    </footer>}
  </main><SiteFooter/><SiteServices/></>
}

createRoot(document.getElementById('root')!).render(<Game/>)
