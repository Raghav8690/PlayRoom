import {Room, type AuthContext, type Client} from '@colyseus/core'
import {randomBytes} from 'node:crypto'
import type {Drive, DropSnapshot, FightAction, GrabInput, ToyAction} from '../../../shared/roughhouse/drop.js'
import {roomSeats} from './course.js'
import {DropWorld, tickRate} from './physics.js'

export const browserOrigin = 'http://127.0.0.1:5190'
const activeCodes = new Set<string>()
const countdownTicks = tickRate * 3
const winningScore = 3

// Allow the local browser harness and the origin-less Node test clients.
export function allowed(headers: Headers) {
  return !headers.has('origin') || headers.get('origin') === browserOrigin
}

export class DropRoom extends Room {
  maxClients = 2
  maxMessagesPerSecond = 48
  private simulation!: DropWorld
  private driver?: Client

  private slots = new Map<string,number>()
  protected readonly privateSpar: boolean = false
  private readySeats = roomSeats.map(() => false)
  private startsAt: number | null = null
  private startedAt: number | null = null
  private round = 1
  private score = roomSeats.map(() => 0)
  private result: NonNullable<DropSnapshot['lobby']>['result'] = null

  onJoin(client:Client) {
    const occupied = this.occupied
    const seat = roomSeats.findIndex((_, i) => !occupied.includes(i))
    this.slots.set(client.sessionId, seat)
    if (this.privateSpar) this.resetRoster()
  }

  static async onAuth(_token: string, _options: unknown, context: AuthContext) {
    return allowed(context.headers)
  }

  onCreate() {
    if (this.privateSpar) {
      let code: string
      do {
        code = 'RH-' + randomBytes(5).toString('hex').toUpperCase()
      } while (activeCodes.has(code))
      this.roomId = code
      activeCodes.add(code)
      void this.setPrivate()
    }
    const sim = this.simulation = new DropWorld(!this.privateSpar)
    this.onMessage('ready', (client, ready: unknown) => {
      const seat = this.slots.get(client.sessionId)
      if (!this.privateSpar || seat === undefined || this.startedAt !== null || typeof ready !== 'boolean') return
      this.readySeats[seat] = ready
      if (!ready) this.startsAt = null
    })
    this.onMessage('continue', (client, roundDrop: unknown) => {
      const seat = this.slots.get(client.sessionId)
      if (!this.privateSpar || this.result === null || seat === undefined || roundDrop !== sim.drop) return
      this.readySeats[seat] = true
      if (!this.allReady) return
      if (this.matchOver) {
        this.score.fill(0)
        this.round = 1
      } else this.round++
      // All humans already opted in. Keep them ready for the next countdown.
      this.result = this.startsAt = this.startedAt = null
      sim.reset()
    })
    this.onMessage('spar', (_,enabled:unknown)=>{
      if (!this.privateSpar && typeof enabled==='boolean') sim.setSpar(enabled)
    })
    this.onMessage('fight', (client,action:FightAction)=>{
      const seat=this.slots.get(client.sessionId)
      if (seat!==undefined && this.canPlay && sim.spar?.fighters[seat].body.isEnabled()) sim.spar.act(seat,action)
    })
    this.onMessage('drop', () => { if (!this.privateSpar) sim.reset() })
    this.onMessage('practice', (_, seat:unknown) => {
      if (!this.privateSpar && !sim.spar && (seat===0 || seat===1) && seat!==sim.seat && sim.settled) sim.reset(seat)
    })
    this.onMessage('grab', (client,input:GrabInput)=>{
      const seat=this.slots.get(client.sessionId)
      if (seat!==undefined && this.canPlay) sim.grab(seat,input)
    })
    this.onMessage('toy', (_, action:ToyAction) => !this.privateSpar && !sim.spar && sim.props.use(action))
    this.onMessage('drive', (client, input: Drive) => {
      if (!this.canPlay || !Number.isFinite(input?.x) || !Number.isFinite(input?.z)) return
      if (sim.spar) {
        const seat=this.slots.get(client.sessionId)
        if (seat!==undefined && sim.spar.fighters[seat].body.isEnabled()) sim.spar.drive(seat,input)
        return
      }
      // The lab shares a single toy. A spectator's idle input must not stop its driver.
      if (!input.x && !input.z && !input.jump && this.driver !== client) return
      this.driver = client
      sim.drive(input.x, input.z, input.jump === true)
    })
    this.setFixedTimestep(() => {
      sim.bot = this.privateSpar
        ? (this.canPlay ? this.botSeat : -1)
        : (this.slots.size === 1 ? this.botSeat : -1)
      if (this.result === null) sim.step()
      if (this.privateSpar) {
        if (sim.settled && !sim.spar) sim.setSpar(true)
        if (this.startedAt === null && sim.spar && sim.settled && this.allReady) {
          this.startsAt ??= sim.tick + countdownTicks
          if (sim.tick >= this.startsAt) {
            this.startedAt = sim.tick
            void this.lock()
          }
        }
        if (this.canPlay && sim.spar) {
          sim.fallenFighters.forEach((fallen, seat) => {
            if (fallen) sim.spar!.eliminate(seat, sim.tick)
          })
          const survivors = sim.spar.fighters.flatMap((fighter, seat) => fighter.body.isEnabled() ? [seat] : [])
          if (survivors.length <= 1) {
            this.result = survivors.length ? survivors[0] : 'draw'
            if (survivors.length) this.score[survivors[0]]++
            this.readySeats.fill(false)
            for (const seat of this.slots.values()) sim.spar.releaseInput(seat)
          }
        }
      }
      if (this.privateSpar && !sim.spar) return
      if (sim.tick % 2 === 0 || this.result !== null) {
        const {x, y, z} = sim.position
        const snapshot: DropSnapshot = {
          tick: sim.tick, drop: sim.drop, seat: sim.seat, height: y, stars: sim.stars, x, z,
          basket: sim.rides.height, riding: sim.rides.riding,
          held: sim.props.held, nearby: sim.spar ? null : sim.props.nearby, props: sim.props.poses(),
          settled: sim.settled, observers: this.clients.length
        }
        if (this.privateSpar) snapshot.lobby = {
          code: this.roomId,
          ready: this.readySeats,
          occupied: this.occupied, capacity: this.maxClients,
          phase: this.result !== null ? 'result' : this.startedAt !== null ? 'playing'
            : this.startsAt !== null ? 'countdown' : 'waiting',
          countdown: this.startsAt === null ? 0 : Math.max(0, Math.ceil((this.startsAt - sim.tick) / tickRate)),
          elapsedSeconds: this.startedAt === null ? 0 : Math.floor((sim.tick - this.startedAt) / tickRate),
          round: this.round, score: this.score, result: this.result, matchOver: this.matchOver
        }
        if (!sim.spar) this.broadcast('snapshot', snapshot)
        else {
          for (const client of this.clients) {
            const seat=this.slots.get(client.sessionId)!
            const duel=sim.spar.snapshot(this.botSeat>=0, seat)
            const f=duel.fighters[seat]
            const canLift=sim.spar.canLift(seat)
            const body=sim.spar.fighters[seat].body
            const nearby=!f.active || canLift || ['held','escape','carry','roll','thrown'].includes(f.motion)
              ? null : sim.props.near(body)
            client.send('snapshot',{...snapshot,duel:{...duel,canLift},seat,x:f.x,z:f.z,height:f.y,
              settled:f.grounded,nearby,held:f.held})
          }
        }
      }
    }, tickRate)
    // Disable automatic patches only after the simulation owns the clock.
    // Doing this in a field initializer starts a second timer that consumes elapsed time.
    this.patchRate = null
  }

