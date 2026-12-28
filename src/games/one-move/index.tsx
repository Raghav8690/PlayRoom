import {Instructions} from './guide.tsx'
import {useEffect,useReducer,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GameDialog} from '../../GameDialog'
import {SiteFooter} from '../../SiteFooter'
import {SiteServices} from '../../SiteServices'
import {Arena} from './Arena.tsx'
import {boards,challenge,maxScore,path} from './boards.ts'
import {Round,LIMIT} from './round.ts'
import {faces} from './faces.ts'
import {Faces,Levels,Portrait,Skip} from './Pickers.tsx'
import {complete,loadProgress,unlocked,type Progress} from './progress.ts'
import {read,save,silence,sound} from './device.ts'
import {dismissBootLoader} from '../../loader/PlayRoomLoader'
import '@fontsource-variable/fredoka'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import './game.css'

const icons={
  back:<path d="M20 12H4m7-7-7 7 7 7"/>,
  menu:<path d="m6 9 6 6 6-6"/>,
  next:<path d="m9 5 7 7-7 7"/>,
  mute:<path d="M3 9h4l5-5v16l-5-5H3z M16 10l5 5m-5 0 5-5"/>,
  sound:<><path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 9q3 3 0 6m3-10q7 7 0 14"/></>,
  launch:<path d="m5 3 15 9-15 9z" fill="currentColor"/>,
  retry:<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>,
  star:<path d="m12 1 3.4 7 7.6 1-5.5 5.6 1.3 7.5L12 18.5l-6.8 3.6 1.3-7.5L1 9l7.6-1z" fill="#ffcf34"/>,
  share:<path d="M12 16V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2"/>
}
function Icon({name}:{name:keyof typeof icons}) {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

function Guide() {
  return <GameDialog title="How to play" trigger="How to play" triggerClass="help">
    <Instructions/>
  </GameDialog>
}

function Share({round}:{round:Round}) {
  const [status,setStatus]=useState('')
  const url=location.origin+path(round.index,round.score,round.seed)
  async function share() {
    const text='One move, '+round.hits.length+' hits and '+round.score+' points on '+boards[round.index].name+'. Can you beat it?'
    try {
      if(navigator.share) {
        await navigator.share({title:'One Move · PlayRoom',text,url})
        return
      }
    } catch(error) {
      if(error instanceof Error && error.name==='AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Link copied!')
    } catch { setStatus('Copy the link below') }
  }
  return <>
    <button className="share" onClick={share}><Icon name="share"/>{status || 'Challenge a friend'}</button>
    {status==='Copy the link below' && <input aria-label="Challenge link" readOnly value={url} onFocus={e=>e.currentTarget.select()}/>}
  </>
}

type LevelState={
  index:number
  attempt:number
  angle?:number
  seed?:number
  target?:number
}

function Level({level,muted,progress,choose,skip,retry,best,finish}:{
  level:LevelState;muted:boolean;progress:Progress;choose:(i:number)=>void;skip:()=>void
  retry:(angle:number)=>void;best:number;finish:(round:Round)=>void
}) {
  const {index,target}=level,board=boards[index]
  const [round]=useState(()=>new Round(index,level.seed??crypto.getRandomValues(new Uint32Array(1))[0]))
  const [angle,aim]=useState(level.angle??board.aim)
  const [,update]=useReducer(n=>n+1,0)
  const [result,setResult]=useState(false)
  const [newBest,setNewBest]=useState(false)
  const [picker,setPicker]=useState<'levels'|'faces'>()
  const [face,setFace]=useState(()=>{
    const saved=read('face')
    return Math.max(0,faces.findIndex(f=>f.name===saved))
  })
  const active=round.started && !result
  const last=index===boards.length-1
  const next=()=>choose(last?0:index+1)
  const close=()=>setPicker(undefined)
  function select(i:number) {
    setFace(i)
    save('face',faces[i].name)
    close()
  }
  function launch(degrees:number) {
    if(!round.launch(degrees)) return
    if(!muted) sound('launch')
    aim(degrees)
    update()
  }
  function reveal() {
    if(!muted) sound(round.cleared?'win':'end')
    setNewBest(round.score>best)
    setResult(true)
    finish(round)
  }
  return <main className={round.started?'playing':''}>
    <section className="selector" aria-label="Level controls">
      <button className="portrait" aria-label="Choose face" aria-haspopup="dialog" onClick={()=>setPicker('faces')}>
        <Portrait face={face}/>
      </button>
      <div>
        <small>Level {index+1} / {boards.length}</small>
        <h2><button className="name" aria-label="Choose level" aria-haspopup="dialog" disabled={active}
          onClick={()=>setPicker('levels')}>{board.name}<Icon name="menu"/></button></h2>
      </div>
      {active ? <span className="clock">{Math.ceil((LIMIT-round.tick)/120)}s</span>
        : last ? <button onClick={()=>setPicker('levels')}>Levels</button>
        : index<unlocked(progress) ? <button onClick={next} aria-label="Next level"><Icon name="next"/></button>
        : <Skip level={index+1} advance={skip}/>}
    </section>
    {picker==='faces' && <Faces current={face} select={select} close={close}/>}
    {picker==='levels' && <Levels current={index} progress={progress} choose={choose} close={close}/>}
    <section className="stats" aria-label="Scoreboard">
      <div className={round.cleared?'hit cleared':'hit'}><small>Hits</small>
        <b>{round.hits.length} / {board.goal}</b>
        <i style={{width:Math.min(100,round.hits.length/board.goal*100)+'%'}}/>
      </div>
      <div><small>Score</small><b>{round.score}</b></div>
      <div><small>Combo</small><b>{round.combo}×</b></div>
    </section>
    <div className="field">
      <Arena {...{round,angle,aim,launch,update,muted,face}} finish={reveal}/>
      {result && <section className="summary" aria-label="Result">
        <div className="ticket">
          <small>{board.name} · {round.hits.length} / {board.goal} hits</small>
          <h2 role="status">{round.cleared?'Board cleared!':(board.goal-round.hits.length)+' more to go!'}</h2>
          <strong>{round.score} pts</strong>
          <p>Best combo {round.bestCombo}× {newBest && ' · New best!'}</p>
          {target!==undefined && <p>{round.score>target?'Target beaten!':round.score===target?'Tie!':'Target to beat'} · {target} pts</p>}
          <div className="options">
            <button className={round.cleared?'':'primary'} onClick={()=>retry(angle)}><Icon name="retry"/>Retry</button>
            {round.cleared && <button className="primary" onClick={next}>{last?'Level 1':'Next'}<Icon name="next"/></button>}
          </div>
          <Share round={round}/>
        </div>
      </section>}
    </div>
    <div className="details">
      <span><Icon name="star"/>Best {best}</span>
      <span className={target===undefined?'solo':'target'}>{target===undefined?'One shot only':'Beat '+target+' pts'}</span>
    </div>
    <div className="actions">
      <p id="controls">{result?round.cleared?'Great shot!':'Try another angle.'
        :round.started?round.cleared?'Goal reached!':'Watch the chain reaction…'
        :<>Drag to aim · Release <span>or use ← → and Space</span></>}</p>
      {!round.started && <button className="primary" onClick={()=>launch(angle)}><Icon name="launch"/>Launch <span>{angle}°</span></button>}
      {active && <button onClick={()=>retry(angle)}><Icon name="retry"/>Reset</button>}
    </div>
  </main>
}

function App() {
  const [progress,setProgress]=useState(()=>loadProgress(read('progress')))
  const [invite]=useState(()=>challenge(location.search))
  const [level,setLevel]=useState<LevelState>(()=>{
    const available=unlocked(progress)
    if(!location.search || invite.index>available) return {index:available,attempt:0}
    return {...invite,attempt:0}
  })
  const [bests,setBests]=useState(()=>boards.map((_,i)=>{
    const best=Number(read('best:'+i))
    return Number.isInteger(best) && best>=0 && best<=maxScore(i) ? best : 0
  }))
  const [muted,setMuted]=useState(()=>read('muted')==='true')
  useEffect(()=>silence,[])
  useEffect(()=>{dismissBootLoader()},[])
  function mark(status:Progress[number]) {
    const next=complete(progress,level.index,status)
    save('progress',JSON.stringify(next))
    setProgress(next)
    return next
  }
  function open(index:number,unlocks:Progress) {
    if(index<0 || index>unlocked(unlocks)) return
    const board=invite.index===index?invite:{index,target:undefined,seed:undefined}
    history.replaceState(null,'',path(index,board.target,board.seed))
    setLevel({...board,attempt:level.attempt+1})
  }
  function skip() {
    open(level.index+1,mark('skipped'))
  }
  function retry(angle:number) {
    setLevel({...level,attempt:level.attempt+1,angle})
  }
  function finish(round:Round) {
    if(round.cleared) mark('cleared')
    if(round.score>bests[level.index]) {
      save('best:'+level.index,String(round.score))
      setBests(previous=>previous.map((v,i)=>i===level.index?round.score:v))
    }
  }
  function toggle() {
    if(!muted) silence()
    else sound('hit')
    save('muted',String(!muted))
    setMuted(!muted)
  }
  return <>
    <header>
      <a href="/" aria-label="All games"><Icon name="back"/><span>All games</span></a>
      <h1>One <em>Move</em></h1>
      <nav><Guide/><button onClick={toggle} aria-label={muted?'Turn sound on':'Mute sound'}><Icon name={muted?'mute':'sound'}/></button></nav>
    </header>
    <Level key={level.attempt} {...{level,progress,muted,skip,retry,finish}} choose={index=>open(index,progress)} best={bests[level.index]}/>
    {invite.index>unlocked(progress) && <p className="pending" role="status">
      Level {invite.index+1} is locked. Clear or skip earlier levels to open it.
    </p>}
    <SiteFooter/><SiteServices/>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
