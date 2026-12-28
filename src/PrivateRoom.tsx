import { useEffect, useRef, useState } from 'react'
import type { View } from '../shared/private-room'
import { Picker, Portrait, randomCharacter } from './characters'
import { RoomLeaderboard } from './RoomLeaderboard'
import { GameDialog } from './GameDialog'
import { DrawingPad, LiveSketch } from './DrawingPad'
import type { LiveDrawing } from '../shared/drawing'
import { VoteBoard } from './VoteBoard'
import { clips, isClip, type Clip } from '../shared/sounds'
import { playClip, previewCharacter, stopAudio } from './audio'
import { savedPlayers, tabPlayer, cachePlayer, forgetPlayer, type Identity } from './room-cache'
import { PlayRoomLoader } from './loader/PlayRoomLoader'

const storageKey='fake-expert-private-room'
export function lastRoom() {
  try {return sessionStorage.getItem(storageKey) || ''} catch {return ''}
}
function remember(code:string) {
  try {if(code) sessionStorage.setItem(storageKey,code);else sessionStorage.removeItem(storageKey)} catch { /* Cookie still authenticates the room. */ }
}
export function PrivateRoom({mode,en,onExit,initialAvatar}:{mode:'create'|'join';en:boolean;onExit:()=>void;initialAvatar?:string}) {
  const [room,setRoom]=useState(()=>{
    const invite=new URLSearchParams(location.search).get('room')?.toUpperCase()
    const saved=lastRoom()
    return invite?'':saved
  })
  const [briefHidden,setBriefHidden]=useState(true)
  const [briefHighlight,setBriefHighlight]=useState(false)
  const [joining,setJoining]=useState(mode==='join')
  const [code,setCode]=useState(()=>new URLSearchParams(location.search).get('room') || '')
  const [name,setName]=useState('')
  const [avatar,setAvatar]=useState<string>(()=>initialAvatar || randomCharacter())
  const [drawing,setDrawing]=useState<LiveDrawing|null>(null)
  const [board,setBoard]=useState<View|null>(null)
  const [connected,setConnected]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [clue,setClue]=useState('')
  const [message,setMessage]=useState('')
  const [suspect,setSuspect]=useState('')
  const [votePanel,setVotePanel]=useState<'ballot'|'clues'|'chat'>('ballot')
  const [copied,setCopied]=useState(false)
  const [clip,setClip]=useState<Clip>('cid-acp-mc')
  const [reaction,setReaction]=useState('')
  const [now,tick]=useState(Date.now)
  const socket=useRef<WebSocket|null>(null)
  const pending=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
  const chatEnd=useRef<HTMLDivElement>(null)
  const padRef=useRef<HTMLDivElement>(null)
  const phase=board?.phase
  useEffect(()=>{
    if(phase==='write')padRef.current?.scrollIntoView({block:'nearest'})
  },[phase])
  // Reveal the private role/topic highlighted for 5 seconds whenever a new
  // game/round topic arrives, then hide it again — the eye button ("Click
  // to view") brings it back without the highlight.
  const briefKey=board?`${board.game}:${board.step}:${board.role}:${board.topic}`:''
  useEffect(()=>{
    if(!briefKey) return
    setBriefHidden(false)
    setBriefHighlight(true)
    const timer=setTimeout(()=>{setBriefHighlight(false);setBriefHidden(true)},5000)
    return ()=>clearTimeout(timer)
  },[briefKey])
  const currentTurn=useRef(-1)
  const admitted=useRef(false)
  const draft=useRef('')
  const clockOffset=useRef(0)
  useEffect(()=>{
    if(!room) return
    let stopped=false, retry:ReturnType<typeof setTimeout>, delay=600
    async function connect() {
      if(!admitted.current){
        try {
          const res=await fetch('/api/rooms/'+room+'/resume',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({token:tabPlayer(room)?.token,tabSession:true})})
          if(stopped)return
          if(!res.ok){
            if(res.status>=500)throw Error('Room temporarily unavailable.')
            if(res.status===403 || res.status===404)forgetPlayer(room,tabPlayer(room))
            setError(await res.text());setBoard(null);setRoom('');setCode(room);setJoining(true);remember('');currentTurn.current=-1;return
          }
          cachePlayer(room,await res.json())
        }catch{if(!stopped)retry=setTimeout(connect,Math.min(5000,delay*=2));return}
      }
      if(stopped)return
      admitted.current=false
      const url=new URL('/api/rooms/'+room+'/socket',location.href)
      url.searchParams.set('audio','1')
      const seat=tabPlayer(room)?.id
      if(seat)url.searchParams.set('seat',seat)
      url.protocol=location.protocol==='https:'?'wss:':'ws:'
      const ws=new WebSocket(url);socket.current=ws
      let previousElimination:string|undefined
      ws.onmessage=e=>{
        if(stopped)return
        const data=JSON.parse(e.data)
        if(data.error){setError(data.error);return}
        if(data.type==='reaction'){
          const received:unknown=data.clip
          if(isClip(received)){
            void playClip(received)
            setReaction(data.player+' played '+clips[received])
          }
          return
        }
        if(data.type==='ink_snapshot'){
          if(data.drawing.turn===currentTurn.current)setDrawing(data.drawing)
          return
        }
        if(data.type==='ink'){
          if(data.turn===currentTurn.current)setDrawing(old=>{
            const sketches=old && old.turn===data.turn?old.sketches:{}
            return {turn:data.turn,artist:data.id,sketches:{...sketches,[data.id]:{...sketches[data.id],[data.key]:data.stroke}}}
          })
          return
        }
        if(data.type==='draft') {
          setBoard(old=>{
            if(!old || old.phase!=='write' || old.turn!==data.turn)return old
            const latest=old.board.at(-1)!
            const entries=latest.entries.map(v=>v.id===data.id && !v.locked?{...v,text:data.text,edited:data.edited}:v)
            return {...old,board:[...old.board.slice(0,-1),{...latest,entries}]}
          });return
        }
        const state:View=data
        if(data.expiredTurn===currentTurn.current)void playClip('buzzer')
        const ballot=state.lastVote
        const elimination=ballot?.eliminated?[state.game,ballot.cycle,ballot.eliminated].join('/'):''
        if(previousElimination!==undefined && elimination && previousElimination!==elimination){
          void playClip('among-us-role-reveal-sound')
        }
        previousElimination=elimination
        setDrawing(old=>{
          if(!old || state.mode!=='draw' || state.phase!=='write' || old.turn!==state.turn)return null
          const sketches=Object.entries(old.sketches).filter(([id])=>state.players.some(p=>p.id===id && p.active))
          if(sketches.length===Object.keys(old.sketches).length)return old
          return {...old,artist:sketches.some(([id])=>id===old.artist)?old.artist:'',sketches:Object.fromEntries(sketches)}
        })
        const saved=tabPlayer(room)
        const score=state.scores[state.me] || 0
        if(saved && saved.score!==score)cachePlayer(room,{...saved,score})
        clockOffset.current=data.serverTime-Date.now()
        if(currentTurn.current!==state.turn) {
          setReaction('');setVotePanel('ballot')
          clearTimeout(pending.current);pending.current=undefined;currentTurn.current=state.turn
          draft.current=state.board.at(-1)?.entries.find(e=>e.id===state.me)?.text || ''
          setClue(draft.current);setMessage('');setSuspect('');setError('')
        }
        delay=600;setConnected(true);setBoard(state);tick(Date.now()+clockOffset.current)
      }
      ws.onclose=e=>{
        if(stopped)return
        clearTimeout(pending.current);pending.current=undefined
        setConnected(false);setDrawing(null)
        if(e.code===4001)remember('')
        if(e.code===4000 || e.code===4001 || e.code===4004){setError(e.reason);return}
        retry=setTimeout(connect,delay);delay=Math.min(5000,delay*2)
      }
    }
    connect()
    const timer=setInterval(()=>tick(Date.now()+clockOffset.current),300)
    return ()=>{stopped=true;clearTimeout(retry);clearTimeout(pending.current);clearInterval(timer);socket.current?.close();stopAudio()}
  },[room])
  useEffect(()=>{
    if(chatEnd.current) chatEnd.current.scrollTop=chatEnd.current.scrollHeight
  },[board?.chat.length,votePanel])
  async function enter(saved:Identity|null=null) {
    setError('');setBusy(true)
    try {
      const res=await fetch(joining?'/api/rooms/'+code.toUpperCase().trim()+'/join':'/api/rooms',
        {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,avatar,token:saved?.token,tabSession:true})})
      if(!res.ok){if(res.status===403 || res.status===404)forgetPlayer(code.trim(),saved);throw Error((await res.text()).slice(0,180))}
      const data=await res.json();cachePlayer(data.code,data);admitted.current=true;remember(data.code);history.replaceState(null,'',location.pathname);setRoom(data.code)
    } catch(e){setError(e instanceof Error?e.message:'Could not reach the room.')}
    finally {setBusy(false)}
  }
  function send(type:string,fields:Record<string,unknown>={}) {
    if(socket.current?.readyState!==WebSocket.OPEN || !board)return
    setError('');socket.current.send(JSON.stringify({type,turn:board.turn,...fields}))
  }
  function edit(text:string) {
    setClue(text);draft.current=text
    if(pending.current===undefined) pending.current=setTimeout(()=>{
      pending.current=undefined;send('draft',{text:draft.current})
    },320)
  }
  function exit() {
    if(board)send('leave')
    remember('');history.replaceState(null,'',location.pathname);onExit()
  }
  const me=board?.players.find(p=>p.id===board.me)
  const present=board?.players.filter(p=>!board.departed.includes(p.id)) || []
  const returning=joining?savedPlayers(code.trim()):[]
  const active=board?.players.filter(p=>p.active) || []
  const candidates=board?.runoffCandidates ?? []
  const runoff=candidates.length>0
  const choices=active.filter(p=>p.id!==board?.me && (!runoff || candidates.includes(p.id)))
  const writer=present.find(p=>p.id===board?.writer)
  const myTurn=board?.phase==='write' && board.writer===board.me
  const displayedClue=myTurn ? clue : board?.board.at(-1)?.entries.find(entry=>entry.id===writer?.id)?.text ?? ''
  const inGame=board && board.phase!=='lobby'
  const completed=board?.phase==='intermission' || board?.phase==='ended'
  // Choosing a clip plays it for the whole room straight away — there is no
  // separate "Play for room" step. In-game this panel sits opposite the
  // leaderboard (see .room-workspace); in the lobby it stays inline.
  const reactionPicker = !completed && board ? <>
    <details className="reaction-picker"><summary>Room reactions</summary><div className="room-reactions">
      <label>Sound clip<select aria-label="Sound clip" disabled={!connected} value={clip} onChange={e=>{
        const next=e.target.value
        if (isClip(next)) { setClip(next); send('reaction',{clip:next}) }
      }}>{Object.entries(clips).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <small>Choosing a clip plays it for the room.</small>
    </div></details>
    {reaction && <small role="status">{reaction}</small>}
  </> : null
  return <div className={inGame?'room-workspace':'room-entry'}>
    {inGame && <aside className="room-ranks" aria-label="Session leaderboard">
      <h2>Leaderboard</h2><small>Session points</small><RoomLeaderboard room={board}/>
    </aside>}
    <section className="private-room" data-vote-panel={board?.phase==='vote'?votePanel:undefined}>
    {!room?<><h1>{joining?'Join private room':'Create private room'}</h1>
      <p>Four to eight friends. One player draws a different but related topic. Write clues and vote to find them.</p>
      <form onSubmit={e=>{e.preventDefault();void enter()}}>
        {joining && <label>Room code<input autoCapitalize="characters" autoComplete="off" spellCheck={false} required pattern="[A-Za-z2-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/></label>}
        <label>Nickname<input autoComplete="nickname" required minLength={2} maxLength={20} value={name} onChange={e=>setName(e.target.value)}/></label>
        <Picker value={avatar} onChange={id=>{setAvatar(id);previewCharacter(id)}} en={en}/>
        <button disabled={busy || name.trim().length<2}>{busy?'Opening…':'Enter private lobby'}</button>
      </form>
      {returning.length>0 && <details><summary>Rejoin a saved player</summary><p>Rejoining moves that seat to this tab.</p>
        {returning.map(p=><button className="alt" key={p.id || p.name} disabled={busy} onClick={()=>void enter(p)}>Rejoin as {p.name} · {p.score} points</button>)}</details>}
    </>:!board?error?<h1>Connecting to room {room}…</h1>:<><PlayRoomLoader embedded messages={['Dealing secret topics…']}/><h1 className="sr-only">Connecting to room {room}…</h1></>:<>
      <div className="meta"><span>Room <strong>{room}</strong> · {present.length}/8 seats</span>
        {inGame && !completed && <GameDialog title="Leaderboard" trigger="Scores" triggerClass="alt scores-trigger"><small>Session points</small><RoomLeaderboard room={board}/></GameDialog>}
      </div>
      {board.phase==='lobby'?<><h1>Private lobby</h1>
        <p>Share the code or invite link. Players take turns in join order, with up to 60 seconds each. After the last clue, discuss and vote.</p>
        <button className="alt" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?room='+room);setCopied(true)}catch{setError('Share the room code '+room+' with your friends.')}}}>{copied?'Invite copied':'Copy invite'}</button>
        <ul className="roster">{present.map(p=><li key={p.id}><Portrait id={p.avatar}/><b>{p.name}</b><small>{p.id===board.host?'Host · ':''}{p.ready?'Ready':'Getting ready'}</small></li>)}</ul>
        {board.host===board.me?<div className="room-settings"><label>Rounds per game<select value={board.rounds} disabled={!connected} onChange={e=>send('settings',{rounds:Number(e.target.value)})}>{[1,3,5].map(n=><option key={n}>{n}</option>)}</select></label>
          <label>Clue mode<select value={board.mode} disabled={!connected} onChange={e=>send('settings',{mode:e.target.value})}><option value="free">Free clues</option><option value="question">Guided questions</option><option value="draw">Drawing</option></select></label></div>:<p>{board.rounds} rounds · {board.mode==='draw'?'Drawing':board.mode==='question'?'Guided questions':'Free clues'}</p>}
        <div className="actions lobby-actions"><button disabled={!connected} onClick={()=>send('ready')}>{me?.ready?'Unready':'Ready up'}</button>
          {board.host===board.me && <button disabled={!connected || active.length<4 || active.some(p=>!p.ready)} onClick={()=>send('start')}>Start match</button>}</div>
      </>:<>
        <p className="round-count">Game {board.game} · Round {board.step} of {board.rounds}</p>
        <h1>{board.phase==='ended'?'Final standings':board.phase==='intermission'?'Game complete':board.phase==='vote'?'Discuss & vote':board.mode==='draw'?'Draw your clue':'Live clue board'}</h1>
        {board.phase==='write' && <div ref={padRef} className="writer-stage" data-pad-mode={myTurn?'edit':'view'}>
          <div className="pad-heading">
            {writer && <Portrait id={writer.avatar}/>}
            <div><small>{myTurn?'Your turn':'Live view'}</small><h2>{writer?.name ?? 'Waiting for a writer'}</h2></div>
            {board.deadline>0 && <b className="timer" role="timer">{Math.max(0,Math.ceil((board.deadline-now)/1000))}s</b>}
          </div>
          {board.question && <p className="pad-question">{board.question}</p>}
          {board.mode==='draw' ? (myTurn
            ? <DrawingPad key={board.turn} own={drawing?.sketches[board.me]} enabled={connected}
                onInk={(key,stroke)=>send('ink',{key,stroke})} onLock={()=>send('lock_drawing')}/>
            : <LiveSketch name={writer?.name} sketch={writer && drawing?.sketches[writer.id]}/>)
            : <form onSubmit={event=>{
                event.preventDefault()
                if (!myTurn || !connected || !clue.trim()) return
                clearTimeout(pending.current);pending.current=undefined;send('submit',{text:clue})
              }}>
                <textarea className="writer-paper" aria-label={(writer?.name ?? 'Player')+'’s live writing pad'} maxLength={180}
                  readOnly={!myTurn || !connected} value={displayedClue} onChange={e=>edit(e.target.value)}
                  placeholder={myTurn?(board.mode==='question'?'Write your answer…':'Write your clue…'):'Waiting for the first words…'}/>
                <div className="composer-actions"><small>{displayedClue.length}/180</small>
                  {myTurn ? <button disabled={!connected || !clue.trim()}>Lock clue</button> : <small>Updates as they write</small>}</div>
              </form>}
        </div>}
        {board.news && <p className="stamp">{board.news}</p>}
        {completed?<div className="game-summary"><p>{board.result}</p>
          <div className="result-ranks"><h2>Session standings</h2><RoomLeaderboard room={board}/></div>
          {board.phase==='intermission' && (board.me===board.host?<div className="actions"><button disabled={!connected || board.players.length-board.departed.length<4} onClick={()=>send('continue')}>Continue · same settings</button><button disabled={!connected} className="alt" onClick={()=>send('finish')}>End session</button></div>:<p>The host can start the next game. Your points carry over.</p>)}
        </div>:me?.active?<div className={`private-brief${briefHighlight?' brief-highlight':''}`}>
            <div className="brief-heading"><small>Only you see this</small>
              <button type="button" className="brief-toggle" aria-label={briefHidden ? 'Show role and topic' : 'Hide role and topic'}
                title={briefHidden ? 'Show role and topic' : 'Hide role and topic'} onClick={()=>setBriefHidden(hidden=>!hidden)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                  {briefHidden && <path d="m3 3 18 18" strokeLinecap="round"/>}
                </svg>
                <span>{briefHidden ? 'Click to view' : 'Hide'}</span>
              </button></div>
            <dl>
              <div><dt>Your role</dt><dd className="role-tag" data-role={briefHidden ? undefined : board.role}>{briefHidden ? '••••••' : board.role}</dd></div>
              <div><dt>Your topic</dt><dd className="topic-tag">{briefHidden ? '••••••' : board.topic}</dd></div>
            </dl>
          </div>:<p className="caption">You’re spectating. You can vote in tiebreakers.</p>}
        {board.question && board.phase!=='write' && !completed && <blockquote className="round-question"><small>Shared question</small><strong>{board.question}</strong></blockquote>}
        {board.phase==='vote' && <div className="vote-switch" role="group" aria-label="Voting views">
          <button aria-pressed={votePanel==='ballot'} onClick={()=>setVotePanel('ballot')}>Ballot</button>
          {board.mode!=='draw' && <button aria-pressed={votePanel==='clues'} onClick={()=>setVotePanel('clues')}>Clues</button>}
          <button aria-pressed={votePanel==='chat'} onClick={()=>setVotePanel('chat')}>Chat</button>
        </div>}
        {board.phase==='vote' && <div className="vote-workspace">
          <div className="chat-panel"><h2>Room discussion</h2>
            <div className="chat-feed" ref={chatEnd} role="log" aria-label="Discussion messages" aria-live="polite">
              {!board.chat.length && <p className="empty-chat">Which clue made you suspicious?</p>}
              {board.chat.map(msg=>{const author=board.players.find(p=>p.id===msg.id)!;return <div className="chat-line" key={msg.id+msg.at}><Portrait id={author.avatar}/><div><b>{author.name}</b><p>{msg.text}</p></div></div>})}
            </div>
            {me?.active && <form className="message-compose" onSubmit={e=>{e.preventDefault();send('chat',{text:message});setMessage('')}}><label className="sr-only" htmlFor="room-message">Room chat</label><input id="room-message" maxLength={180} placeholder="Type a message…" value={message} onChange={e=>setMessage(e.target.value)}/><button disabled={!connected || !message.trim()}>Send</button></form>}
          </div>
          <div className="ballot-panel"><h2>{runoff?'Tiebreaker ballot':'Elimination ballot'}</h2><p>{board.voteCount} of {runoff?present.length:active.length} votes locked. {runoff?'Everyone in the room votes, including spectators.':'Every active player must vote.'}</p>
            {runoff && <p>Choose one of the tied players. A second tie goes to a random draw.</p>}
            {(me?.active || runoff) && (board.myVote?<p className="stamp">Vote locked · {board.players.find(p=>p.id===board.myVote)?.name}</p>:<><fieldset className="suspect-picker"><legend>{runoff?'Choose a tied player':'Choose a suspect'}</legend>{choices.map(p=><label key={p.id}><input type="radio" name="suspect" value={p.id} checked={suspect===p.id} onChange={()=>setSuspect(p.id)}/><Portrait id={p.avatar}/><span>{p.name}</span></label>)}</fieldset><button disabled={!connected || !choices.some(p=>p.id===suspect)} onClick={()=>send('vote',{target:suspect})}>Lock vote</button></>)}
          </div>
        </div>}
        {board.mode!=='draw' && <div className="player-clues"><h2>Player clues</h2>
        <div className="live-grid">{present.map(p=>{
          const entries=board.board.flatMap(r=>r.entries.filter(e=>e.id===p.id).map(e=>({...e,number:r.number})))
          const entry=entries.at(-1)
          const writing=board.phase==='write' && p.id===board.writer
          return <article key={p.id} className={writing?'writing':''}><div><Portrait id={p.avatar}/><strong>{p.name}</strong></div>
            <small className={writing?'turn-tag':undefined}>{!p.active?'Spectator':writing?(myTurn?'Your turn':'Current turn'):entry?.locked?'Clue locked':'Waiting for turn'}</small>
            <p className="current-clue">{entry?.text || (entry?.locked?'No clue':'…')}</p></article>
        })}</div>
        {board.board.length>1 && <details className="clue-history"><summary>Earlier clues ({board.board.length-1} rounds)</summary>
          {board.board.slice(0,-1).map(r=><div key={r.number}><h3>Writing round {r.number}</h3>{r.entries.map(e=><p key={e.id}>
            <b>{board.players.find(p=>p.id===e.id)?.name}</b> · {e.text || 'No clue'}</p>)}</div>)}</details>}</div>}
        <VoteBoard room={board}/>
        {!inGame && reactionPicker}
      </>}
      {!connected && <p role="status">Connection interrupted. Reconnecting…</p>}
    </>}
    {error && <p role="alert">{error}</p>}
    <button className="link" onClick={exit}>{room?'Leave room':'Return home'}</button>
  </section>
  {inGame && reactionPicker && <aside className="reaction-panel" aria-label="Room reactions">{reactionPicker}</aside>}
  </div>
}
