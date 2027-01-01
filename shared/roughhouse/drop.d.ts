/** A complete sample. A missed update never needs a delta replay. */
export type DropSnapshot = {
  tick: number
  inputAck?: number
  duel?: Duel
  lobby?: {
    code: string
    ready: boolean[]
    occupied: number[]
    capacity: number
    host: number | null
    reconnecting: number[]
    suspended: boolean
    phase: 'waiting' | 'countdown' | 'playing' | 'result'
    countdown: number
    elapsedSeconds: number
    round: number
    score: number[]
    result: number | 'draw' | null
    matchOver: boolean
  }
  drop: number
  seat: number
  x: number
  z: number
  stars: number
  height: number
  settled: boolean
  observers: number
  basket: number
  riding: 'carousel' | 'balloon' | 'slide' | null
  held: number | null
  nearby: number | null
  props: (PropPose | null)[]
}

/** Desired horizontal direction and a one-shot jump. Never a position. */
export type Drive = {x: number, z: number, jump: boolean}
export type InputStamp = {sequence: number, drop: number}
export type MoveCommand = Drive & InputStamp
export type PropPose = [number, number, number, number, number, number, number]
export type GrabInput = {intent:'grip'|'throw', yaw:number, pitch:number}
export type GrabCommand = GrabInput & InputStamp
export type ToyAction = {action: 'pick' | 'throw' | 'put', id: number, yaw: number, pitch: number}

export type FightAction = 'push' | 'lift' | 'strike'
export type FightCommand = {action:FightAction} & InputStamp
export type FighterPose = {
  x:number, y:number, z:number, yaw:number, grounded:boolean,
  active:boolean,
  vx:number, vy:number, vz:number,
  held:number|null
  nextStrike:'punch'|'kick'
  motion:'punch'|'kick'|'thrown'|'roll'|'idle'|'throw'|'push'|'hit'|'carry'|'held'|'escape'|'reach',
  age:number, cooldown:number
}
export type Duel = {
  canLift:boolean, fighters:FighterPose[], secure:boolean, raised:boolean, grip:number, bot:boolean, close:boolean,
  opponent?:number
}
