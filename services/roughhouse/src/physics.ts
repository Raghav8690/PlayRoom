import RAPIER from '@dimforge/rapier3d-compat'
import {arena, pieces, prizes, roomSeats, seats} from './course.js'
import {carousel} from './fairground.js'
import type {GrabInput} from '../../../shared/roughhouse/drop.js'
import {Spar} from './spar.js'
import {Rides} from './rides.js'
import {ToyBox} from './toys.js'

export const physicsReady = RAPIER.init()
export const tickRate = 30
const start = {x: seats[0].x, y: 4.6, z: 0}
const radius = .27
const halfHeight = .43
const speed = 5.1

/** A room owns the WASM allocations. Construct only after physicsReady resolves. */
export class DropWorld {
  private world = new RAPIER.World({x: 0, y: -18, z: 0})
  private body: RAPIER.RigidBody
  private partner: RAPIER.RigidBody
  private fighters: RAPIER.RigidBody[]
  private activeSeats = new Set([0, 1])
  spar?: Spar
  bot = -1
  seat: 0 | 1 = 0
  readonly rides: Rides
  readonly props: ToyBox
  private targetX = 0
  private targetZ = 0
  private expiry = 0
  private jump = false
  private landed = false
  settled = false
  stars = 0
  tick = 0
  drop = 1

