import RAPIER from '@dimforge/rapier3d-compat'
import type {PropPose, ToyAction} from '../../../shared/roughhouse/drop.js'
import {carryHeight, launch, toys} from './fairground.js'

const identity = {x:0,y:0,z:0,w:1}
const zero = {x:0,y:0,z:0}
const solid = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC

/** Held toys leave the solver until released. */
export class ToyBox {
  private bodies: RAPIER.RigidBody[]
  private returns = toys.map(()=>0)
  private hands = new Map<RAPIER.RigidBody,number>()
  get held() { return this.heldBy(this.player) }
  heldBy(player:RAPIER.RigidBody) { return this.hands.get(player) ?? null }

  constructor(private world: RAPIER.World, private player: RAPIER.RigidBody) {
    this.bodies=toys.map((toy,id)=>{
      const ball = toy.kind==='ball'
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(toy.x,this.restHeight(id),toy.z).setCcdEnabled(true)
        .setLinearDamping(ball ? .38 : .65).setAngularDamping(ball ? 1.2 : 2))
      const shape = ball ? RAPIER.ColliderDesc.ball(toy.radius)
        : toy.kind==='cushion' ? RAPIER.ColliderDesc.roundCuboid(.31,.075,.24,.085)
        : RAPIER.ColliderDesc.roundCuboid(.16,.225,.19,.1)
      world.createCollider(shape.setMass(toy.mass).setFriction(.8).setRestitution(ball ? .68 : .13),body)
      return body
    })
  }

  private restHeight(id:number) {
    return toys[id].kind==='cushion' ? .16 : .33
  }

  private home(id:number) {
    const toy=toys[id], body=this.bodies[id]
    this.returns[id]=0
    body.setTranslation({x:toy.x,y:this.restHeight(id),z:toy.z},true)
    body.setRotation(identity,true)
    body.setLinvel(zero,true)
    body.setAngvel(zero,true)
    body.setEnabled(true)
  }

  reset() {
    this.hands.clear()
    this.bodies.forEach((_,i)=>this.home(i))
  }

  release(player:RAPIER.RigidBody, tick:number) {
    const id = this.heldBy(player)
    if (id === null) return
    this.hands.delete(player)
    this.returns[id] = tick + 90
  }

  get nearby() { return this.near(this.player) }
  near(player:RAPIER.RigidBody) {
    if (this.heldBy(player)!==null) return null
    const p=player.translation()
    let nearest: number | null=null, best=1.55
    for (const [id,body] of this.bodies.entries()) {
      if (!body.isEnabled()) continue
      const b=body.translation()
      const delta={x:b.x-p.x,y:b.y-p.y,z:b.z-p.z}
      const distance=Math.hypot(delta.x,delta.y,delta.z)
      if (distance>=best || this.world.castRay(new RAPIER.Ray(p,delta),1,true,solid)) continue
      best=distance
      nearest=id
    }
    return nearest
  }

  use(input:ToyAction, player=this.player) {
    if (!Number.isInteger(input?.id) || !Number.isFinite(input.yaw) || !Number.isFinite(input.pitch)) return
    const {action,id,yaw,pitch}=input
    const p=player.translation()
    if (action==='pick') {
      if (this.near(player)!==id) return
      this.hands.set(player,id)
      this.bodies[id].setEnabled(false)
      return
    }
    if (id!==this.heldBy(player) || (action!=='put' && action!=='throw')) return
    const body=this.bodies[id], r=toys[id].radius
    const throwing=action==='throw'
    const offset=throwing ? 0 : .84
    const dx=-Math.sin(yaw), dz=-Math.cos(yaw)
    const origin={x:p.x,y:p.y+carryHeight,z:p.z}
    const point={x:p.x+dx*offset, y:throwing ? origin.y : p.y+.06, z:p.z+dz*offset}
    // A blocked set-down stays in hand. Never spawn the toy beyond a wall.
    const hull=new RAPIER.Ball(r)
    if (this.world.intersectionWithShape(point,identity,hull,solid)) return
    if (!throwing && this.world.castShape(p,identity,{x:dx,y:0,z:dz},hull,0,offset,true,solid)) return
    this.hands.delete(player)
    body.setTranslation(point,true)
    body.setRotation(identity,true)
    body.setLinvel(throwing ? launch(id,yaw,pitch) : zero,true)
    body.setAngvel(throwing ? {x:dz*7,y:2,z:-dx*7} : zero,true)
    body.setEnabled(true)
  }

  step(tick:number) {
    const held=new Set(this.hands.values())
    for (const [id,body] of this.bodies.entries()) {
      if (held.has(id)) continue
      if (this.returns[id]) {
        if (tick<this.returns[id]) continue
        const toy=toys[id]
        const home={x:toy.x,y:toy.radius+.025,z:toy.z}
        if (!this.world.intersectionWithShape(home,identity,new RAPIER.Ball(toy.radius))) this.home(id)
      } else if (body.translation().y < -3) {
        body.setEnabled(false)
        this.returns[id]=tick+90
      }
    }
  }

  poses(): (PropPose | null)[] {
    return this.bodies.map(body=>{
      if (!body.isEnabled()) return null
      const p=body.translation(), q=body.rotation()
      return [p.x,p.y,p.z,q.x,q.y,q.z,q.w]
    })
  }
}
