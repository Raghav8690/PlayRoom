import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Client, type Room} from '@colyseus/sdk'
import {GameDialog} from '../../GameDialog'
import type {DropSnapshot, FightAction, GrabInput} from '../../../shared/roughhouse/drop'
import {mountArena} from './scene'
import type {MouseMode} from './controls'
import {prizes} from '../../../services/roughhouse/src/course'
import pad from '../../../public/pad.svg'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import './lab.css'

type Status = 'Connecting' | 'Live' | 'Reconnecting' | 'Offline' | 'No WebGL'

type Controller = ReturnType<typeof mountArena>['controller']
type Destination = {kind: 'practice' | 'create'} | {kind: 'join', code: string}
const roomCode = /^RH-[0-9A-F]{10}$/
type NetworkRecord = {
  tick:number; drop:number; phase:string; seat:number; ack:number
  active:number[]; score:number[]; result:number|'draw'|null; rtt:number|null
}

function readResumeToken(code:string) {
  try { return sessionStorage.getItem('roughhouse:resume:'+code) } catch { return null }
}

function saveResumeToken(code:string, token?:string) {
  try {
    const key = 'roughhouse:resume:'+code
    if (token) sessionStorage.setItem(key, token)
    else sessionStorage.removeItem(key)
  } catch {
    // The SDK can still reconnect the open tab without storage.
  }
}

function inviteURL(code: string) {
  const url = new URL(window.location.href)
  url.searchParams.set('room', code)
  return url.href
}

function Stick({control}: {control: React.RefObject<Controller>}) {
  const id = useRef<number>()
  function update(e: React.PointerEvent<HTMLDivElement>) {
    if (id.current !== e.pointerId) return
    const area = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - area.left - area.width/2
    const y = e.clientY - area.top - area.height/2
    const scale = Math.max(area.width*.3, Math.hypot(x,y))
    e.currentTarget.style.setProperty('--x', (x/scale)*30+'%')
    e.currentTarget.style.setProperty('--y', (y/scale)*30+'%')
    control.current?.stick(x/scale, y/scale)
  }
  function stop(e: React.PointerEvent<HTMLDivElement>) {
    if (id.current !== e.pointerId) return
    id.current = undefined
    e.currentTarget.style.removeProperty('--x')
    e.currentTarget.style.removeProperty('--y')
    control.current?.stick(0,0)
  }
  return <div className="stick" aria-label="Movement joystick"
    onPointerDown={e=>{
      if (id.current!==undefined) return
      id.current=e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      update(e)
    }} onPointerMove={update} onLostPointerCapture={stop} onPointerCancel={stop} onPointerUp={stop}><i/></div>
}

