import {Room, type AuthContext, type Client} from '@colyseus/core'
import type {Drive, DropSnapshot, FightAction, GrabInput, ToyAction} from '../../../shared/roughhouse/drop.js'
import {DropWorld, tickRate} from './physics.js'

export const browserOrigin = 'http://127.0.0.1:5190'

// Allow the local browser harness and the origin-less Node test clients.
export function allowed(headers: Headers) {
  return !headers.has('origin') || headers.get('origin') === browserOrigin
}

export class DropRoom extends Room {
  maxClients = 2
  maxMessagesPerSecond = 48
  private simulation!: DropWorld
  private driver?: Client

  private slots = new Map<string,0|1>()

  onJoin(client:Client) {
    this.slots.set(client.sessionId,[...this.slots.values()].includes(0) ? 1 : 0)
  }

  static async onAuth(_token: string, _options: unknown, context: AuthContext) {
    return allowed(context.headers)
  }

  onCreate() {
    const sim = this.simulation = new DropWorld()
    this.onMessage('spar', (_,enabled:unknown)=>{
      if (typeof enabled==='boolean') sim.setSpar(enabled)
    })
    this.onMessage('fight', (client,action:FightAction)=>{
      const seat=this.slots.get(client.sessionId)
      if (seat!==undefined) sim.spar?.act(seat,action)
    })
    this.onMessage('drop', () => sim.reset())
    this.onMessage('practice', (_, seat:unknown) => {
      if (!sim.spar && (seat===0 || seat===1) && seat!==sim.seat && sim.settled) sim.reset(seat)
    })
    this.onMessage('grab', (client,input:GrabInput)=>{
      const seat=this.slots.get(client.sessionId)
      if (seat!==undefined) sim.grab(seat,input)
    })
    this.onMessage('toy', (_, action:ToyAction) => !sim.spar && sim.props.use(action))
    this.onMessage('drive', (client, input: Drive) => {
      if (!Number.isFinite(input?.x) || !Number.isFinite(input?.z)) return
      if (sim.spar) {
        const seat=this.slots.get(client.sessionId)
        if (seat!==undefined) sim.spar.drive(seat,input)
        return
      }
      // The lab shares a single toy. A spectator's idle input must not stop its driver.
      if (!input.x && !input.z && !input.jump && this.driver !== client) return
      this.driver = client
      sim.drive(input.x, input.z, input.jump === true)
    })
    this.setFixedTimestep(() => {
      sim.bot=this.clients.length===1 ? 1-(this.slots.get(this.clients[0].sessionId) ?? 0) : -1
      sim.step()
      if (sim.tick % 2 === 0) {
        const {x, y, z} = sim.position
        const snapshot: DropSnapshot = {
          tick: sim.tick, drop: sim.drop, seat: sim.seat, height: y, stars: sim.stars, x, z,
          basket: sim.rides.height, riding: sim.rides.riding,
          held: sim.props.held, nearby: sim.spar ? null : sim.props.nearby, props: sim.props.poses(),
          settled: sim.settled, observers: this.clients.length
        }
        if (!sim.spar) this.broadcast('snapshot', snapshot)
        else {
          const duel=sim.spar.snapshot(sim.bot>=0)
          for (const client of this.clients) {
            const seat=this.slots.get(client.sessionId)!
            const f=duel.fighters[seat]
            const canLift=sim.spar.canLift(seat)
            const body=sim.spar.fighters[seat].body
            const nearby=canLift || ['held','escape','carry','roll','thrown'].includes(f.motion)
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
  }

  private stop(client: Client) {
    const seat=this.slots.get(client.sessionId)
    if (seat!==undefined) this.simulation.spar?.drive(seat,{x:0,z:0,jump:false})
    if (client === this.driver) {
      this.simulation.drive(0, 0, false)
      this.driver = undefined
    }
  }

  onDispose() {
    this.simulation.dispose()
  }
}
