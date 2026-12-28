import {boards, BOOST, TARGET} from './boards.ts'
import {powers, type Power} from './simulation.ts'
import {Icon} from './icons.tsx'

export function Pickups() {
  return <div className="pickups">
    {(Object.keys(powers) as Power[]).map(kind => {
      const power = powers[kind]
      return <div key={kind}>
        <i className={kind}><Icon name={kind}/></i>
        <span><b>{power.name} · {power.duration} s</b><small>{power.effect}.</small></span>
      </div>
    })}
    <div><Icon name="block"/><span><b>Barriers</b><small>Angry blocks stay put on this board. Slide around them. Ghosts pass through.</small></span></div>
  </div>
}

export function Instructions() {
  return <>
    <ol className="instructions">
      <li><b>Move your emoji.</b> Drag the joystick, drag on the board or use WASD or the arrow keys. Tap ••• or press P or Escape to pause.</li>
      <li><b>Hold to boost.</b> Hold Boost with a second thumb, or hold Shift or Space while moving. Go {Math.round((BOOST-1)*100)}% faster. Release to slow down. Ghosts replay boosted moves too.</li>
      <li><b>Collect {TARGET} diamonds per board.</b> Each gives 10 points. The mint bar shows your progress. As you collect more, diamonds refill more slowly and blocks arrive faster.</li>
      <li><b>Dodge your past self.</b> Every 10 seconds, another ghost repeats your last route. Dashed circles warn where ghosts will appear. Start with one ghost at a time. More can join as you collect diamonds, up to six. Later waves move more slowly.</li>
      <li><b>Take the gold tunnel.</b> At {TARGET} diamonds, steer into the spiral on a random edge. Leave the blocks and ghosts behind. Keep your score and get five clear seconds.</li>
      <li><b>Stay alive.</b> A ghost catches you on contact unless you’re invisible. Longest time wins. Points break ties.</li>
    </ol>
    <h3>Power-ups &amp; barriers</h3>
    <p>From the first ghost, touch a glowing power to activate it. The two powers alternate every 10 seconds until the tunnel opens. After that, only Invisibility appears. Watch the timer and get clear before invisibility ends.</p>
    <Pickups/>
    <h3>Five boards, one run</h3>
    <ol className="instructions">
      {boards.map(board=><li key={board.name}><b>{board.name}.</b> {board.tip}</li>)}
    </ol>
    <p>Walls push you inward safely. Watch for arrows before a gust. After Chaos Core the boards repeat and blocks arrive faster.</p>
  </>
}