  async onDrop(client: Client) {
    if (this.privateSpar) return
    this.stop(client)
    try {
      await this.allowReconnection(client, 15)
    } catch {
      this.slots.delete(client.sessionId)
    }
  }

  onLeave(client: Client) {
    this.stop(client)
    this.slots.delete(client.sessionId)
    if (this.privateSpar) {
      this.resetRoster()
      void this.unlock()
    }
  }

  private get occupied() {
    return [...this.slots.values()].sort((a,b)=>a-b)
  }

  private get allReady() {
    return this.slots.size > 0 && this.occupied.every(seat => this.readySeats[seat])
  }

  private get botSeat() {
    return this.slots.size === 1 ? (this.occupied[0] === 0 ? 1 : 0) : -1
  }

  private resetRoster() {
    const seats = this.occupied
    if (this.botSeat >= 0) seats.push(this.botSeat)
    this.readySeats.fill(false)
    this.score.fill(0)
    this.round = 1
    this.result = this.startsAt = this.startedAt = null
    this.simulation.setRoomFighters(seats)
  }

  private get canPlay() {
    return !this.privateSpar || (this.startedAt !== null && this.result === null)
  }

  private get matchOver() {
    return this.score.some(stars => stars >= winningScore)
  }

  private stop(client: Client) {
    const seat=this.slots.get(client.sessionId)
    if (seat!==undefined) this.simulation.spar?.releaseInput(seat)
    if (client === this.driver) {
      this.simulation.drive(0, 0, false)
      this.driver = undefined
    }
  }

  onDispose() {
    if (this.privateSpar) activeCodes.delete(this.roomId)
    this.simulation.dispose()
  }
}

export class PrivateSparRoom extends DropRoom {
  override maxClients = roomSeats.length
  protected override readonly privateSpar = true
}