function Lab() {
  const destination = useRef<Destination>((() => {
    const code = new URLSearchParams(window.location.search).get('room')?.toUpperCase()
    return code ? {kind:'join', code} : {kind:'practice'}
  })())
  const host = useRef<HTMLDivElement>(null)
  const connection = useRef<Room | null>(null)
  const [sample, setSample] = useState<DropSnapshot>()
  const [status, setStatus] = useState<Status>('Connecting')
  const [attempt, retry] = useState(0)
  const [joinCode, setJoinCode] = useState('')
  const [copied, setCopied] = useState('')
  const control = useRef<Controller | null>(null)
  const [mode, setMode] = useState<MouseMode>('free')
  const showNetwork = useRef(new URLSearchParams(window.location.search).get('net')==='1').current
  const [rtt, setRtt] = useState<number>()
  const networkLog = useRef<NetworkRecord[]>([])
  const count = prizes.filter((_, i) => (sample?.stars ?? 0) & (1 << i)).length
  const complete = count === prizes.length
  const locked = mode === 'locked'
  const online = status === 'Live'
  const duel=sample?.duel
  const lobby = sample?.lobby
  const waiting = lobby && lobby.phase !== 'playing'
  const result = lobby?.phase === 'result' ? lobby.result : null
  const privateRoom = destination.current.kind !== 'practice'
  const me=duel?.fighters[sample!.seat]
  const eliminated = lobby?.phase === 'playing' && me?.active === false
  const solo = lobby?.occupied.length === 1
  const scoreSeats = lobby ? [...lobby.occupied, ...(solo ? [lobby.occupied[0] === 0 ? 1 : 0] : [])] : []
  const playerName = (seat:number) => solo && !lobby?.occupied.includes(seat) ? 'Bot' : 'P'+(seat+1)
  const lifted=me?.motion==='held' || me?.motion==='escape'
  const lifting=me?.motion==='carry'
  const busy=!!me && !lifted && !lifting && (!me.grounded || me.cooldown>0 || me.motion==='hit')
  const carrying = online && sample?.held != null
  const canPick = online && sample?.nearby != null
  const canGrab = carrying || lifting || canPick || !!duel?.canLift
  const ready = online && sample?.settled
  const alternate = sample?.seat === 1 ? 0 : 1
  const failed = status === 'Offline' || status === 'No WebGL'

  function switchRoom(next: Destination) {
    control.current?.clear()
    const previous = destination.current
    if (previous.kind === 'join') saveResumeToken(previous.code)
    destination.current = next
    const url = new URL(window.location.href)
    url.searchParams.delete('room')
    if (next.kind === 'join') url.searchParams.set('room', next.code)
    window.history.replaceState(null, '', url)
    setCopied('')
    setSample(undefined)
    setStatus('Connecting')
    retry(n => n + 1)
  }

  useEffect(() => {
    let active = true
    let wasPlaying = false
    let joined: Room | undefined
    let latest: DropSnapshot | undefined
    let sequence = 0
    let measuredRtt: number | null = null
    let loggedState = ''
    let pingTimer: number | undefined
    let arena: ReturnType<typeof mountArena>
    setSample(undefined)
    setMode('free')
    setStatus('Connecting')
    setRtt(undefined)
    networkLog.current = []
    function sendAction(kind:'grab'|'fight', payload:GrabInput|{action:FightAction}) {
      const room=connection.current
      if (!room) return
      if (!latest?.lobby) {
        if (destination.current.kind==='practice') room.send(kind,'action' in payload ? payload.action : payload)
      } else if (latest.lobby.phase==='playing' && latest.duel?.fighters[latest.seat]?.active) {
        room.send(kind,{...payload,sequence:++sequence,drop:latest.drop})
      }
    }
    try {
      arena = mountArena(host.current!, {
        mouseMode: setMode,
        grab: (intent,yaw,pitch) => sendAction('grab',{intent,yaw,pitch}),
        fight: action => sendAction('fight',{action}),
        drive: value => {
          const room=connection.current
          if (!room) return
          if (!latest?.lobby) {
            if (destination.current.kind==='practice') room.send('drive',value)
            return
          }
          if (latest.lobby.phase!=='playing' || latest.duel?.fighters[latest.seat]?.active===false) return
          const command={...value,sequence:++sequence,drop:latest.drop}
          if (!latest.lobby.suspended) arena.move(command)
          room.send('drive',command)
        },
        restart: () => connection.current?.send('drop')
      })
      control.current = arena.controller
    } catch (error) {
      console.error(error)
      setStatus('No WebGL')
      return
    }
    const connect = async () => {
      const target = destination.current
      const client = new Client(new URL('/roughhouse-room',window.location.origin).href)
      if (target.kind === 'join' && !roomCode.test(target.code)) throw new Error('Invalid room code')
      let room: Room
      if (target.kind === 'join') {
        const token = readResumeToken(target.code)
        if (token) {
          try {
            room = await client.reconnect(token)
          } catch {
            saveResumeToken(target.code)
            if (!active) return
            room = await client.joinById(target.code)
          }
        } else room = await client.joinById(target.code)
      } else {
        room = await (target.kind === 'create' ? client.create('private_spar') : client.joinOrCreate('drop_test'))
      }
      if (!active) { await room.leave(); return }
      joined = room
      if (target.kind === 'create') {
        destination.current = {kind:'join', code:room.roomId}
        window.history.replaceState(null, '', inviteURL(room.roomId))
      }
      connection.current = room
      room.reconnection.minUptime = 0
      if (showNetwork) {
        pingTimer=window.setInterval(()=>{
          if (!active || connection.current!==room) return
          room.ping(ms=>{
            if (!active) return
            measuredRtt=Math.round(ms)
            setRtt(measuredRtt)
          })
        },2000)
      }
      let resumeToken: string | undefined
      room.onMessage<DropSnapshot>('snapshot', next => {
        if (!active) return
        latest = next
        if (showNetwork && next.lobby && next.duel) {
          const lobby=next.lobby
          const fighters=next.duel.fighters.flatMap((f,i)=>f.active?[i+1]:[])
          const key=JSON.stringify([next.drop,lobby.phase,fighters,lobby.score,lobby.result,lobby.reconnecting])
          if (key!==loggedState) {
            loggedState=key
            networkLog.current.push({tick:next.tick,drop:next.drop,phase:lobby.phase,seat:next.seat+1,
              ack:next.inputAck ?? 0,active:fighters,score:[...lobby.score],
              result:typeof lobby.result==='number' ? lobby.result+1 : lobby.result,rtt:measuredRtt})
            if (networkLog.current.length>120) networkLog.current.shift()
          }
        }
        if (next.lobby && resumeToken !== room.reconnectionToken) {
          resumeToken = room.reconnectionToken
          saveResumeToken(room.roomId, resumeToken)
        }
        const playing = next.lobby?.phase === 'playing' && next.duel?.fighters[next.seat]?.active !== false
        if (wasPlaying && !playing) arena.controller.clear()
        wasPlaying = playing
        arena.update(next)
        // Keep the transport clock out of the React render loop when the toy is idle.
        setSample(last => !next.lobby && !next.duel && last?.drop === next.drop && last.observers === next.observers &&
          last.held===next.held && last.nearby===next.nearby && last.riding===next.riding &&
          last.height === next.height && last.stars === next.stars && last.settled === next.settled ? last : next)
        setStatus('Live')
      })
      room.onDrop(() => {
        if (active) {
          connection.current = null
          arena.controller.clear()
          arena.resetNetwork()
          latest = undefined
          sequence = 0
          setStatus('Reconnecting')
        }
      })
      room.onReconnect(() => { if (active) connection.current = room })
      room.onLeave(() => {
        if (active) {
          if (target.kind !== 'practice') saveResumeToken(room.roomId)
          connection.current = null
          arena.controller.clear()
          setStatus('Offline')
        }
      })
    }
    void connect().catch(() => { if (active) setStatus('Offline') })
    const leave = () => {
      active = false
      window.clearInterval(pingTimer)
      void joined?.leave()
      connection.current = null
      control.current = null
      arena.dispose()
    }
    const hide = () => { if (destination.current.kind === 'practice') void joined?.leave() }
    window.addEventListener('pagehide', hide)
    return () => {
      window.removeEventListener('pagehide', hide)
      leave()
    }
  }, [attempt,showNetwork])

  return <main className={duel ? "sparring" : ""}>
    <div ref={host} className="world" aria-label="Candy playground obstacle course"/>
    <header>
      <div className="brand"><img src={pad} alt="PlayRoom"/><h1>Roughhouse</h1></div>
      {duel && !waiting && <div className="fight-state">
        <strong>You · P{sample!.seat+1} <small>{duel.bot?'vs Bot':lobby
          ? `${duel.fighters.filter(f=>f.active).length} left` : 'vs P'+(alternate+1)}</small></strong>
        {duel.grip>0 ? <>
          <span>{lifted ? (duel.secure?'Get ready to escape':'Wiggle, jump or push!') : (duel.secure?'Run & throw!':'Grip fading!')}</span>
          <meter aria-label="Grip" min={0} max={1} value={duel.grip}/>
        </> : <span>{eliminated?'Eliminated · Watching':me?.motion==='roll'?'Rolling…':me?.motion==='hit'?'Staggered':busy?'Recovering':duel.close?'In reach':'Get closer'}</span>}
      </div>}
      {!duel && <div className={'goal'+(complete ? ' won' : '')} role="status">
        <span aria-hidden="true">★</span>{complete ? 'All stars!' : <>{count} / {prizes.length}</>}
      </div>}
      <div className="actions">
        {privateRoom ? <button className="mode" onClick={()=>switchRoom({kind:'practice'})}>Leave room</button>
        : <GameDialog title="Private sparring" triggerClass="mode" trigger="Private room" onOpen={()=>control.current?.clear()}>
          <p>Create a room for up to eight players, or join with a friend's code. You can also play solo against a bot.</p>
          <div className="room-actions">
            <button type="button" onClick={e=>{
              e.currentTarget.closest('dialog')?.close()
              switchRoom({kind:'create'})
            }}>Create room</button>
          </div>
          <form className="room-actions" onSubmit={e=>{
            e.preventDefault()
            if (!roomCode.test(joinCode)) return
            e.currentTarget.closest('dialog')?.close()
            switchRoom({kind:'join', code:joinCode})
          }}>
            <label>Room code <input value={joinCode} onChange={e=>setJoinCode(e.target.value.trim().toUpperCase())}
              placeholder="RH-…" maxLength={13} autoComplete="off" spellCheck={false}/></label>
            <button disabled={!roomCode.test(joinCode)}>Join room</button>
          </form>
        </GameDialog>}
        {!privateRoom && <button className="mode" disabled={!online || (!duel && !ready)} onClick={e=>{
          e.currentTarget.blur()
          control.current?.clear()
          connection.current?.send('spar',!duel)
        }}>{duel?'Course':'Spar'}</button>}
        {!privateRoom && !duel && <button className="swap" disabled={!ready} aria-label={'Restart as P'+(alternate+1)}
          title={'Restart as P'+(alternate+1)}
          onClick={e=>{
            e.currentTarget.blur()
            control.current?.clear()
            connection.current?.send('practice',alternate)
          }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 8h17l-5-5m6 13H4l5 5"/>
          </svg>
          P{alternate+1}
        </button>}
        <span className="status" role="status"><i className={online ? 'online' : ''}/>{status}
          {online && <span className="count">{sample?.observers}/{lobby?.capacity ?? 2}</span>}
        </span>
        <GameDialog title="How to play" triggerClass="help" trigger="How to play" onOpen={()=>control.current?.clear()}>
          <p>Choose <b>Private room</b> and invite up to seven friends on this playtest server. Everyone selects <b>Ready</b>, or you can ready up alone to face a bot. Move and attack when the countdown ends. The last fighter on the arena earns a star. If the last fighters fall together, nobody scores. First to three stars wins. Everyone can choose the next round or a rematch from the result screen.</p>
          {showNetwork && <p>Round-trip time {rtt===undefined ? '—' : rtt+' ms'}. <button onClick={()=>{
            const url=URL.createObjectURL(new Blob([JSON.stringify(networkLog.current,null,2)],{type:'application/json'}))
            const link=document.createElement('a')
            link.href=url
            link.download='roughhouse-network.json'
            link.click()
            window.setTimeout(()=>URL.revokeObjectURL(url),1000)
          }}>Download playtest log</button></p>}
          <p><b>Spar</b> against a bot or open a second tab to fight a friend. Each tab gets its own fighter. Switching modes restarts both players.</p>
          <ol>
            <li>Run towards your opponent. When you see <b>In reach</b>, press <b>Q</b> or tap <b>Push</b> to shove. A running start adds force. A missed push needs time to recover.</li>
            <li>Tap <b>Shift</b> or the blue <b>Punch / Kick</b> button to alternate a quick jab and a harder kick. Stay close until contact. A thrown fighter rolls on landing before getting back up.</li>
            <li>Press <b>E</b>, left-click, or tap <b>Pick up</b> to grab a toy or lift a reachable opponent. If both are in range, an opponent you can lift takes priority. Run with WASD or the stick. You have <b>1.5 seconds</b> before your opponent can fight back. Once raised, press <b>F</b>, right-click, or tap <b>Throw</b> to launch them in the direction you face. Run forward for extra distance. Press <b>E</b> again to lower them gently.</li>
            <li>Lifted? When the escape prompt appears, reverse direction quickly, jump or push repeatedly to drain the grip meter. Break free to stagger the lifter. A lifter who jumps loses their grip.</li>
            <li>Try to knock your rival off the playground. A fall resets both fighters for another practice round. Choose <b>Course</b> to return to star hunting.</li>
          </ol>
          <p>Collect all <b>{prizes.length} gold stars</b> in one run. Start by jumping the pink hurdle and climbing onto the drum by the castle.</p>
          <ol>
            <li>Practice starts with orange P1. The swap button restarts the course as cyan P2 or switches back to P1. The other character stays on its pad. Both tabs control the same runner.</li>
            <li><b>Move</b> with WASD, the arrow keys or the thumbstick. Press <b>Space</b> or tap <b>Jump</b> to vault a rail or climb a step.</li>
            <li>Press <b>L</b> to lock the mouse. Move it to turn 360° and tilt the camera. Press <b>L</b> again or <b>Esc</b> to unlock. You can also drag to look and scroll to zoom.</li>
            <li>Stand beside a ball, cushion or plush dinosaur. A yellow ring marks the closest toy. Press <b>E</b> or tap <b>Pick up</b>. Aim the dotted arc with the camera and press <b>F</b> or tap <b>Throw</b>. Left-click to grab and right-click to throw. Drag to turn the camera. Use <b>E</b> or <b>Set down</b> to release gently. Toys that fall return after three seconds.</li>
            <li>Jump up the steps on the right of the blue slide to reach the castle. Walk onto the chute to slide down or jump up the steps on the left for the roof.</li>
            <li>Jump across the round pads by the striped tent to board the spinning carousel or the pink balloon. Stand on the basket to rise. Jump back towards the mat to get off.</li>
            <li>Look for stars on the stairs, beyond the ball pit and under the rainbow. You can walk over the soft ball pit.</li>
            <li>Falling off the edge clears the stars. Use <b>Drop again</b> or <b>R</b> to restart. Both tabs share one character, each with its own camera.</li>
          </ol>
          <div className="meter"><span>Drop <b>#{sample?.drop ?? '–'}</b></span>
            <strong>{sample ? sample.height.toFixed(2) : '–'} m</strong></div>
        </GameDialog>
      </div>
    </header>
    {lobby && waiting && result === null && online && <section className="problem room-lobby" aria-label="Private room lobby">
      <h2>Private sparring</h2>
      {lobby.host !== null && <p>Host · {lobby.host === sample!.seat ? 'You' : playerName(lobby.host)}</p>}
      {lobby.round > 1 && <p>Round {lobby.round}</p>}
      <p>Room code <b>{lobby.code}</b></p>
      <input aria-label="Invite link" readOnly value={inviteURL(lobby.code)} onFocus={e=>e.currentTarget.select()}/>
      <div className="room-actions">
        <button onClick={async ()=>{
          try {
            await navigator.clipboard.writeText(inviteURL(lobby.code))
            setCopied('Invite copied')
          } catch {
            setCopied('Select the invite link above to copy it.')
          }
        }}>Copy invite</button>
        <button aria-pressed={lobby.ready[sample!.seat]} onClick={()=>{
          connection.current?.send('ready', !lobby.ready[sample!.seat])
        }}>{lobby.ready[sample!.seat] ? 'Unready' : 'Ready'}</button>
      </div>
      <p role="status">{copied}</p>
      <p role="status">{lobby.reconnecting.length ? 'Waiting for a player to reconnect…'
        : lobby.phase === 'countdown' ? `Starting in ${lobby.countdown}…`
        : solo ? 'Ready to play a bot, or invite friends'
        : `${lobby.occupied.filter(seat=>lobby.ready[seat]).length}/${lobby.occupied.length} ready`}</p>
      <p>{lobby.occupied.length}/{lobby.capacity} players</p>
    </section>}
    {lobby && result !== null && online && <section className="problem room-lobby" aria-label="Round result">
      <h2>{result === 'draw' ? 'Draw' : result === sample!.seat
        ? (lobby.matchOver ? 'You won the match!' : 'You won the round!')
        : (lobby.matchOver ? 'Your rival won the match' : 'Your rival won the round')}</h2>
      <p>{result === 'draw' ? 'The last fighters fell together.' : `${playerName(result)} earned a star.`}</p>
      <p>Round {lobby.round}</p>
      <ul className="room-scores" aria-label="Scores">
        {scoreSeats.map(seat=><li key={seat}>{playerName(seat)} <b>{lobby.score[seat]}★</b></li>)}
      </ul>
      <div className="room-actions">
        <button disabled={lobby.ready[sample!.seat]}
          onClick={()=>connection.current?.send('continue', sample!.drop)}>
          {lobby.ready[sample!.seat] ? 'Waiting for the other players' : lobby.matchOver ? 'Rematch' : 'Next round'}
        </button>
        {lobby.host === sample!.seat && <button onClick={()=>connection.current?.send('lobby')}>Return to lobby</button>}
      </div>
      {lobby.reconnecting.length > 0 && <p role="status">Waiting for a player to reconnect…</p>}
    </section>}
    {lobby?.phase === 'playing' && <div className="round-clock" aria-label="Round score and elapsed match time">
      {lobby.suspended ? 'Waiting for reconnect…' : <>
        Your score {lobby.score[sample!.seat]}★ ·{' '}
        {Math.floor(lobby.elapsedSeconds / 60)}:{String(lobby.elapsedSeconds % 60).padStart(2, '0')}
      </>}
    </div>}
    {privateRoom && status === 'Reconnecting' && <section className="problem room-lobby" role="status">
      <strong>Reconnecting…</strong>
      <p>Your seat is held for 15 seconds.</p>
    </section>}
    {failed && <section className="problem" role="alert">
      <strong>{status === 'No WebGL' ? '3D view unavailable' : 'Lost the room'}</strong>
      <p>{status === 'No WebGL' ? 'Enable hardware acceleration in a browser with WebGL 2.'
        : privateRoom ? 'Check the code and make sure the room is open and has a free seat.' : 'Check the local room server and reconnect.'}</p>
      <button onClick={() => retry(n => n + 1)}>Try again</button>
    </section>}
    <footer hidden={!!waiting || eliminated}>
      <div className="hint"><kbd>WASD</kbd> Move <kbd>Space</kbd> Jump</div>
      <div className="tools">
      <button className="mouse" aria-pressed={locked}
        onClick={e=>{ e.currentTarget.blur(); control.current?.toggle() }}>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.4">
          <rect x="4" y="10" width="16" height="12" rx="3"/>
          <path d={locked ? 'M7 10V7a5 5 0 0 1 10 0v3' : 'M7 10V7a5 5 0 0 1 10 0'}/>
          <path d="M12 14v4"/>
        </svg>
        {locked ? 'Unlock mouse' : 'Lock mouse'} <kbd>L</kbd>
      </button>
      {duel && !lifting && !lifted && <button className="strike" disabled={!online || busy}
        onClick={e=>{e.currentTarget.blur();control.current?.fight('strike')}}>
        {me?.nextStrike==='kick'?'Kick':'Punch'} <kbd>Shift</kbd>
      </button>}
      {duel && !lifting && !carrying && <button className="throw" disabled={!online || busy || (lifted && duel.secure)}
        onClick={e=>{e.currentTarget.blur();control.current?.fight('push')}}>
        Push <kbd>Q</kbd>
      </button>}
      <button className="pick" disabled={!online || !canGrab || (lifting && !duel?.raised)}
        onClick={e=>{e.currentTarget.blur();control.current?.use('grip')}}>
        {lifting?'Lower':carrying?'Set down':duel?.canLift?'Lift':'Pick up'} <kbd>E</kbd>
      </button>
      {(carrying || lifting) && <button className="throw" disabled={!online || (lifting && !duel?.raised)}
        onClick={e=>{e.currentTarget.blur();control.current?.use('throw')}}>
        Throw <kbd>F</kbd>
      </button>}
      </div>
      {mode==='blocked' && <div className="notice" role="status">Mouse lock unavailable. Drag to look.</div>}
      {!privateRoom && <button className="drop" disabled={!ready} aria-label="Drop again"
        onClick={e=>{ e.currentTarget.blur(); connection.current?.send('drop') }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10a9 9 0 1 1 1.6 8M3 4v7h7"/>
        </svg>
        <span>Drop again</span><kbd>R</kbd>
      </button>}
      <Stick control={control}/>
      <button className="jump" disabled={!online}
        onPointerDown={e=>{e.preventDefault();control.current?.jump()}}
        onClick={e=>{if (!e.detail) control.current?.jump()}}>
        <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 10l7-7 7 7M12 4v12M5 21h14"/>
        </svg>Jump
      </button>
    </footer>
  </main>
}

const root = createRoot(document.getElementById('root')!)
root.render(<Lab/>)
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount())
