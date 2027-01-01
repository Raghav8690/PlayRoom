import Matter from 'phaser/src/physics/matter-js/CustomMain.js'
import {boards,hitPoints} from './boards.ts'

const {Engine,World,Bodies,Body,Events,Sleeping}=Matter
export const WIDTH=480, HEIGHT=620, STEP=1000/120, LIMIT=1080
export const origin={x:WIDTH/2,y:92}
export const radius=16
const launchSpeed=11.2, rebound=.86
export const comboWindow=96
const radians=Math.PI/180
export type Point={x:number,y:number}
export type Piece={
  body:MatterJS.BodyType
  kind:'domino'|'spring'|'roller'|'bumper'|'rail'|'marble'
  width:number
  height:number
  color:number
  hit?:number
}
export type Hit=Point & {tick:number,combo:number,bonus:boolean,points:number}

export function aimAt(x:number,y:number) {
  return wrap(Math.round(Math.atan2(x-origin.x,y-origin.y)/radians))
}

export function wrap(degrees:number) {
  return ((degrees%360)+360)%360
}

function velocity(angle:number) {
  return {x:launchSpeed*Math.sin(angle*radians),y:launchSpeed*Math.cos(angle*radians)}
}

// Match Matter’s half-frame velocity integration until the first bank.
// The second leg is an estimate because wall friction also changes spin.
export function* preview(angle:number) {
  const v=velocity(angle)
  let {x,y}=origin
  let banked=false
  for(let i=1;i<=180;i++) {
    v.y+=.001*(1000/60)*STEP
    x+=v.x/2
    y+=v.y/2
    const side=x<=radius || x>=WIDTH-radius
    const edge=y<=radius || y>=HEIGHT-radius
    const bank=side || edge
    if(bank) {
      if(banked) return
      banked=true
      if(side) {
        x=x<=radius?radius:WIDTH-radius
        v.x*=-rebound
      }
      if(edge) {
        y=y<=radius?radius:HEIGHT-radius
        v.y*=-rebound
      }
    }
    yield {x,y,bank,banked}
  }
}

export class Round {
  readonly pieces:Piece[]=[]
  readonly hits:Hit[]=[]
  readonly marble:Piece
  readonly index:number
  readonly engine=Engine.create({enableSleeping:true})
  private targets=new Map<MatterJS.BodyType,Piece>()
  private live=new Set<MatterJS.BodyType>()
  private springs:Piece[]=[]
  private quiet=0
  tick=0
  score=0
  bestCombo=0
  started=false
  finished=false

  readonly seed:number
  private state:number

  // Only the impulses after star contact vary. The aim stays predictable.
  private random() {
    this.state=(Math.imul(1664525,this.state)+1013904223)>>>0
    return this.state/4294967296
  }

