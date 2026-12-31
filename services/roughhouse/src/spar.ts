import RAPIER from '@dimforge/rapier3d-compat'
import type {Drive, FightAction, FighterPose} from '../../../shared/roughhouse/drop.js'
import {carousel} from './fairground.js'
import type {ToyBox} from './toys.js'
import type {Rides} from './rides.js'

// At 30 Hz, give the carrier 1.5 seconds to line up a run before counters start.
const secureTicks=45
const raiseTicks=11
const zero = {x:0,z:0,jump:false}
const clamp = (v:number, max:number) => Math.max(-max,Math.min(max,v))
function fighter(body:RAPIER.RigidBody, side:number) {
  return {body, drive:zero, expires:0, action:null as FightAction|null,
    yaw:side===0 ? Math.PI/2 : -Math.PI/2, grounded:false, ready:0,
    riding:null as Rides['riding'], motion:'idle' as FighterPose['motion'], since:0,
    nextStrike:'punch' as FighterPose['nextStrike'], recover:0, resist:0, wiggle:0, lastX:0,lastZ:0}
}
type Fighter = ReturnType<typeof fighter>
function animate(f:Fighter, motion:FighterPose['motion'], tick:number) {
  f.motion=motion
  f.since=tick
}

// Both capsules stay dynamic during a hold. A damped grip follows the lifter's
// shoulders, leaving contacts with the playground to the physics solver.
export class Spar {
  fighters:Fighter[]
  private tick=0
  private carrier=-1
  private grip=0
  private close=false
  private botTurn=0

  constructor(private world:RAPIER.World, bodies:RAPIER.RigidBody[], private toys:ToyBox) {
    this.fighters=bodies.map(fighter)
  }

  drive(i:number, input:Drive) {
    const f=this.fighters[i]
    const size=Math.max(1,Math.hypot(input.x,input.z))
    f.drive={x:input.x/size,z:input.z/size,jump:f.drive.jump || input.jump===true}
    f.expires=this.tick+10
  }

  act(i:number, action:FightAction) {
    if (action==='push' || action==='lift' || action==='strike') this.fighters[i].action=action
  }

  releaseInput(seat: number) {
    const fighter = this.fighters[seat]
    fighter.drive = zero
    fighter.action = null
    fighter.expires = 0
  }

  canLift(i:number) {
    const a=this.fighters[i], b=this.fighters[1-i]
    return this.carrier<0 && this.inReach() && a.grounded && b.grounded &&
      this.tick>=Math.max(a.ready,a.recover,b.recover) &&
      this.toys.heldBy(a.body)===null && this.toys.heldBy(b.body)===null
  }

  private inReach() {
    const p=this.fighters[0].body.translation(), q=this.fighters[1].body.translation()
    const delta={x:q.x-p.x,y:q.y-p.y,z:q.z-p.z}
    const distance=Math.hypot(delta.x,delta.z)
    return distance>.1 && distance<1.06 && Math.abs(delta.y)<.52 &&
      !this.world.castRay(new RAPIER.Ray(p,delta),1,true,RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC)
  }

  private bot(i:number) {
    const f=this.fighters[i], p=f.body.translation(), q=this.fighters[1-i].body.translation()
    const d=Math.hypot(q.x-p.x,q.z-p.z)
    const pace=d>.8 ? .54/d : 0
    if (this.carrier===1-i) {
      const heldFor=this.tick-this.fighters[1-i].since
      this.drive(i,{x:heldFor<secureTicks ? 0 : Math.sin(this.tick*.25),z:0,jump:heldFor===secureTicks+23})
      if (heldFor===secureTicks+36) this.act(i,'push')
    } else if (this.carrier===i) {
      this.drive(i,{x:Math.sin(f.yaw)*.55,z:Math.cos(f.yaw)*.55,jump:false})
      if (this.tick-f.since>=secureTicks+38) this.act(i,'push')
    } else {
      this.drive(i,{x:(q.x-p.x)*pace,z:(q.z-p.z)*pace,jump:q.y-p.y>.55 && d<1.4})
      if (this.close && this.tick>=f.ready && this.tick%60===45)
        this.act(i,(['lift','strike','push','strike'] as const)[this.botTurn++%4])
    }
  }

