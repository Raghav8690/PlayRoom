import RAPIER from '@dimforge/rapier3d-compat'
import type {DropSnapshot} from '../../../shared/roughhouse/drop.js'
import {carousel, lift, platforms, slide, slideAngle, slideLength} from './fairground.js'

const shape = RAPIER.ColliderDesc

export class Rides {
  readonly basket: RAPIER.RigidBody
  private turntable: RAPIER.RigidBody
  private ramp: RAPIER.Collider
  riding: DropSnapshot['riding'] = null

  constructor(world: RAPIER.World) {
    for (const p of platforms) {
      const half = (p.top - p.bottom)/2
      const platform = p.kind === 'pad' || p.kind === 'tower'
        ? shape.cylinder(half, p.width/2) : shape.cuboid(p.width/2, half, p.depth/2)
      world.createCollider(platform.setTranslation(p.x,p.top-half,p.z))
    }
    const {x,z,top,radius,speed} = carousel
    const rotor = this.turntable = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicVelocityBased()
      .setTranslation(x, top, z).setAngvel({x:0,y:speed,z:0}))
    world.createCollider(shape.cylinder(.32,radius).setTranslation(0,-.32,0),rotor)
    world.createCollider(shape.cylinder(1.48,.53).setTranslation(0,1.48,0),rotor)
    world.createCollider(shape.cylinder(.14,radius).setTranslation(0,2.96,0),rotor)
    for (let i=0; i<4; i++) {
      const a = i*Math.PI/2
      const dx = Math.sin(a)*1.83, dz = Math.cos(a)*1.83
      world.createCollider(shape.cylinder(1.4,.065).setTranslation(dx,1.4,dz),rotor)
      world.createCollider(shape.cylinder(.14,.39).setTranslation(dx,.44,dz),rotor)
    }
    this.basket = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(lift.x,lift.low,lift.z))
    world.createCollider(shape.cylinder(.26,lift.radius).setTranslation(0,-.26,0),this.basket)

    // Rotate about X so the top face runs from the balcony to the mat.
    const rotation = {x:Math.sin(slideAngle/2), y:0, z:0, w:Math.cos(slideAngle/2)}
    const slope = (offset:number, half:number, height:number, elevation:number) =>
      shape.cuboid(half,height,slideLength/2).setRotation(rotation).setTranslation(
        slide.x+offset, slide.top/2 + Math.cos(slideAngle)*elevation,
        (slide.start+slide.end)/2 + Math.sin(slideAngle)*elevation)
    this.ramp = world.createCollider(slope(0,slide.width/2,.1,-.1))
    for (const side of [-1,1]) world.createCollider(slope(side*slide.width/2,.11,.2,.1))
  }

  get height() { return this.basket.translation().y }

  moveBasket(dt:number) {
    const next = this.height + dt*(this.riding==='balloon' ? 1.7 : -1.35)
    this.basket.setNextKinematicTranslation({x:lift.x,y:Math.max(lift.low,Math.min(lift.high,next)),z:lift.z})
  }

  support(world: RAPIER.World, body: RAPIER.RigidBody) {
    const p=body.translation()
    const hit=world.castRay(new RAPIER.Ray(p,{x:0,y:-1,z:0}), .755, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC)
    this.riding=null
    if (!hit) return false
    const v = body.linvel()
    if (hit.collider === this.ramp) {
      if (v.y > 3) return false
      this.riding='slide'
    } else {
      const basket = hit.collider.parent() === this.basket
      if (Math.abs(v.y) > (basket ? 2 : .1)) return false
      if (basket) this.riding='balloon'
      else if (hit.collider.parent() === this.turntable) this.riding='carousel'
    }
    return true
  }
}
