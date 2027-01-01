import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {DropSnapshot,FighterPose,MoveCommand} from '../../../shared/roughhouse/drop'
import {LocalMovement, SnapshotBuffer} from './network'
import {Shapes} from './shapes'
import {attractions, course, goldenStar, playground} from './playground'
import {addToys} from './toys'
import {carousel} from '../../../services/roughhouse/src/fairground'
import {controls, type Input} from './controls'
import {arena, pieces, prizes, roomSeats, seats} from '../../../services/roughhouse/src/course'

const tau = Math.PI * 2
type Brush = CanvasRenderingContext2D

function paint(width: number, height: number, draw: (c: Brush) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function sky() {
  return paint(1536,1024,c => {
    const g = c.createLinearGradient(0,0,0,670)
    g.addColorStop(0,'#2782ff')
    g.addColorStop(.45,'#4edfff')
    g.addColorStop(.78,'#ffc2df')
    g.addColorStop(1,'#ffeed2')
    c.fillStyle=g
    c.fillRect(0,0,1536,1024)
    for(let i=0;i<130;i++) {
      const x=(i*379.3+53)%1536, y=60+240*Math.sin(i*7.7)+164
      const r=1.5+1.8*(1+Math.sin(i*5))
      const glow=c.createRadialGradient(x,y,0,x,y,r*6)
      glow.addColorStop(0,'#ffe9aa58')
      glow.addColorStop(1,'#fff2cd00')
      c.fillStyle=glow
      c.fillRect(x-6*r,y-6*r,12*r,12*r)
      c.fillStyle='#fff9cf'
      c.beginPath()
      c.ellipse(x,y,r*.31,r*.76,0,0,tau)
      c.ellipse(x,y,r*.65,r*.32,0,0,tau)
      c.fill()
    }
  })
}

function floor() {
  const map = paint(arena.width*72,arena.depth*72,c => {
    const {width,depth}=arena
    c.scale(c.canvas.width/width,c.canvas.height/depth)
    c.translate(width/2,depth/2)
    c.fillStyle='#ffd83c'
    c.fillRect(-width/2,-depth/2,width,depth)
    c.save()
    c.beginPath()
    c.roundRect(-width/2+.22,-depth/2+.22,width-.44,depth-.44,.33)
    c.clip()
    c.fillStyle='#1599ca'
    c.fillRect(-width/2,-depth/2,width,depth)
    for (let z=-depth/2;z<depth/2;z+=2) for(let x=-width/2;x<width/2;x+=2) {
      c.fillStyle=(x+z)%4 ? '#27c6df':'#31cede'
      c.beginPath()
      c.roundRect(x+.012,z+.012,1.976,1.976,.055)
      c.fill()
      for (let j=0;j<4;j++) {
        c.fillStyle='#a0f8ed'
        c.beginPath()
        c.arc(x+.17+j%2*1.66,z+.17+Math.floor(j/2)*1.66,.034,0,tau)
        c.fill()
      }
    }
    c.restore()
    function rim(size: number, colour: string, thickness: number, radius: number, fill?: string) {
      c.beginPath()
      c.roundRect(-3+size,-2.5+size,6-2*size,5-2*size,radius)
      if(fill) {c.fillStyle=fill;c.fill()}
      c.strokeStyle=colour
      c.lineWidth=thickness
      c.stroke()
    }
    rim(-.04,'#2c56bf',.12,.62)
    rim(0,'#ffca2f',.1,.57,'#5942d9')
    rim(.13,'#aea0ef',.036,.51)
    c.setLineDash([.12,.085])
    c.lineCap='round'
    rim(.24,'#ffe3c1',.026,.43)
    c.setLineDash([])
    for(let i=0;i<8;i++){
      const angle=tau*i/8
      c.save()
      c.translate(Math.sin(angle)*1.96,Math.cos(angle)*1.68)
      c.rotate(-angle+.4)
      c.fillStyle='#9681f9'
      c.beginPath()
      for(let k=0;k<10;k++){
        const r=k%2 ? .065:.135
        c.lineTo(Math.cos(k*Math.PI/5)*r,Math.sin(k*Math.PI/5)*r)
      }
      c.fill()
      c.restore()
    }
    seats.forEach(({x,colour},i)=>{
      c.save()
      c.translate(x,0)
      c.beginPath()
      c.arc(0,0,.83,0,tau)
      c.fillStyle='#342284'
      c.fill()
      c.lineWidth=.075
      c.strokeStyle=colour
      if (i===1) c.setLineDash([.34,.095])
      c.stroke()
      c.beginPath()
      c.arc(0,0,.68,0,tau)
      c.lineWidth=.022
      c.strokeStyle='#fff3e3'
      c.stroke()
      c.restore()
    })
    // Static soft contact shadows under the décor. Distances stay in metres.
    for (const p of pieces) {
      const {x, z} = p
      const w = p.width*.78 + .38, d=p.depth*.78 + .38
      c.save()
      c.translate(x,z);c.scale(w,d)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'#222463bb');g.addColorStop(.56,'#2f297a70');g.addColorStop(1,'#33267100')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
  })
  map.anisotropy=4
  const top = new T.Mesh(new T.PlaneGeometry(arena.width-.025,arena.depth-.025), new T.MeshLambertMaterial({map}))
  top.rotation.x=-Math.PI/2
  return top
}

function player(colour:string, index:number) {
  const s = new Shapes()
  s.puff([0,1.17,0],[.225,.23,.225],colour,32)
  s.puff([0,.964,0],[.113,.122,.113],colour)
  s.puff([0,.66,0],[.215,.337,.185],colour,24)
  const figure = new T.Group()
  // Keep the badge and follow camera upright while the body rolls around its centre.
  const pivot=new T.Group(), body=new T.Group()
  pivot.position.y=.7
  body.position.y=-.7
  figure.add(pivot)
  pivot.add(body)
  const trunk=new T.Group()
  const torso=s.mesh(82)
  trunk.position.y=.53
  torso.position.y=-.53
  trunk.add(torso)
  body.add(trunk)
  const limbs = [-1,1].map(side => {
    s.tube([[0,0,0],[side*.04,-.21,.003],[side*.047,-.432,.018]],.098,colour,10)
    s.puff([side*.047,-.432,.018],[.098,.098,.098],colour)
    const leg = s.mesh(82)
    leg.position.set(side*.091,.53,0)
    s.tube([[0,0,0],[side*.156,-.109,0],[side*.302,-.275,.031]],.103,colour,12)
    s.puff([side*.302,-.275,.031],[.104,.103,.104],colour)
    const arm = s.mesh(82)
    arm.position.set(side*.085,.296,0)
    // Bent elbows outline the head, with the mittens touching the sides of the toy.
    s.tube([[side*.12,.81,0],[side*.394,1.08,.065],[side*.35,1.38,.05],[side*.259,1.55,.02]],.094,colour,18)
    s.puff([side*.259,1.55,.02],[.107,.114,.103],colour)
    const raised=s.mesh(82)
    raised.visible=false
    body.add(leg,raised)
    trunk.add(arm)
    return {leg,arm,raised,side,rest:new T.Vector3(side*.302,-.275,.031).normalize()}
  })
  body.traverse(child=>{child.castShadow=true})
  function pose(stride: number, airborne: boolean, carry: boolean) {
    pivot.rotation.set(0,0,0)
    pivot.position.y=.7
    pivot.scale.setScalar(1)
    trunk.rotation.set(0,0,0)
    trunk.position.y=.53
    for (const {leg,arm,raised,side} of limbs) {
      leg.rotation.set(side*stride*.61,0,0)
      leg.scale.setScalar(1)
      arm.scale.setScalar(1)
      arm.rotation.y=0
      raised.visible=carry
      arm.visible=!carry
      arm.rotation.x = -side*stride*.68
      arm.rotation.z = airborne ? side*.75 : 0
    }
  }
  function bounce(now:number,stride:number) {
    const phase=now*.0046+index*2.2
    const breath=Math.sin(phase)
    pivot.position.y=.73+breath*.025+.055*stride*stride
    pivot.rotation.z=.042*Math.sin(phase*.5)+.06*stride
    trunk.rotation.x+=.035*Math.cos(phase)
    for (const {arm,side} of limbs) arm.rotation.z+=side*(.09+.075*breath)
  }
  const map=paint(192,96,c=>{
    c.fillStyle='#201945'
    c.beginPath()
    c.roundRect(5,5,182,86,40)
    c.fill()
    c.strokeStyle=colour
    c.lineWidth=8
    c.stroke()
    c.fillStyle=colour
    c.beginPath()
    if(index===0) c.arc(44,48,19,0,tau)
    else {c.moveTo(44,24); c.lineTo(67,67); c.lineTo(21,67)}
    c.fill()
    c.font='900 58px sans-serif'
    c.fillStyle='white'
    c.fillText('P'+(index+1),77,69)
  })
  const badge=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
  badge.scale.set(.88,.44,1)
  badge.position.y=1.8
  figure.add(badge)
  const dir=new T.Vector3(), rotation=new T.Quaternion()
  let step=0
  function fight(a:FighterPose,b:FighterPose,t:number,now:number,quiet:boolean) {
    const dx=b.x-a.x,dz=b.z-a.z
    const distance=Math.hypot(dx,dz)
    const yaw=b.yaw-a.yaw
    figure.rotation.y=a.yaw+Math.atan2(Math.sin(yaw),Math.cos(yaw))*t
    figure.scale.setScalar(1)
    figure.position.set(a.x+dx*t,T.MathUtils.lerp(a.y,b.y,t)-.7,a.z+dz*t)
    const age=Math.max(0,b.age-2+2*t)
    const pulse=Math.sin(Math.PI*Math.min(1,age/12))
    const throwing=b.motion==='throw'
    const release=T.MathUtils.smoothstep(age,0,5)
    const push=throwing || b.motion==='push' || b.motion==='reach'
    const thrown=b.motion==='thrown'
    const roll=b.motion==='roll'
    const punch=b.motion==='punch'
    const kicking=b.motion==='kick'
    const peak=punch ? 4:6
    const extend=T.MathUtils.smoothstep(age,0,peak)*(1-T.MathUtils.smoothstep(age,peak,12))
    const hit=b.motion==='hit' || thrown
    const carry=b.motion==='carry'
    const held=b.motion==='held' || b.motion==='escape'
    const rise=carry ? T.MathUtils.smoothstep(age,0,11) : 0
    const kick=held && !quiet ? Math.sin(now*.021) : 0
    const bend=carry ? .18*Math.sin(rise*Math.PI)+.055 : push ? pulse*.085 : 0
    const gait=quiet || hit || held ? 0 : Math.min(1,distance*4)*Math.sin(step+distance*t*5)
    pose(gait,!b.grounded,b.held!==null)
    trunk.position.y-=bend
    trunk.rotation.x=throwing ? -.2*(1-release)+.48*pulse : hit ? -.58*pulse : push ? .38*pulse : held ? -.31 : carry ? .22-.42*rise : .12*Math.abs(gait)
    trunk.rotation.z=kick*.15
    if (!quiet && b.motion==='idle' && b.grounded) bounce(now,gait)
    if (punch) {
      trunk.rotation.x=.32*extend
      trunk.rotation.y=-.48*extend
    }
    if (kicking) {
      trunk.rotation.x=-.36*extend
      trunk.rotation.z=.25*extend
    }
    if (thrown && !quiet) {
      pivot.rotation.x=-.7*T.MathUtils.smoothstep(age,0,9)
      trunk.rotation.x=-.14
    }
    if (roll) {
      const progress=T.MathUtils.clamp(age/16,0,1)
      const tuck=Math.sin(Math.PI*progress)
      pivot.rotation.x=quiet ? 0 : -.7-(tau-.7)*(1-(1-progress)**1.55)
      pivot.position.y=.7-.17*tuck
      pivot.scale.y=1-.21*tuck
      trunk.rotation.x=.56*tuck
    }
    for (const {leg,arm,rest,side} of limbs) {
      leg.scale.y=1-bend*2
      leg.rotation.z=side*(bend*1.4+(held ? .28:0))
      if (held) leg.rotation.x=.46+side*kick*.67
      if (hit) leg.rotation.x=side*pulse*.65
      if (kicking) {
        if (side===1) {
          leg.rotation.x=-1.98*extend
          leg.scale.y=1+.37*extend
        }
        arm.rotation.x=side*.85*extend
        arm.rotation.z=side*.53*extend
      }
      if (punch) {
        dir.set(side*.13,side===1 ? .03:.21,side===1 ? .56:.16)
        arm.quaternion.identity().slerp(rotation.setFromUnitVectors(rest,dir.normalize()),extend)
        arm.scale.setScalar(1+(side===1 ? .44:0)*extend)
      }
      if (roll) {
        const tuck=Math.sin(Math.PI*Math.min(1,age/16))
        leg.rotation.x=-1.22*tuck
        arm.rotation.x=-1.56*tuck
        arm.rotation.z=-side*.33*tuck
      }
      if (push || carry || held || hit) {
        if (throwing) dir.set(side*.15,.66-.48*release,.66)
        else if (carry) dir.set(side*.15,.05+.61*rise,.43+.23*rise)
        else if (held) dir.set(side*.25,.16+side*kick*.32,b.motion==='escape' ? .48 : .23)
        else if (hit) dir.set(side*.4,.41*pulse-.24,-.18*pulse)
        else dir.set(side*.15,.14*pulse,.49)
        const weight=throwing ? 1-T.MathUtils.smoothstep(age,6,12) : push || hit ? Math.min(1,pulse*2.3) : 1
        arm.quaternion.identity().slerp(rotation.setFromUnitVectors(rest,dir.normalize()),weight)
        arm.scale.setScalar(throwing ? 1+(.67-.32*release)*weight : carry ? 1.12+.55*rise : 1+.16*weight)
      }
    }
    badge.position.y=b.held!==null ? 2.52 : held ? 1.75 : carry ? 1.55 : 1.8
  }
  return {figure,pose,badge,fight,bounce,advance:(distance:number)=>{step+=distance*5}}
}

export function mountArena(host: HTMLElement, input: Input) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const canvas=renderer.domElement
  host.replaceChildren(canvas)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(47,1,.1,65)
  const skyMap=sky()
  scene.background=skyMap
  scene.fog=new T.Fog('#b0eafe',15,44)
  const sunlight=new T.DirectionalLight(0xfff3dc,2.03)
  sunlight.position.set(-5,12,6)
  sunlight.castShadow=true
  sunlight.shadow.mapSize.set(1024,1024)
  sunlight.shadow.normalBias=.024
  sunlight.shadow.radius=3
  Object.assign(sunlight.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:34})
  sunlight.shadow.camera.updateProjectionMatrix()
  const rim=new T.DirectionalLight(0xffc9de,1.17)
  rim.position.set(3,5,-6)
  scene.add(new T.HemisphereLight(0xfffaf4,0xd6c1f5,1.48),sunlight,rim)
  const mat=new T.Mesh(new RoundedBoxGeometry(arena.width,.5,arena.depth,3,.22),new T.MeshPhongMaterial({color:0xff764b}))
  mat.position.y=-.255
  const pair: ReturnType<typeof player>[] = []
  function avatarAt(i: number) {
    if (pair[i]) return pair[i]
    const {colour,x,z}=roomSeats[i]
    const avatar=player(colour,i)
    avatar.figure.position.x=x
    avatar.figure.position.z=z
    scene.add(avatar.figure)
    return pair[i]=avatar
  }
  avatarAt(0)
  avatarAt(1)
  let {figure,pose,badge}=pair[0]
  const top=floor()
  const toys=playground()
  const {fixed,ride,canopy,basket,balloonTop,roof}=attractions()
  const props=addToys(scene)
  const obstacles=[...course(),...fixed,canopy,balloonTop]
  const stars=prizes.map(goldenStar)
  const boxes=obstacles.map(mesh=>new T.Box3().setFromObject(mesh).expandByScalar(.16))
  top.receiveShadow=true
  for (const mesh of obstacles) mesh.castShadow=mesh.receiveShadow=true
  for (const toy of toys) toy.receiveShadow=true
  scene.add(mat,top,...toys,...obstacles,...stars,ride,basket)
  const shadowMap=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#251754f0')
    g.addColorStop(.65,'#39227981')
    g.addColorStop(1,'#39227900')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(1.22,.84),new T.MeshBasicMaterial({
    map:shadowMap,transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.y=.008
  const secondShadow=shadow.clone()
  secondShadow.material=shadow.material.clone()
  secondShadow.visible=false
  scene.add(shadow,secondShadow)
  let previous: DropSnapshot | undefined
  let current: DropSnapshot | undefined
  const buffer=new SnapshotBuffer()
  const movement=new LocalMovement()
  const predicted=new T.Vector3(), serverPosition=new T.Vector3(), predictionRay=new T.Ray()
  let snapLocal=true, lastFrame=0
  const displayed=new T.Vector3(seats[0].x,.7,0)
  const from=displayed.clone()
  const target=displayed.clone()
  const focus=new T.Vector3(), sightline=new T.Ray(), hit=new T.Vector3()
  const doorway=new T.Raycaster()
  let received=0, lastLanding=-1000, stride=0, frame=0, fromHeight=basket.position.y
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const controller=controls(canvas,draw,input)
  const {orbit}=controller
  let idleFrame=0
  function draw() {
    clearTimeout(idleFrame)
    if (!frame) frame=requestAnimationFrame(render)
  }
  function resize() {
    const {clientWidth:width,clientHeight:height}=host
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    skyMap.repeat.x=Math.min(1,camera.aspect/1.5)
    skyMap.offset.x=(1-skyMap.repeat.x)/2
    camera.fov=54 + Math.max(0,1.35-camera.aspect)*16
    camera.updateProjectionMatrix()
    draw()
  }
  canvas.addEventListener('webglcontextrestored',draw)
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  resize()
  function aim() {
    const {pitch, yaw, radius}=orbit
    const feet=figure.position.y
    const home=roomSeats[current?.seat ?? 0].x
    const follow=T.MathUtils.smoothstep(Math.hypot(displayed.x-home,displayed.z),0,2.5)
    focus.set(displayed.x-home*(1-follow),1.35+feet*.92,displayed.z)
    if (current?.duel) {
      const watching = !current.duel.fighters[current.seat].active
      const rivalSeat = watching ? current.duel.fighters.findIndex(fighter=>fighter.active)
        : current.duel.opponent ?? -1
      focus.set(displayed.x,Math.max(0,feet)+1.12,displayed.z)
      if (rivalSeat >= 0) {
        const rival=pair[rivalSeat].figure.position
        const blend=watching ? 1 : .5*(1-T.MathUtils.smoothstep(displayed.distanceTo(rival),3,7))
        focus.lerp(rival,blend)
        focus.y+=1.12*blend
      }
    }
    const horizontal=Math.cos(pitch)*radius
    const dx=Math.sin(yaw), dz=Math.cos(yaw)
    // Lift the boom near the perimeter instead of passing through the backdrop.
    const limit=(origin:number, direction:number, edge:number) =>
      direction === 0 ? Infinity : (edge-Math.sign(direction)*origin)/Math.abs(direction)
    const arm=Math.max(.2,Math.min(horizontal,limit(focus.x,dx,13),limit(focus.z,dz,dz<0 ? 22 : 11.1)))
    const lift=Math.max(0,horizontal-arm)
    camera.position.set(focus.x+arm*dx,Math.max(.45,focus.y+radius*Math.sin(pitch)+lift*.66),focus.z+arm*dz)
    camera.lookAt(focus)
    // Ghost only the pieces that cross the sightline to the toy.
    sightline.origin.copy(camera.position)
    sightline.direction.subVectors(displayed,camera.position).normalize()
    const range=camera.position.distanceTo(displayed)-.28
    obstacles.forEach((mesh,i)=>{
      const box=boxes[i]
      let obscured=box.containsPoint(camera.position) ||
        (!!sightline.intersectBox(box,hit) && camera.position.distanceTo(hit)<range)
      if (obscured && mesh===roof) {
        // The arch has an open centre inside the box. Check the actual triangles.
        doorway.ray.copy(sightline)
        doorway.far=range
        obscured=doorway.intersectObject(mesh,false).length>0
      }
      if (mesh.material.transparent!==obscured) {
        mesh.material.transparent=obscured
        mesh.material.depthWrite=!obscured
        mesh.material.opacity=obscured ? .2 : 1
        mesh.material.needsUpdate=true
      }
    })
    for (const star of stars) star.quaternion.copy(camera.quaternion)
  }
  function render() {
    frame=0
    const now=performance.now()
    const t=T.MathUtils.clamp((now-received)*.015,0,1)
    const net=current?.lobby?.phase==='playing' && !current.lobby.suspended ? buffer.blend(now) : undefined
    const local=net && current?.duel?.fighters[current.seat]
    if (local && current) {
      serverPosition.set(local.x,local.y,local.z)
      const next=movement.predict(local,received,now)
      predicted.set(next.x,next.y,next.z)
      const distance=serverPosition.distanceTo(predicted)
      if (current.riding || reduced.matches || local.motion!=='idle') predicted.copy(serverPosition)
      else if (distance>.001) {
        predictionRay.origin.copy(serverPosition)
        predictionRay.direction.subVectors(predicted,serverPosition).normalize()
        if (boxes.some(box=>!!predictionRay.intersectBox(box,hit) && hit.distanceTo(serverPosition)<distance+.18)) {
          predicted.copy(serverPosition)
        }
      }
      if (snapLocal || !local.active || local.motion!=='idle' || displayed.distanceTo(predicted)>.85) {
        displayed.copy(predicted)
      } else displayed.lerp(predicted,1-Math.exp(-Math.min(50,now-lastFrame)/33))
      snapLocal=false
    } else displayed.lerpVectors(from,target,t)
    lastFrame=now
    const feet=displayed.y-.7
    const settle=(now-lastLanding)/340
    const squash=reduced.matches || settle>=1 || settle<0 ? 0 : Math.sin(settle*tau)*(1-settle)*.13
    figure.scale.set(1+squash/2,1-squash,1+squash/2)
    figure.position.set(displayed.x,feet,displayed.z)
    const dx=target.x-from.x, dz=target.z-from.z
    const run=Math.hypot(dx,dz)
    if (current) {
      const angle=(current.tick-2+2*t)*carousel.speed/30
      ride.rotation.y=canopy.rotation.y=angle
      basket.position.y=T.MathUtils.lerp(fromHeight,current.basket,t)
      balloonTop.position.y=basket.position.y+4.88
      boxes[boxes.length-1].setFromObject(balloonTop).expandByScalar(.15)
      props.render(current,t,displayed,orbit.yaw,orbit.pitch)
      if (current.duel) {
        for (const [i,b] of current.duel.fighters.entries()) {
          if (!b.active) continue
          const remote=net && i!==current.seat ? net.after.duel?.fighters[i] : undefined
          const older=remote?.active ? net?.before.duel?.fighters[i] : undefined
          if (remote?.active) pair[i].fight(older?.active ? older : remote,remote,net!.t,now,reduced.matches)
          else pair[i].fight(previous?.duel?.fighters[i] ?? b,b,t,now,reduced.matches)
          if (local && i===current.seat) pair[i].figure.position.set(displayed.x,feet,displayed.z)
          pair[i].badge.visible=orbit.pitch<1 && (i===current.seat || !current.duel.close || current.duel.grip>0)
        }
      } else {
        badge.position.y=current.held===null ? 1.8 : 2.52
        badge.visible=Math.hypot(displayed.x,displayed.z)<3 && orbit.pitch<1
        pair[1-current.seat].badge.visible=badge.visible
        if (current.held!==null) figure.rotation.y=orbit.yaw+Math.PI
        else if (run>.005) figure.rotation.y=Math.atan2(dx,dz)
        const gait=reduced.matches || run<.005 ? 0 : Math.sin(stride+run*t*4.5)
        pose(gait,!current.settled,current.held!==null)
        const parked=pair[1-current.seat]
        parked.pose(0,false,false)
        if (!reduced.matches) {
          parked.bounce(now,0)
          if (current.settled && current.held===null) pair[current.seat].bounce(now,gait)
        }
      }
    }
    secondShadow.visible=false
    if (current?.duel?.opponent !== undefined) {
      const other=pair[current.duel.opponent].figure.position
      secondShadow.visible=other.y>=-.05 && Math.abs(other.z)<arena.depth/2
      secondShadow.position.set(other.x,.008,other.z)
      secondShadow.material.opacity=Math.max(0,.86-Math.max(other.y,0)*.18)
      secondShadow.scale.setScalar(1+other.y*.17)
    }
    shadow.position.set(displayed.x,.008,displayed.z)
    shadow.visible=feet>=-.05 && Math.abs(displayed.z)<arena.depth/2
    shadow.material.opacity=Math.max(0,.86-Math.max(feet,0)*.18)
    shadow.scale.setScalar(1+feet*.17)
    aim()
    renderer.render(scene,camera)
    if (t<1 || settle<1 || (net && now-received<160)) draw()
    else if (!reduced.matches && current && !current.duel) idleFrame=window.setTimeout(draw,45)
  }
  return {
    controller,
    move(command:MoveCommand) {
      movement.send(command,performance.now())
      draw()
    },
    resetNetwork() {
      movement.clear()
      buffer.clear()
      snapLocal=true
    },
    update(next:DropSnapshot) {
      if (current && next.tick<=current.tick) return
      if (next.lobby) {
        const prior=current?.duel?.fighters[current.seat], local=next.duel?.fighters[next.seat]
        if (next.drop!==current?.drop || next.lobby.phase!==current.lobby?.phase ||
            next.lobby.suspended!==current.lobby?.suspended || prior?.active!==local?.active ||
            (prior?.motion!==local?.motion && local?.motion!=='idle')) {
          movement.clear()
          snapLocal=true
        }
        movement.acknowledge(next.inputAck ?? 0)
        buffer.push(next,performance.now())
      }
      for (const [i, fighter] of (next.duel?.fighters ?? []).entries()) {
        if (fighter.active || i===next.seat) avatarAt(i)
        if (pair[i]) pair[i].figure.visible=fighter.active
      }
      if (!next.duel) {
        pair[0].figure.visible=pair[1].figure.visible=true
        pair.slice(2).forEach(avatar=>{avatar.figure.visible=false})
      }
      if (next.seat!==current?.seat || (!!current?.duel!==!!next.duel)) {
        pair[next.seat].pose(0,false,false)
        if (!next.duel) {
          const parked=pair[1-next.seat]
          parked.figure.position.set(seats[1-next.seat].x,0,0)
          parked.figure.rotation.y=0
          parked.figure.scale.setScalar(1)
          parked.badge.position.y=1.8
          parked.pose(0,false,false)
        }
        ;({figure,pose,badge}=pair[next.seat])
      }
      if (!next.duel && current?.settled && next.settled && next.drop===current.drop && next.height===current.height &&
          next.held===current.held && next.basket===current.basket && next.nearby===current.nearby &&
          next.z > -5 && next.props.every((p,i)=>p===current?.props[i] ||
            p?.every((value,j)=>value===current?.props[i]?.[j])) &&
          next.x===current.x && next.z===current.z && next.stars===current.stars) {
        if (!target.equals(from)) {
          from.copy(target)
          draw()
        }
        current=next
        return
      }
      if (current && !current.settled && next.settled) lastLanding=performance.now()
      // A slow frame can span several packets. Always interpolate the latest pair
      // so the avatar and its supporting platform share the same simulation time.
      const prior=current && next.drop===current.drop && next.tick===current.tick+2 ? current : next
      if (current?.duel && previous?.duel) {
        for (const [i,f] of current.duel.fighters.entries()) {
          if (!f.active || !pair[i]) continue
          const p=previous.duel.fighters[i]
          pair[i].advance(Math.hypot(f.x-p.x,f.z-p.z))
        }
      }
      previous=prior
      props.update(prior,next)
      fromHeight=prior.basket
      stars.forEach((star,i)=>{star.visible=!next.duel && !(next.stars & (1<<i))})
      stride+=Math.hypot(target.x-from.x,target.z-from.z)*4.5
      target.set(next.x,next.height,next.z)
      if (next.drop!==current?.drop) figure.rotation.y=0
      from.set(prior.x,prior.height,prior.z)
      current=next
      received=performance.now()
      draw()
    },
    dispose() {
      controller.dispose()
      clearTimeout(idleFrame)
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextrestored',draw)
      scene.traverse(obj=>{
        if (obj instanceof T.Sprite) {
          obj.material.map?.dispose()
          obj.material.dispose()
        }
        if(obj instanceof T.Mesh){
          obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
        }
      })
      skyMap.dispose()
      sunlight.shadow.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }
}
