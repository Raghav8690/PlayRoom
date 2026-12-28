// Replicated from the "Chain reaction loader" design mockup: cream ground,
// dark ink, Fredoka, a marble rolling into falling dominoes while a ghost,
// a 50/50 split and a gem appear in the same 5s loop.
export const loaderCss = `
.playroom-loader{position:fixed;inset:0;z-index:9999;width:100%;min-height:100vh;box-sizing:border-box;padding:32px 16px;background:#FFF9EC;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;font-family:'Fredoka Variable','Fredoka',system-ui,sans-serif;color:#1F1B2E;transition:opacity .25s ease}
.playroom-loader--delayed{opacity:0;visibility:hidden;animation:plr-show 0s linear .45s forwards}
.playroom-loader.playroom-loader--dismissed{animation:none;opacity:0;visibility:hidden;pointer-events:none}
.playroom-loader--ready{pointer-events:none}
.playroom-loader--embedded{position:relative;inset:auto;z-index:auto;min-height:0;padding:48px 16px}
.playroom-loader-scene{width:100%;max-width:820px;height:auto;overflow:hidden}
.playroom-loader-title{font-size:min(52px,12vw);font-weight:700;line-height:1;text-align:center}
.playroom-loader-messages{position:relative;width:100%;height:28px;font-size:20px;font-weight:500}
.playroom-loader-msg{position:absolute;inset:0;text-align:center;opacity:0}
.playroom-loader-messages--1 .playroom-loader-msg{opacity:1}
.playroom-loader-messages--2 .playroom-loader-msg:first-child{animation:plr-msg-a 5s linear infinite}
.playroom-loader-messages--2 .playroom-loader-msg:last-child{animation:plr-msg-b 5s linear infinite}
.playroom-loader-messages--3 .playroom-loader-msg:nth-child(1){animation:plr-msg-t1 5s linear infinite}
.playroom-loader-messages--3 .playroom-loader-msg:nth-child(2){animation:plr-msg-t2 5s linear infinite}
.playroom-loader-messages--3 .playroom-loader-msg:nth-child(3){animation:plr-msg-t3 5s linear infinite}
.playroom-loader-messages--4 .playroom-loader-msg:nth-child(1){animation:plr-m0 5s linear infinite}
.playroom-loader-messages--4 .playroom-loader-msg:nth-child(2){animation:plr-m1 5s linear infinite}
.playroom-loader-messages--4 .playroom-loader-msg:nth-child(3){animation:plr-m2 5s linear infinite}
.playroom-loader-messages--4 .playroom-loader-msg:nth-child(4){animation:plr-m3 5s linear infinite}
@keyframes plr-show{to{opacity:1;visibility:visible}}
@keyframes plr-roll{0%{transform:translateX(-140px);opacity:1}16%{transform:translateX(0)}20%{transform:translateX(-8px)}88%{transform:translateX(-8px);opacity:1}93%{transform:translateX(-8px);opacity:0}94%,99%{transform:translateX(-140px);opacity:0}100%{transform:translateX(-140px);opacity:1}}
@keyframes plr-spin{0%{transform:rotate(-360deg)}16%,100%{transform:rotate(0deg)}}
@keyframes plr-fall{0%,16%{transform:rotate(0deg)}23%,80%{transform:rotate(60deg)}86%,100%{transform:rotate(0deg)}}
@keyframes plr-last{0%,16%{transform:rotate(0deg)}23%,66%{transform:rotate(70deg)}74%,100%{transform:rotate(0deg)}}
@keyframes plr-slash{0%,49%{stroke-dashoffset:140;opacity:1}54%{stroke-dashoffset:0;opacity:1}62%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes plr-left{0%,52%{transform:translate(0,0) rotate(0deg)}62%,86%{transform:translate(-30px,0) rotate(-16deg)}93%,100%{transform:translate(0,0) rotate(0deg)}}
@keyframes plr-right{0%,52%{transform:translate(0,0) rotate(0deg)}62%,86%{transform:translate(30px,0) rotate(16deg)}93%,100%{transform:translate(0,0) rotate(0deg)}}
@keyframes plr-ghost{0%,55%{transform:translateY(0);opacity:0}66%{transform:translateY(-92px);opacity:1}72%{transform:translateY(-80px)}78%{transform:translateY(-96px)}86%{opacity:1}93%,100%{transform:translateY(-120px);opacity:0}}
@keyframes plr-gem{0%,56%{transform:scale(0);opacity:0}64%{transform:scale(1.25);opacity:1}70%,76%{transform:scale(1);opacity:1}82%,100%{transform:scale(2.2);opacity:0}}
@keyframes plr-m0{0%,16%{opacity:1}17%,99%{opacity:0}100%{opacity:1}}
@keyframes plr-m1{0%,16%{opacity:0}17%,50%{opacity:1}51%,100%{opacity:0}}
@keyframes plr-m2{0%,50%{opacity:0}51%,68%{opacity:1}69%,100%{opacity:0}}
@keyframes plr-m3{0%,68%{opacity:0}69%,99%{opacity:1}100%{opacity:0}}
@keyframes plr-msg-a{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes plr-msg-b{0%,49%{opacity:0}50%,100%{opacity:1}}
@keyframes plr-msg-t1{0%,33%{opacity:1}34%,100%{opacity:0}}
@keyframes plr-msg-t2{0%,33%{opacity:0}34%,66%{opacity:1}67%,100%{opacity:0}}
@keyframes plr-msg-t3{0%,66%{opacity:0}67%,100%{opacity:1}}
@media (prefers-reduced-motion: reduce){.playroom-loader,.playroom-loader *{animation:none!important}.playroom-loader-msg:first-child{opacity:1}}
`

