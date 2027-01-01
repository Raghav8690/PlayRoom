import {Instructions} from './guide.tsx'
import {useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GameDialog} from '../../GameDialog'
import {SiteFooter} from '../../SiteFooter'
import {SiteServices} from '../../SiteServices'
import {Board} from './Board.tsx'
import {Share} from './Share.tsx'
import {chime,read,record,records,save,silence} from './device.ts'
import {colors} from './paint.ts'
import {challenge,dailySeed,path,percentages,type Cut} from './rules.ts'
import {deal,originalShapeCount,shapes} from './shapes.ts'
import {dismissBootLoader} from '../../loader/PlayRoomLoader'
import '@fontsource-variable/fredoka'
import '@fontsource/archivo-black/latin.css'
import '@fontsource-variable/nunito'
import './game.css'

const icons={
  back:<path d="M20 12H4m7-7-7 7 7 7"/>,
  next:<path d="M4 12h16m-7-7 7 7-7 7"/>,
  sound:<><path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 9q3 3 0 6m3-10q7 7 0 14"/></>,
  mute:<path d="M3 9h4l5-5v16l-5-5H3z M16 10l5 5m-5 0 5-5"/>,
  help:<><circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17h.01"/></>,
  scissors:<><circle cx="5" cy="6" r="3.5" fill="#ff8565"/><circle cx="5" cy="18" r="3.5" fill="#ff8565"/><path d="m8 8 14 11M8 16 22 5"/></>,
  trophy:<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10" fill="#ffd34e"/>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 15h.01M12 15h.01M16 15h.01"/></>,
  retry:<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>,
  practice:<><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>
}
function Icon({name}:{name:keyof typeof icons}) {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

function Guide() {
  return <GameDialog triggerClass="help" title="How to play" trigger={<><Icon name="help"/>How to play</>}>
    <Instructions/>
  </GameDialog>
}

function Game() {
  const [initial]=useState(()=>challenge(location.search))
  const [round,setRound]=useState(initial)
  const {seed,single,target,version}=round
  const pieces=useMemo(()=>deal(seed,single,version),[seed,single,version])
  const practiceCount=version===1?originalShapeCount:shapes.length
  const [index,setIndex]=useState(0)
  const [cuts,setCuts]=useState<Cut[]>([])
  const [miss,setMiss]=useState(false)
  const [sound,setSound]=useState(()=>read('sound')!=='off')
  const [best,setBest]=useState(records)
  const shape=pieces[index], result=cuts[index] as Cut|undefined
  const total=cuts.reduce((sum,c)=>sum+c.score,0)
  const done=cuts.length===pieces.length
  const difference=target===undefined?undefined:Number(total.toFixed(2))-target
  const otherDay=!single && seed!==dailySeed()
  useEffect(()=>{
    document.addEventListener('visibilitychange',silence)
    return ()=>{document.removeEventListener('visibilitychange',silence); silence()}
  },[])
  useEffect(()=>{dismissBootLoader()},[])

  function start(nextSeed:number,nextSingle:boolean) {
    history.replaceState(null,'',path(nextSeed,nextSingle))
    setRound({seed:nextSeed,single:nextSingle,target:undefined,version:2})
    retry()
  }
  function retry() {
    setMiss(false)
    setCuts([])
    setIndex(0)
  }
  function turn(step:number) {
    start((seed%practiceCount+step+shapes.length)%shapes.length,true)
  }
  function submit(c:Cut) {
    if(result) return
    setCuts([...cuts,c])
    setBest(record(best,c.score,!single && index===4?total+c.score:undefined))
    if(sound) chime(c.score)
    setMiss(false)
  }
  function toggle() {
    setSound(!sound)
    save('sound',sound?'off':'on')
    if(sound) silence()
    else chime(90)
  }

  return <>
    <header>
      <a aria-label="All games" href="/"><Icon name="back"/><span>All games</span></a>
      <h1><Icon name="scissors"/>Perfect Cut</h1>
      <div className="tools">
        <button className="sound" aria-label={sound?'Sound on':'Sound off'} aria-pressed={sound} onClick={toggle}>
          <Icon name={sound?'sound':'mute'}/>
        </button>
        <Guide/>
      </div>
    </header>
    <main className={single?'practice':'five'}>
      <Board key={seed+'-'+single+'-'+index} shape={shape} result={result} onCut={submit}
        onMiss={()=>{setMiss(true);if(sound) chime(-1)}}/>
      <div className="modes">
        <button aria-pressed={!single} onClick={()=>{if(single) start(dailySeed(),false)}}>
          <Icon name="calendar"/>{otherDay?'Shared five':'Daily five'}
        </button>
        <button aria-pressed={single} onClick={()=>{if(!single) start(0,true)}}>
          <Icon name="practice"/>Practice
        </button>
      </div>
      <section className="summary" aria-label="Progress">
        <div className="stats">
          <span>{single?'Shape '+(seed%practiceCount+1)+' / '+practiceCount:
            (otherDay?'Challenge':'Cut')+' '+(index+1)+' / 5'}</span>
          <span>Score <strong>{total.toFixed(2)}</strong> / {single?100:500}</span>
        </div>
        {single ? <div className="browse">
          <button aria-label="Previous practice shape" onClick={()=>turn(-1)}><Icon name="back"/></button>
          <b>{shape.name}</b>
          <button aria-label="Next practice shape" onClick={()=>turn(1)}><Icon name="next"/></button>
        </div> : <ol className="progress">{pieces.map((piece,i)=>
          <li key={piece.name} aria-current={i===index?'step':undefined} aria-label={piece.name}>
            {cuts[i]?cuts[i].score.toFixed(2):<svg viewBox="30 30 340 340" aria-hidden="true">
              <polygon points={piece.points.join(' ')} fill={piece.color} stroke="#211c32" strokeWidth="16" strokeLinejoin="round"/>
            </svg>}
          </li>)}</ol>}
        {target!==undefined && <p className="target">Friend’s target · {target.toFixed(2)}</p>}
      </section>
      <section className="feedback" aria-live="polite">
        {result ? <>
          <div className="split">{percentages(result.percent).map((p,i)=>
            <b key={i} style={{background:colors[i]}}>{p}</b>)}</div>
          <h2 className="result">{done && !single?'Total '+total.toFixed(2):result.score.toFixed(2)+' points'}</h2>
          <p>{done && difference!==undefined ?
            difference>0?'You beat the target!':difference===0?'It’s a tie!':'Your friend wins this time.' :
            result.score.toFixed(2)==='100.00'?'Perfect cut!':result.score>=98?'So close to perfect!':
            result.score>=90?'Nicely balanced!':'Aim closer to the middle.'}</p>
          <div className="actions">
            {single && <button onClick={retry}><Icon name="retry"/>Retry</button>}
            <button className="primary" onClick={()=>single?turn(1):done?retry():setIndex(index+1)}>
              {single?'Next shape':done?'Play again':'Next cut'}<Icon name={done && !single?'retry':'next'}/>
            </button>
          </div>
          {done && <Share {...{shape,result,total,seed,single,version}}/>}
        </> : <>
          <h2>{miss?'Try that again':<>Aim for <span>50/50</span></>}</h2>
          <p>{miss?'Cross every part of the shape. Start and finish in the empty space.':
            'Start outside the shape. Drag through it and release on the other side.'}</p>
        </>}
      </section>
      <div className="footer">
        <GameDialog title="Personal best" triggerClass="best" trigger={<><Icon name="trophy"/>Best {(single?best.cut:best.five).toFixed(2)}</>}>
          <p>Best cut · {best.cut.toFixed(2)} / 100</p>
          <p>Best five · {best.five.toFixed(2)} / 500</p>
          <button onClick={()=>{
            if(confirm('Clear both Perfect Cut records on this device?')) {
              save('cut','0');save('five','0');setBest({cut:0,five:0})
            }
          }}>Reset records</button>
        </GameDialog>
        {!single && !done && cuts.length>0 && <button className="restart" onClick={retry}><Icon name="retry"/>Restart five</button>}
        {otherDay && <button onClick={()=>start(dailySeed(),false)}>Today’s five</button>}
      </div>
    </main>
    <SiteFooter/><SiteServices/>
  </>
}
createRoot(document.getElementById('root')!).render(<Game/>)