  constructor(index:number,seed=0) {
    this.seed=seed
    this.state=seed
    this.index=index
    const board=boards[index]
    const add=(piece:Piece)=>{
      this.pieces.push(piece)
      World.add(this.engine.world,piece.body)
      if(piece.kind==='spring'||piece.kind==='domino'||piece.kind==='roller'){
        this.targets.set(piece.body,piece)
        Sleeping.set(piece.body,true)
      }
      return piece
    }
    const rail=(x:number,y:number,width:number,tilt=0)=>{
      const body=Bodies.rectangle(x,y,width,14,{angle:tilt*radians,isStatic:true,friction:.22,restitution:.34})
      add({body,kind:'rail',width,height:14,color:0})
    }
    for(const [x,y,w,h] of [[-15,HEIGHT/2,30,HEIGHT],[WIDTH+15,HEIGHT/2,30,HEIGHT],
                          [WIDTH/2,-15,WIDTH,30],[WIDTH/2,HEIGHT+15,WIDTH,30]]) {
      World.add(this.engine.world,Bodies.rectangle(x,y,w,h,{isStatic:true,friction:.08,restitution:.58}))
    }
    const offset=HEIGHT-582
    for(const [x,y,width,tilt] of board.ramps) rail(x,y+offset,width,tilt)
    for(const [x,y] of board.bumpers??[]){
      const body=Bodies.circle(x,y+offset,radius,{isStatic:true,friction:0,restitution:1.03})
      add({body,kind:'bumper',width:radius*2,height:radius*2,color:0})
    }
    board.rows.forEach((row,j)=>{
      const y=190+offset+124*j
      for(const group of row.matchAll(/[^ ]+/g)){
        const width=34*group[0].length
        rail(2+34*group.index+width/2,y+7,width-2)
      }
      for(const [i,cell] of [...row].entries()){
        const x=19+34*i
        if(cell==='d'){
          const body=Bodies.rectangle(x,y-25,19,50,{friction:.48,restitution:.18})
          add({body,kind:'domino',width:19,height:50,color:(j+Math.floor(i/4)+index)%4})
        } else if(cell==='*'){
          const body=Bodies.circle(x,y-radius,radius,{restitution:.8,friction:.1,density:.002})
          add({body,kind:'spring',width:radius*2,height:radius*2,color:0})
        } else if(cell==='o'){
          const body=Bodies.circle(x,y-radius,radius,{restitution:.46,friction:.15,density:.0068})
          add({body,kind:'roller',width:radius*2,height:radius*2,color:0})
        }
      }
    })
    const body=Bodies.circle(origin.x,origin.y,radius,{density:.0055,restitution:rebound,friction:.06,frictionAir:0})
    this.marble=add({body,kind:'marble',width:radius*2,height:radius*2,color:0})
    this.live.add(body)
    Events.on(this.engine,'collisionStart',event=>{
      // Phaser types collision pairs as the static Body API instead of body instances.
      for(const pair of event.pairs) {
        const bodyA=pair.bodyA as MatterJS.BodyType
        const bodyB=pair.bodyB as MatterJS.BodyType
        if(this.live.has(bodyA)) this.strike(bodyB)
        if(this.live.has(bodyB)) this.strike(bodyA)
      }
    })
  }

  get combo() {
    const last=this.hits.at(-1)
    return last && this.tick-last.tick<=comboWindow ? last.combo : 0
  }

  get slowing() {return this.tick>LIMIT-90 || this.quiet>84}

  get cleared() {return this.hits.length>=boards[this.index].goal}

  launch(angle:number) {
    if(this.started || !Number.isFinite(angle)) return false
    this.started=true
    Body.setVelocity(this.marble.body,velocity(wrap(angle)))
    return true
  }

  private strike(body:MatterJS.BodyType) {
    const piece=this.targets.get(body)
    if(!piece || piece.hit!==undefined) return
    this.live.add(body)
    Sleeping.set(body,false)
    piece.hit=this.tick
    const combo=this.combo+1
    const bonus=piece.kind==='spring'
    const points=hitPoints(combo,bonus)
    this.hits.push({...body.position,tick:this.tick,combo,bonus,points})
    this.score+=points
    this.bestCombo=Math.max(this.bestCombo,combo)
    if(bonus) this.springs.push(piece)
  }

  // Apply the spring impulse after the contact solver. Energized pieces have
  // to collide with something to score, so force alone never awards points.
  private burst(spring:Piece) {
    const power=.88+this.random()*.26
    const drift=this.random()*3-1.5
    for(const piece of this.pieces){
      const {body}=piece
      if(body.isStatic) continue
      const dx=body.position.x-spring.body.position.x
      const dy=body.position.y-spring.body.position.y
      const distance=Math.hypot(dx,dy)
      if(distance>115) continue
      const kick=(1-distance/115)*power
      this.live.add(body)
      Sleeping.set(body,false)
      Body.setVelocity(body,{
        x:body.velocity.x+(Math.sign(dx)*9+drift)*kick,
        y:body.velocity.y-kick*(10+this.random()*2),
      })
    }
  }

  step() {
    if(!this.started || this.finished) return
    this.tick++
    Engine.update(this.engine,STEP)
    for(const spring of this.springs) this.burst(spring)
    this.springs.length=0
    let moving=false
    for(const {body} of this.pieces){
      if(body.isSleeping || body.isStatic) continue
      if(body.speed>19) Body.setSpeed(body,19)
      if(body.angularSpeed>.6) Body.setAngularVelocity(body,Math.sign(body.angularVelocity)*.6)
      if(body.speed>.25 || body.angularSpeed>.025) moving=true
    }
    this.quiet=moving ? 0 : this.quiet+1
    this.finished=this.tick>=LIMIT || (this.tick>=360 && this.quiet>=120) || this.hits.length===this.targets.size
  }
}