export const loaderMessages: Record<string,string[]> = {
  '/': ['Rolling the marble…','Knocking over dominoes…','Slicing it 50/50…','Waking up your ghost…'],
  '/games/one-move/': ['Rolling the marble…','Knocking over dominoes…'],
  '/games/perfect-cut/': ['Slicing it 50/50…'],
  '/games/escape-your-past/': ['Waking up your ghost…'],
  '/games/fake-expert/': ['Dealing secret topics…'],
}

const dominoes = [
  {x:110, fill:'#FF5A4E', delay:0},
  {x:150, fill:'#FFC531', delay:0.22},
  {x:190, fill:'#17B890', delay:0.44},
  {x:230, fill:'#3B6CFF', delay:0.66},
  {x:270, fill:'#fff', delay:0.88},
  {x:310, fill:'#8B5CF6', delay:1.1},
  {x:350, fill:'#FF5A4E', delay:1.32},
]

export function PlayRoomLoader({messages, boot=false, delayed=false, embedded=false}:{messages:string[];boot?:boolean;delayed?:boolean;embedded?:boolean}) {
  const base = delayed ? 0.45 : 0
  const ease = 'cubic-bezier(.45,0,.55,1)'
  const anim = (name:string,delay:number,duration='5s',timing=ease) =>
    `${name} ${duration} ${timing} ${base+delay}s infinite`
  return <div id={boot?'playroom-loader':undefined}
    className={`playroom-loader${delayed?' playroom-loader--delayed':''}${embedded?' playroom-loader--embedded':''}`}
    role="status" aria-label="Loading PlayRoom">
    <style>{loaderCss}</style>
    <svg className="playroom-loader-scene" viewBox="0 0 640 280" aria-hidden="true">
      <rect x="0" y="251" width="640" height="6" rx="3" fill="#1F1B2E"/>
      {dominoes.map((d,i)=>(
        <g key={d.x} style={{transformOrigin:`${d.x+14}px 250px`,animation:anim(i===dominoes.length-1?'plr-last':'plr-fall',d.delay)}}>
          <rect x={d.x} y="180" width="14" height="70" rx="4" fill={d.fill} stroke="#1F1B2E" strokeWidth="2"/>
          {d.fill==='#fff'
            ? <text x={d.x+7} y="222" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1F1B2E">?</text>
            : <><circle cx={d.x+7} cy="198" r="3" fill="#fff"/><circle cx={d.x+7} cy="232" r="3" fill="#fff"/></>}
        </g>
      ))}
      <g style={{transform:'translateY(-92px)',animation:anim('plr-ghost',0,'5s','ease-in-out')}}>
        <path d="M450 204v-30a22 22 0 0 1 44 0v30l-7-6-8 7-7-7-7 7-8-7z" fill="#8B5CF6" stroke="#1F1B2E" strokeWidth="3"/>
        <circle cx="464" cy="172" r="5" fill="#fff"/><circle cx="480" cy="172" r="5" fill="#fff"/>
        <circle cx="465" cy="171" r="2.5" fill="#1F1B2E"/><circle cx="481" cy="171" r="2.5" fill="#1F1B2E"/>
      </g>
      <g style={{transformOrigin:'472px 250px',transform:'translate(-30px,0) rotate(-16deg)',animation:anim('plr-left',0)}}>
        <path d="M472 150A50 50 0 0 0 472 250Z" fill="#FFC531" stroke="#1F1B2E" strokeWidth="3" strokeLinejoin="round"/>
        <text x="449" y="207" textAnchor="middle" fontSize="20" fontWeight="700" fill="#1F1B2E">50</text>
      </g>
      <g style={{transformOrigin:'472px 250px',transform:'translate(30px,0) rotate(16deg)',animation:anim('plr-right',0)}}>
        <path d="M472 150A50 50 0 0 1 472 250Z" fill="#FFC531" stroke="#1F1B2E" strokeWidth="3" strokeLinejoin="round"/>
        <text x="495" y="207" textAnchor="middle" fontSize="20" fontWeight="700" fill="#1F1B2E">50</text>
      </g>
      <path d="M488 132L456 268" stroke="#FF5A4E" strokeWidth="6" strokeLinecap="round" strokeDasharray="140"
        style={{opacity:0,animation:anim('plr-slash',0,'5s','linear')}}/>
      <path d="M472 18l15 17-15 19-15-19z" fill="#17B890" stroke="#1F1B2E" strokeWidth="3" strokeLinejoin="round"
        style={{transformOrigin:'472px 36px',animation:anim('plr-gem',0)}}/>
      <g style={{animation:anim('plr-roll',0)}}>
        <g style={{transformOrigin:'92px 232px',animation:anim('plr-spin',0)}}>
          <circle cx="92" cy="232" r="18" fill="#3B6CFF"/>
          <circle cx="86" cy="227" r="3.5" fill="#fff"/><circle cx="99" cy="227" r="3.5" fill="#fff"/>
          <path d="M83 236q9 9 18 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
        </g>
      </g>
    </svg>
    <div className="playroom-loader-title">PlayRoom</div>
    <div className={`playroom-loader-messages playroom-loader-messages--${messages.length}`} aria-live="polite">
      {messages.map(message=><div className="playroom-loader-msg" key={message}>{message}</div>)}
    </div>
  </div>
}

let dismissed = false

// Removes the static boot splash (id="playroom-loader") once the game signals
// it is ready. A delayed splash (hub) that never became visible is removed
// immediately instead of fading in. Idempotent: level retries and remounts
// must never resurrect or re-dismiss it.
export function dismissBootLoader({minMs=950,showAfterMs=0}:{minMs?:number;showAfterMs?:number}={}) {
  if (dismissed) return
  dismissed = true
  const el = document.getElementById('playroom-loader')
  if (!el) return
  const elapsed = performance.now()
  if (elapsed < showAfterMs) { el.remove(); return }
  // The game is ready now: stop intercepting input immediately, but keep
  // the splash visible for the rest of the minimum display time so fast
  // loads do not flash it for a single frame.
  el.classList.add('playroom-loader--ready')
  const wait = Math.max(0, showAfterMs + minMs - elapsed)
  setTimeout(()=>{
    el.classList.add('playroom-loader--dismissed')
    setTimeout(()=>el.remove(),300)
  },wait)
}