  private motor(f:Fighter, carrying:boolean) {
    const v=f.body.linvel(), p=f.body.translation()
    const {x,z,jump}=f.drive
    const speed=carrying ? 4.6 : 5.1
    let dx=x*speed-v.x, dz=z*speed-v.z
    if (f.riding==='carousel') {
      dx+=(p.z-carousel.z)*carousel.speed
      dz-=(p.x-carousel.x)*carousel.speed
    }
    if (f.riding==='slide' && z>=0) dz=6.4-v.z
    const stunned=f.recover>this.tick
    if (f.motion==='roll') {
      // Dissipate the remaining slide without adding speed through walls.
      f.body.setLinvel({x:v.x*.84,y:v.y,z:v.z*.84},true)
      return
    }
    const acceleration=stunned ? .09 : !f.grounded ? .33 : carrying ? .59 : .89
    const t=acceleration/Math.max(acceleration,Math.hypot(dx,dz))
    f.body.setLinvel({x:v.x+dx*t,z:v.z+dz*t,y:jump && f.grounded && !stunned && !carrying ? 6.35 : v.y},true)
    if (!stunned && Math.hypot(x,z)>.15 && (carrying || f.motion==='idle')) {
      const turn=Math.atan2(x,z)-f.yaw
      f.yaw+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),carrying ? .155 : .32)
    }
  }

  private knock(f:Fighter, x:number,z:number, strength:number, up:number) {
    f.body.applyImpulse({x:x*strength*32,y:up*32,z:z*strength*32},true)
    f.recover=this.tick+11
    f.yaw=Math.atan2(-x,-z)
    animate(f,'hit',this.tick)
  }

  private hold() {
    const a=this.fighters[this.carrier], b=this.fighters[1-this.carrier]
    const p=a.body.translation(), q=b.body.translation()
    const age=this.tick-a.since
    const x=Math.sin(a.yaw), z=Math.cos(a.yaw)
    const secure=age<secureTicks
    const u=secure ? zero : b.drive
    const fast=Math.hypot(u.x,u.z)>.8
    if (!secure) this.grip-=.006+(fast ? .009 : 0)
    if (fast && this.tick>=b.wiggle) {
      if (u.x*b.lastX+u.z*b.lastZ<-.35) {
        this.grip-=.17
        b.wiggle=this.tick+5
        a.body.applyImpulse({x:u.x*28,y:0,z:u.z*28},true)
      }
      b.lastX=u.x
      b.lastZ=u.z
    }
    if (!secure && (u.jump || b.action==='push') && this.tick>=b.resist) {
      this.grip-=u.jump ? .38 : .46
      b.resist=this.tick+8
      animate(b,'escape',this.tick)
      a.body.applyImpulse({x:-x*30,y:0,z:-z*30},true)
    }
    if (a.drive.jump) this.grip=0
    const lost=this.grip<=0 || Math.hypot(q.x-p.x,q.z-p.z)>1.35 || Math.abs(q.y-p.y)>1.7
    const toss=!lost && age>=raiseTicks && a.action==='push'
    if (lost || toss || (age>=raiseTicks && a.action==='lift')) {
      this.carrier=-1
      this.grip=0
      a.ready=b.ready=this.tick+20
      animate(a,toss?'throw':'idle',this.tick)
      animate(b,'idle',this.tick)
      if (toss) {
        // Use the carrier's forward speed once. Cancel the spring's residual
        // sideways motion so a last-second turn still throws along the arms.
        const v=a.body.linvel(), w=b.body.linvel()
        const speed=7.2+.85*Math.max(0,Math.min(4.6,v.x*x+v.z*z))
        b.body.applyImpulse({x:32*(x*speed-w.x),y:32*(4.4-w.y),z:32*(z*speed-w.z)},true)
        b.yaw=a.yaw+Math.PI
        b.recover=this.tick+19
        animate(b,'thrown',this.tick)
        a.body.applyImpulse({x:-x*49,y:0,z:-z*49},true)
      } else if (lost) {
        this.knock(a,-x,-z,2.3,.9)
        b.body.applyImpulse({x:x*50,y:41,z:z*50},true)
      }
      return
    }
    if (b.motion==='escape' && this.tick-b.since>=7) animate(b,'held',this.tick)
    const v=a.body.linvel(), w=b.body.linvel()
    const rise=Math.min(1,(age+1)/raiseTicks)
    const height=.87*rise*rise*(3-2*rise)
    const follow=(error:number,dv:number)=>clamp(error*6+dv*.71,2.5)
    const ix=follow(p.x+.56*x-q.x,v.x-w.x)+u.x*.13
    const iz=follow(p.z+.56*z-q.z,v.z-w.z)+u.z*.13
    const iy=follow(p.y+height-q.y,v.y-w.y)+.6
    b.body.applyImpulse({x:32*ix,y:32*iy,z:32*iz},true)
    a.body.applyImpulse({x:-8*ix,y:-32*Math.max(0,iy),z:-8*iz},true)
    b.yaw=a.yaw+Math.PI
  }

  // Called after Rapier has resolved contacts. Never start a roll at the apex.
  land() {
    for (const f of this.fighters) {
      if (f.motion!=='thrown' || !f.grounded) continue
      animate(f,'roll',this.tick)
      f.recover=f.ready=this.tick+16
    }
  }

  step(bot:number) {
    this.tick++
    const [a,b]=this.fighters
    const p=a.body.translation(), q=b.body.translation()
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
    this.close=this.inReach()
    if (bot>=0) this.bot(bot)
    this.fighters.forEach((f,i)=>{
      if (this.tick>=f.expires) f.drive=zero
      if (f.motion!=='thrown' && this.carrier<0 && this.tick>=f.recover && this.tick-f.since>=12) f.motion='idle'
      if (this.carrier<0 || this.carrier===i) this.motor(f,this.carrier===i)
    })
    if (this.carrier>=0) this.hold()
    else {
      // Resolve both requests together so a simultaneous counter can land.
      // Check range at contact, after the wind-up. Both strikes are sampled
      // before either knockback changes the opposing fighter's motion.
      const strikes=this.fighters.map((f,i)=>{
        const age=this.tick-f.since
        if (!this.close || !f.grounded || this.fighters[1-i].motion==='roll') return
        const facing=(Math.sin(f.yaw)*dx+Math.cos(f.yaw)*dz)*(i ? -1:1)/d
        if (facing<.54) return
        if (f.motion==='punch' && age===4 && d<.93) return 'punch'
        if (f.motion==='kick' && age===6) return 'kick'
      })
      strikes.forEach((strike,i)=>{
        if (!strike) return
        const sign=i ? -1:1
        const kick=strike==='kick'
        this.knock(this.fighters[1-i],sign*dx/d,sign*dz/d,kick?4.5:2.3,kick?2.55:.85)
      })
      const moves=this.fighters.map(f=>f.grounded && !f.drive.jump && this.tick>=Math.max(f.ready,f.recover) ? f.action:null)
      const liftable=moves.map((move,i)=>move==='lift' && this.canLift(i))
      const clash=liftable[0] && liftable[1]
      this.fighters.forEach((f,i)=>{
        if (!moves[i]) return
        if (moves[i]==='strike') {
          const strike=f.nextStrike
          f.nextStrike=strike==='punch' ? 'kick':'punch'
          f.ready=this.tick+(strike==='punch' ? 13:22)
          animate(f,strike,this.tick)
        } else {
          f.ready=this.tick+21
          animate(f,moves[i]==='push'?'push':'reach',this.tick)
        }
        if (this.close) f.yaw=Math.atan2(dx,dz)+i*Math.PI
      })
      if (this.close) this.fighters.forEach((f,i)=>{
        const other=this.fighters[1-i]
        if (other.motion==='roll') return
        const sign=i ? -1:1
        if (moves[i]==='push' || clash) {
          const speed=f.body.linvel()
          const power=clash ? 2 : 3.2+clamp((speed.x*dx+speed.z*dz)*sign/d,5)*.15
          this.knock(other,sign*dx/d,sign*dz/d,power,1.35)
        } else if (liftable[i] && !moves[1-i]) {
          this.carrier=i
          this.grip=1
          other.lastX=other.lastZ=0
          animate(f,'carry',this.tick)
          animate(other,'held',this.tick)
        }
      })
    }
    for (const f of this.fighters) {
      f.action=null
      if (f.drive.jump) f.drive={...f.drive,jump:false}
    }
  }

  snapshot(bot:boolean) {
    const age=this.carrier<0 ? -1 : this.tick-this.fighters[this.carrier].since
    return {bot,secure:age>=0 && age<secureTicks,raised:age>=raiseTicks,grip:Math.max(0,this.grip),close:this.close,
      fighters:this.fighters.map(f=>({...f.body.translation(),grounded:f.grounded,
        yaw:f.yaw,held:this.toys.heldBy(f.body),nextStrike:f.nextStrike,motion:f.motion,age:this.tick-f.since,cooldown:Math.max(0,f.ready-this.tick)}))}
  }
}
