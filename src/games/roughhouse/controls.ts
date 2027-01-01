import type {Drive, FightAction, GrabInput} from '../../../shared/roughhouse/drop'

export type MouseMode = 'free' | 'locked' | 'blocked'
export type Input = {
  drive: (direction: Drive) => void
  fight: (action:FightAction) => void
  restart: () => void
  grab: (intent: GrabInput['intent'], yaw:number, pitch:number) => void
  mouseMode: (mode: MouseMode) => void
}

const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']

export function controls(canvas: HTMLCanvasElement, draw: () => void, input: Input) {
  const orbit = {yaw: 0, pitch: .268, radius: 7.7}
  const events = new AbortController()
  const {signal} = events
  const held = new Set<string>()
  let drag: {id: number, x: number, y: number, moved:boolean} | undefined
  let stickX = 0, stickY = 0
  let moving = false
  let requesting = false

  const locked = () => document.pointerLockElement === canvas
  const modal = () => !!document.querySelector('dialog[open]')
  function unlock() {
    requesting = false
    if (locked()) document.exitPointerLock()
  }
  function rejected() {
    requesting = false
    if (!signal.aborted && !locked()) input.mouseMode('blocked')
  }
  function toggle() {
    if (locked()) return unlock()
    if (requesting || modal()) return
    requesting = true
    try {
      const promise = canvas.requestPointerLock()
      promise?.catch(rejected)
    } catch {
      rejected()
    }
  }
  document.addEventListener('pointerlockerror', rejected, {signal})
  document.addEventListener('pointerlockchange', () => {
    if (locked() && (!requesting || modal() || document.hidden)) return unlock()
    requesting = false
    drag = undefined
    input.mouseMode(locked() ? 'locked' : 'free')
  }, {signal})

  function look(dx: number, dy: number) {
    // No yaw limit. Keep the eye just above the ground and short of flipping at the top.
    orbit.yaw = (orbit.yaw + dx) % (2 * Math.PI)
    orbit.pitch = Math.max(-.07, Math.min(1.4, orbit.pitch + dy))
    draw()
  }
  document.addEventListener('mousemove', e => {
    if (locked()) look(-e.movementX * .0036, e.movementY * .0036)
  }, {signal})
  canvas.addEventListener('pointerdown', e => {
    if (locked() || drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY, moved:false}
  }, {signal})
  canvas.addEventListener('pointermove', e => {
    if (locked() || drag?.id !== e.pointerId) return
    if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4) return
    drag.moved=true
    look((e.clientX - drag.x) * 4.2 / canvas.clientWidth, (e.clientY - drag.y) * 1.9 / canvas.clientHeight)
    drag.x = e.clientX
    drag.y = e.clientY
  }, {signal})
  canvas.addEventListener('lostpointercapture', e => {
    if (drag?.id === e.pointerId) drag = undefined
  }, {signal})
  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    orbit.radius = Math.min(11, Math.max(4, orbit.radius + Math.sign(e.deltaY) * .65))
    draw()
  }, {signal, passive: false})

  const axis = (one: string, two: string) => Number(held.has(one) || held.has(two))
  function send(jump = false) {
    const right = stickX + axis('KeyD','ArrowRight') - axis('KeyA','ArrowLeft')
    const back = stickY + axis('KeyS','ArrowDown') - axis('KeyW','ArrowUp')
    moving = !!(right || back)
    const c = Math.cos(orbit.yaw), s = Math.sin(orbit.yaw)
    input.drive({x: c*right + s*back, z: c*back - s*right, jump})
  }
  function stick(x: number, y: number) {
    stickX = x
    stickY = y
    // Subsequent thumb moves are sampled by the heartbeat, never at pointer event rate.
    if (!moving || (!x && !y)) send()
  }
  function use(intent:GrabInput['intent']) {
    if (!modal()) input.grab(intent,orbit.yaw,orbit.pitch)
  }
  canvas.addEventListener('pointerup', e=>{
    if (e.pointerType!=='mouse') return
    if (e.button===2) use('throw')
    if (e.button===0 && (locked() || (drag?.id===e.pointerId && !drag.moved))) use('grip')
  }, {signal})
  canvas.addEventListener('contextmenu', e=>e.preventDefault(), {signal})
  const heartbeat = window.setInterval(() => { if (moving) send() }, 66)
  function clear() {
    drag = undefined
    held.clear()
    stickX = stickY = 0
    if (moving) send()
    unlock()
  }
  window.addEventListener('blur', clear, {signal})
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear() }, {signal})
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || modal() || e.isComposing) return
    if (e.key === 'Escape') return unlock()
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea, select, [contenteditable]')) return
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && !locked() && !moving) return
    if (e.repeat) {
      if (moveKeys.includes(e.code) || e.code === 'Space') e.preventDefault()
      return
    }
    if (e.key.toLowerCase() === 'l') toggle()
    else if (e.key.toLowerCase() === 'r') input.restart()
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.fight('strike')
    else if (e.code === 'KeyQ') input.fight('push')
    else if (e.code === 'KeyE') use('grip')
    else if (e.code === 'KeyF') use('throw')
    else if (e.code === 'Space') send(true)
    else if (moveKeys.includes(e.code)) {
      if (e.target instanceof HTMLButtonElement) e.target.blur()
      held.add(e.code)
      send()
    } else return
    e.preventDefault()
  }, {signal})
  window.addEventListener('keyup', e => { if (held.delete(e.code)) send() }, {signal})

  return {
    orbit, toggle, clear, stick, use, fight: input.fight,
    jump: () => send(true),
    dispose() {
      clear()
      clearInterval(heartbeat)
      events.abort()
    }
  }
}