  constructor(private readonly resetSparOnFall = true) {
    this.world.timestep = 1 / tickRate
    const shape = RAPIER.ColliderDesc
    this.world.createCollider(shape.cuboid(arena.width/2, .25, arena.depth/2).setTranslation(0, -.25, 0))
    for (const p of pieces) {
      const piece = p.kind === 'step' || p.kind === 'rail'
        ? shape.cuboid(p.width/2, p.height/2, p.depth/2)
        : shape.cylinder(p.height/2, p.width/2)
      this.world.createCollider(piece.setTranslation(p.x, p.height/2, p.z))
    }
    this.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, start.y, start.z).lockRotations()
    )
    this.world.createCollider(
      shape.capsule(halfHeight, radius).setFriction(0).setMass(32).setRestitution(.08), this.body
    )
    // In practice the other figure holds its pad and can block a runner or a ball.
    this.partner = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()
      .lockRotations().setTranslation(seats[1].x,halfHeight+radius,0))
    this.world.createCollider(shape.capsule(halfHeight,radius).setMass(32).setFriction(0),this.partner)
    this.fighters = [this.body, this.partner]
    if (!this.resetSparOnFall) {
      for (const seat of roomSeats.slice(2)) {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(seat.x, start.y, seat.z).lockRotations())
        this.world.createCollider(shape.capsule(halfHeight,radius).setMass(32).setFriction(0),body)
        body.setEnabled(false)
        this.fighters.push(body)
      }
    }
    this.rides = new Rides(this.world)
    this.props = new ToyBox(this.world, this.body)
  }

  get position() { return this.body.translation() }
  get height() { return this.position.y }

  get fallenFighters() {
    return this.spar?.fighters.map(fighter => fighter.body.isEnabled() && fighter.body.translation().y < -3) ?? []
  }

  setRoomFighters(seats: number[], reset = true) {
    this.activeSeats = new Set(seats)
    if (reset && this.spar) this.reset()
  }

  drive(x: number, z: number, jump: boolean) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return
    const scale = speed / Math.max(1, Math.hypot(x, z))
    this.targetX = x * scale
    this.targetZ = z * scale
    this.expiry = this.tick + 10
    if (jump && this.settled) this.jump = true
  }

  grab(seat:number, input:GrabInput) {
    if ((input?.intent!=='grip' && input?.intent!=='throw') ||
        !Number.isFinite(input.yaw) || !Number.isFinite(input.pitch)) return
    const fighter=this.spar?.fighters[seat]
    if (fighter && !fighter.body.isEnabled()) return
    if (fighter?.motion==='held' || fighter?.motion==='escape' ||
        fighter?.motion==='roll' || fighter?.motion==='thrown') return
    if (fighter?.motion==='carry') {
      this.spar?.act(seat,input.intent==='throw' ? 'push' : 'lift')
      return
    }
    const player=fighter?.body ?? this.body
    const held=this.props.heldBy(player)
    if (held!==null) {
      this.props.use({...input,action:input.intent==='throw' ? 'throw' : 'put',id:held},player)
    } else if (input.intent==='grip') {
      if (this.spar?.canLift(seat)) this.spar.act(seat,'lift')
      else {
        const nearby=this.props.near(player)
        if (nearby!==null) this.props.use({...input,action:'pick',id:nearby},player)
      }
    }
  }

  setSpar(enabled:boolean) {
    if (!this.landed || enabled===!!this.spar) return
    this.partner.setBodyType(enabled ? RAPIER.RigidBodyType.Dynamic : RAPIER.RigidBodyType.Fixed,true)
    this.spar=enabled ? new Spar(this.world,this.fighters,this.props) : undefined
    this.reset(0)
  }

  reset(seat: 0 | 1 = this.seat) {
    if (!this.landed && (this.resetSparOnFall || !this.spar)) return
    if (this.spar) {
      seat=0
      this.spar=new Spar(this.world,this.fighters,this.props)
      this.fighters.forEach((body,i)=>{
        const spawn = roomSeats[i]
        body.setEnabled(this.activeSeats.has(i))
        body.setTranslation({x:spawn.x,y:start.y,z:spawn.z},true)
        body.setLinvel({x:0,y:0,z:0},true)
      })
    } else {
      this.partner.setTranslation({x:seats[1-seat].x,y:halfHeight+radius,z:0},true)
      this.body.setTranslation({...start,x:seats[seat].x}, true)
      this.body.setLinvel({x:0, y:0, z:0}, true)
    }
    this.seat=seat
    this.landed = this.settled = this.jump = false
    this.expiry = this.stars = 0
    this.rides.riding = null
    this.props.reset()
    this.drop++
  }

  step() {
    this.rides.moveBasket(1/tickRate)
    if (this.spar) this.spar.step(this.bot)
    else if (this.landed) {
      const v = this.body.linvel()
      let x = this.tick < this.expiry ? this.targetX : 0
      let z = this.tick < this.expiry ? this.targetZ : 0
      if (this.rides.riding === 'carousel') {
        x += (this.position.z-carousel.z)*carousel.speed
        z -= (this.position.x-carousel.x)*carousel.speed
      }
      if (this.rides.riding === 'slide' && !this.jump && z >= 0) z = 6.4
      const dx = x-v.x, dz = z-v.z
      const delta = Math.min(1, (this.settled ? 1.35 : .45) / Math.hypot(dx, dz))
      if (dx || dz || this.jump) {
        this.body.setLinvel({x: v.x + dx*delta, y: this.jump ? 6.35 : v.y, z: v.z + dz*delta}, true)
      }
      this.jump = false
    }
    this.world.step()
    this.tick++
    this.props.step(this.tick)
    if (this.spar) {
      let balloon=false
      for (const f of this.spar.fighters) {
        if (!f.body.isEnabled()) continue
        f.grounded=this.rides.support(this.world,f.body)
        f.riding=this.rides.riding
        if (f.riding==='balloon') balloon=true
        if (f.grounded) this.landed=true
      }
      this.spar.land()
      if (balloon) this.rides.riding='balloon'
      this.settled=this.resetSparOnFall ? this.spar.fighters[0].grounded
        : this.spar.fighters.every(f => !f.body.isEnabled() || f.grounded)
      if (this.resetSparOnFall && this.fallenFighters.some(Boolean)) this.reset()
      return
    }
    const point = this.position
    if (point.y < -3) { this.reset(); return }

    // Require supporting ground, even at the instant vertical speed hits zero at the jump apex.
    this.settled = this.rides.support(this.world, this.body)
    if (this.settled) this.landed = true
    for (const [i, p] of prizes.entries()) {
      if (Math.hypot(p.x - point.x, p.z - point.z) < .83 && point.y > p.height + .48) {
        this.stars |= 1 << i
      }
    }
  }

  dispose() {
    this.world.free()
  }
}
