import type {DropSnapshot, FighterPose, MoveCommand} from '../../../shared/roughhouse/drop'

const tickMs = 1000/30
const predictionMs = 100
const interpolationTicks = 4

/** Sample two authoritative states behind the newest one. Hold the last pose through a gap. */
export class SnapshotBuffer {
  private samples: DropSnapshot[] = []
  private received = 0
  private cursor = -Infinity

  push(sample: DropSnapshot, now: number) {
    const previous = this.samples.at(-1)
    if (previous?.drop !== sample.drop || previous?.lobby?.phase !== sample.lobby?.phase) this.clear()
    this.samples.push(sample)
    if (this.samples.length > 8) this.samples.shift()
    this.received = now
  }

  blend(now: number) {
    const first = this.samples[0], last = this.samples.at(-1)
    if (!first || !last) return
    const wanted = last.tick + (now-this.received)/tickMs-interpolationTicks
    this.cursor = Math.max(first.tick, this.cursor, Math.min(last.tick,wanted))
    const next = this.samples.findIndex(sample=>sample.tick>=this.cursor)
    const before = this.samples[Math.max(0,next-1)]
    const after = this.samples[next]
    return {before,after,t:after.tick===before.tick ? 1 : (this.cursor-before.tick)/(after.tick-before.tick)}
  }

  clear() {
    this.samples = []
    this.cursor = -Infinity
  }
}

type TimedMove = MoveCommand & {at:number}
type Position = Pick<FighterPose,'x'|'y'|'z'>

export class LocalMovement {
  private pending: TimedMove[] = []
  private confirmed?: TimedMove

  send(move: MoveCommand, now: number) {
    this.pending.push({...move,at:now})
    if (this.pending.length>24) this.pending.shift()
  }

  acknowledge(sequence: number) {
    while (this.pending[0]?.sequence<=sequence) this.confirmed=this.pending.shift()
  }

  clear() {
    this.pending = []
    this.confirmed = undefined
  }

  predict(pose: FighterPose, received: number, now: number): Position {
    const {x,y,z} = pose
    if (!pose.active || pose.held!==null || pose.motion!=='idle') return {x,y,z}
    const oldest = this.pending[0]
    const start = Math.max(now-predictionMs, Math.min(received,oldest?.at ?? received))
    let cursor = start
    let direction = this.confirmed
    let dx=0, dz=0, vx=pose.vx, vz=pose.vz
    const integrate = (end:number) => {
      const seconds = Math.max(0,end-cursor)/1000
      const ax = direction?.x ?? 0, az = direction?.z ?? 0
      const speed = 5.1/Math.max(1,Math.hypot(ax,az))
      const deltaX=ax*speed-vx, deltaZ=az*speed-vz
      const accel=(pose.grounded ? .89 : .33)*30
      const weight=Math.min(1,accel*seconds/Math.max(.0001,Math.hypot(deltaX,deltaZ)))
      const nextX=vx+deltaX*weight, nextZ=vz+deltaZ*weight
      dx+=(vx+nextX)*seconds/2
      dz+=(vz+nextZ)*seconds/2
      vx=nextX
      vz=nextZ
      cursor=end
    }
    for (const move of this.pending) {
      integrate(Math.max(cursor,move.at))
      direction=move
    }
    integrate(now)
    const jump = pose.grounded && this.pending.find(move=>move.jump && now-move.at<=predictionMs)
    const seconds = (now-(jump ? jump.at : start))/1000
    const vy=jump ? 6.35 : pose.grounded ? 0 : pose.vy
    const dy=jump || !pose.grounded ? vy*seconds-9*seconds*seconds : 0
    const maxDistance = .48
    const scale=Math.min(1,maxDistance/Math.max(.0001,Math.hypot(dx,dz)))
    return {x:x+dx*scale,y:y+Math.max(-.2,Math.min(.48,dy)),z:z+dz*scale}
  }
}
