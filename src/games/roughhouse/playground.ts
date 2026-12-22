import * as T from 'three'
import {Shapes, type Point} from './shapes'
import {type Piece, pieces} from '../../../services/roughhouse/src/course'

import {carousel, lift, platforms, slide, slideAngle, slideLength} from '../../../services/roughhouse/src/fairground'

const cream = '#fff9da', apricot = '#ffac12', pink = '#ff479b', coral = '#ff375d'
const pool = '#17e0e4', plum = '#8050fd', lemon = '#ffe124', mint = '#63ed96'
const tau = Math.PI * 2

function arch(s: Shapes, x: number, y: number, z: number, r: number, h: number, colour: string) {
  const points: Point[] = [[x - r, y, z]]
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * i / 16
    points.push([x - r * Math.cos(a), y + h + r * Math.sin(a), z])
  }
  points.push([x + r, y, z])
  s.tube(points, .15, colour, 48)

}

function tower(s: Shapes, x: number, z: number, h: number, radius: number) {
  s.cylinder([x, h/2, z], radius, h, '#ff9525')
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12
    s.add(new T.CylinderGeometry(radius+.02, radius+.02, h, 4, 1, true, a, tau/12),
      i % 2 ? '#ff941a' : cream, [x, h/2, z])
    s.puff([x + radius*Math.sin(a),h-.09,z + radius*Math.cos(a)], [.24,.24,.24], '#ffe4e6')
  }
  s.ring([x,h-.38,z],radius,.08,coral)
  s.puff([x,h+.05,z],[radius+.12,.53,radius+.12],pink)
  s.cylinder([x,h+.98,z],.035,1.34,apricot)
  s.star([x,h+1.6,z],.29,lemon)
}

function crown(s: Shapes) {
  const x=0,z=0
  // Crown and rounded jewels
  s.cylinder([x,.34,z],.72,.78,apricot,.87)
  s.ring([x,.08,z],.75,.095,lemon)
  for (let i=0;i<8;i++) {
    const a = tau*i/8
    const dx = Math.cos(a), dz = Math.sin(a)
    s.add(new T.CylinderGeometry(.075,.35,.62,10),lemon,
      [x+dx*.84,.96,z+dz*.84],[.29*dz,0,-.29*dx])
    s.puff([x+dx*.94,1.28,z+dz*.94],[.115,.115,.115],lemon)
    s.puff([x+dx*.814,.61,z+dz*.814],[.09,.1,.09],i%2 ? pool:coral)
  }

}

export function attractions() {
  const s=new Shapes()
  const stairs=[mint,pink,apricot,plum]
  const fixed=platforms.map(({x,z,top,bottom,width:w,depth:d,kind},i)=>{
    const h=top-bottom
    if (kind==='tower') tower(s,0,0,h,w/2)
    else if (kind==='pad') {
      s.cylinder([0,(h-.06)/2,0],w/2,h-.06,plum)
      s.cylinder([0,h-.05,0],w/2-.04,.1,pool)
      s.ring([0,h-.05,0],w/2-.068,.07,lemon)
    } else if (kind==='roof') {
      s.box([0,h/2,0],[w,h,d],pink,.32)
      s.box([0,h-.16,0],[w,.36,d],cream,.17)
      for (let j=-4;j<=4;j++) s.puff([j*.56,.19,d/2-.16],[.36,.38,.36],cream)
      arch(s,0,slide.top-bottom,1.6,1.29,1.19,pink)
      arch(s,0,slide.top-bottom,1.67,1.05,1.19,plum)
      for (const side of [-1,1]) {
        s.box([side*1.62,-1.19,1.41],[.64,2.74,.5], '#ffb638',.17)
        s.star([side*1.6,-.63,1.69],.23,lemon)
      }
      crown(s)
    } else if (kind==='wall') {
      s.box([0,h/2,0],[w,h,d], '#af427f')
      for (const side of [-1,0,1]) s.star([side*.94,1.54,.26],side===0?.45:.26,lemon)
    } else {
      s.box([0,h/2,0],[w,h,d],kind==='deck'?'#ff87b2':stairs[i%4],.18)
      s.box([0,h-.14,0],[w+.012,.08,d+.012],cream,.04)
      if (kind==='stair') {
        for(const side of [-1,1])
          s.box([side*.145,h,.06],[.41,.024,.12],cream,.011,[0,-side*.58,0])
      }
    }
    const mesh=s.mesh()
    mesh.position.set(x,bottom,z)
    return mesh
  })
  s.box([0,-.1,0],[slide.width,.2,slideLength],'#24acff',.095)
  for (const side of [-1,1]) {
    s.box([side*slide.width/2,.1,0],[.22,.4,slideLength],pool,.106)
  }
  const ramp=s.mesh(84)
  ramp.position.set(slide.x,slide.top/2,(slide.start+slide.end)/2)
  ramp.rotation.x=slideAngle
  fixed.push(ramp)

  const radius=carousel.radius
  s.cylinder([0,1.44,0],.53,2.88,plum)
  const hub=s.mesh()
  hub.position.set(carousel.x,carousel.top,carousel.z)
  fixed.push(hub)
  s.cylinder([0,-.32,0],radius,.64,pink)
  s.ring([0,-.21,0],radius,.072,cream)
  s.cylinder([0,-.018,0],radius-.12,.04,apricot)
  s.ring([0,.005,0],radius-.23,.045,lemon)
  for (let i=0;i<4;i++) {
    const a=tau*i/4, x=Math.sin(a)*1.83, z=Math.cos(a)*1.83
    s.cylinder([x,1.4,z],.065,2.8,apricot)
    s.cylinder([x,.44,z],.39,.28,i%2?pool:coral)
    s.ring([x,.44,z],.375,.055,cream)
    s.puff([x,2.46,z],[.25,.25,.25],i%2?coral:pool)
  }
  const ride=s.mesh()
  ride.position.set(carousel.x,carousel.top,carousel.z)
  for (let i=0; i<16; i++) {
    const a=tau*i/16
    s.add(new T.CylinderGeometry(.08,2.73,2.58,6,1,true,a,tau/16),i%2 ? cream:apricot,[0,1.41,0])
    s.puff([2.49*Math.sin(a),.08,2.49*Math.cos(a)], [.535,.38,.535],i%2 ? pink:coral)
    s.puff([2.95*Math.sin(a),.06,2.95*Math.cos(a)], [.11,.11,.11],cream)
  }
  s.cylinder([0,.12,0],radius,.26,plum)
  s.puff([0,2.71,0],[.23,.23,.23],coral)
  s.cylinder([0,3.04,0],.044,.81,lemon)
  s.box([.4,3.29,0],[.78,.4,.09],pink,.04,[0,0,-.12])
  const canopy=s.mesh()
  canopy.position.set(carousel.x,carousel.top+2.82,carousel.z)

  s.cylinder([0,-.26,0],lift.radius,.52,apricot)
  s.ring([0,-.38,0],lift.radius,.075,coral)
  s.ring([0,-.07,0],lift.radius,.09,lemon)
  s.cylinder([0,-.02,0],lift.radius-.05,.05,pink)
  for (const x of [-1,1]) for (const z of [-1,1]) {
    s.tube([[x*.91,0,z*.91],[x*.76,3.52,z*.76]],.036,cream,2)
  }
  const basket=s.mesh()
  basket.position.set(lift.x,lift.low,lift.z)
  for(let j=0;j<12;j++)
    s.add(new T.SphereGeometry(1.77,5,20,j*tau/12,tau/12).scale(1,1.1,1),j%2?cream:pink,[0,0,0])
  s.cylinder([0,-1.85,0],.41,.35,apricot,.73)
  const balloonTop=s.mesh()
  balloonTop.position.set(lift.x,lift.low+4.88,lift.z)
  return {fixed,ride,canopy,basket,balloonTop,roof:fixed[platforms.findIndex(p=>p.kind==='roof')]}
}

function pit(s: Shapes) {
  const x=0, z=0
  s.add(new T.CylinderGeometry(1.86,1.77,.6,64).scale(1,1,1), '#f68c38',[x,.3,z])
  s.ring([x,.64,z],1.8,.16,apricot,1)
  s.ring([x,.15,z],1.76,.049,'#ffd156',1)
  s.ring([x,.44,z],1.83,.042,'#ffbc53',1)
  s.add(new T.CylinderGeometry(1.69,1.69,.05,44).scale(1,1,1), '#da679c',[x,.57,z])
  // Close-packed rows with a subtle mound. The balls are visual, not simulated.
  for (let i=-5;i<=5;i++) for (let j=-6;j<=6;j++) {
    const u=.265*(j+.5*(i%2)), v=i*.235, d=u*u/2.49+v*v/2.49
    if (d>1.03) continue
    const colour = [pink,'#ffa5c6','#ff84b8','#ffaccf',cream,'#ff78a9','#ffabc3'][Math.abs(i*31+j*13+i*j)%7]
    s.puff([x+u,.66+.16*(1-d)+.042*Math.sin(3*i+4*j),z+v],[.146,.146,.146],colour,12)
  }
}

function balloon(s: Shapes, x: number, y: number, z: number, r: number, colour: string) {
  for (let i=0;i<10;i++) {
    const g = new T.SphereGeometry(r,6,20,i*tau/10,tau/10).scale(1,1.14,1)
    s.add(g,i%2 ? colour:cream,[x,y,z])
  }
  for (const sign of [-1,1]) {
    s.tube([[x+r*.38*sign,y-r,z],[x+r*.19*sign,y-r*1.55,z]],.016,cream,2)
  }
  s.box([x,y-1.67*r,z],[r*.52,r*.39,r*.46],apricot,.06)
}

// A continuous skyline keeps the landmark silhouettes distinct through the full orbit.
export function playground() {
  const s = new Shapes()
  const sweets = [pink, plum, pool, apricot, coral, mint]
  for (let i=0; i<60; i++) {
    const a = tau*i/60
    const x = Math.cos(a), z = Math.sin(a)
    const beyondRides = z < -.56
    const r = (beyondRides ? 30 : 22) + 1.1*Math.sin(i*2.3)
    const h = 1.8 + 2.6*(1+Math.sin(i*.76))*.5 + Math.cos(i*1.82)
    const colour = sweets[i % sweets.length]
    s.cylinder([x*r, h/2-1, z*r], 1.4, h+2, colour)
    s.puff([x*r, h, z*r], [1.4,1.25,1.4], colour)
    s.ring([x*r, h-.58, z*r], 1.41, .13, cream)
    // Leave the castle crown clear of the balloons.
    if (i%4===0 && !beyondRides) balloon(s, x*19, 6.3+Math.sin(i*7)*1.7, z*19, .83+i%3*.22, sweets[(i/4)%sweets.length])
    const distance = (beyondRides ? 23 : 15.8)+Math.sin(i*5)
    s.puff([distance*x,-.65,distance*z],[2.2,1.15+.5*Math.cos(i*3),2.2], '#fffbfc')
    s.puff([(distance+2)*x,-.25,(distance+2)*z],[2.22,1.43,2.22], '#d8ecff')
  }
  // Drape strings of candy bulbs and foil stars all the way around the playground.
  for (let section=0; section<8; section++) {
    const wire: Point[] = []
    for (let i=0; i<=16; i++) {
      const a = tau*(section+i/16)/8
      const x = 17.8*Math.cos(a), z = (Math.sin(a)<0?24:17.8)*Math.sin(a)
      const y = 7.55 - Math.sin(i*Math.PI/16)*1.65
      wire.push([x,y,z])
      if (i%4===2) s.star([x,y-.28,z],.31,lemon)
      else if (i<16) s.puff([x,y,z],[.115,.115,.115],i%2 ? cream:sweets[(i+section)%6],10)
    }
    s.tube(wire,.022,cream,16)
  }
  const backdrop = s.mesh()
  // A second landmark for the far side of the course.
  const rainbow = new Shapes()
  for (const [i, colour] of [plum,pool,mint,lemon,apricot,pink].entries()) {
    const r = 4.4+i*.56
    rainbow.add(new T.TorusGeometry(r,.33,10,56,Math.PI),colour,[0,.1,15])
  }
  for (const side of [-1,1]) for(let i=0; i<3; i++) {
    rainbow.puff([side*(4.4+i*1.34),.55,14.6],[1.53,i===1?1.75:1.21,1.42],cream)
  }
  return [backdrop, rainbow.mesh()]
}

function obstacle(p: Piece, i: number) {
  const s = new Shapes()
  const {width: w, height: h, depth: d} = p
  const colours = [pink,pool,plum,lemon,coral,mint]
  const tint = colours[i%colours.length]
  if (p.kind==='rail') {
    const length = Math.max(w,d)
    s.box([0,h/2,0],[length,h,.5],pink,.15)
    s.box([0,h-.11,0],[length+.015,.19,.51],lemon,.09)
    for (let j=-2;j<=2;j++) {
      if (Math.abs(j)*.54 > length/2-.36) continue
      s.box([j*.54,h*.42,0],[.18,h*.58,.515],cream,.04,[0,0,-.37])
    }
    for (const side of [-1,1]) {
      s.box([side*(length/2-.14),h/2,0],[.31,h+.025,.525],plum,.12)
    }
  } else if (p.kind==='step') {
    s.box([0,h/2,0],[w,h,d],tint,.16)
    s.box([0,h-.21,0],[w+.012,.088,d+.012],cream,.04)
    s.box([0,h-.105,0],[w-.055,.21,d-.055],tint,.1)
  } else if (p.kind==='pool') {
    pit(s)
  } else {
    const r = w/2, post = p.kind==='post'
    const paint = post ? tint : plum
    s.cylinder([0,h/2,0],r-.045,h,paint)
    s.ring([0,.11,0],r-.08,.085,post ? plum:pink)
    s.ring([0,h-.1,0],r-.08,.085,post ? cream:lemon)
    if (post) {
      for (let j=0; j<3; j++) s.ring([0,h*(.34+j*.14),0],r-.05,.048,j===1 ? lemon:cream)
      s.puff([0,h-.03,0],[r-.05,.1,r-.05],paint)
    } else {
      for (let j=0; j<20; j+=2) {
        s.add(new T.CylinderGeometry(r-.04,r-.04,h-.2,3,1,true,j*tau/20,tau/20),pink,[0,h/2,0])
      }
      s.cylinder([0,h-.028,0],r-.13,.06,pool)
      s.ring([0,h,0],r*.64,.036,cream)
    }
  }
  const mesh = s.mesh(48)
  if (p.kind==='rail' && d>w) mesh.rotation.y = Math.PI/2
  if (p.kind==='pool') mesh.scale.set(w/3.92,.94,d/3.92)
  mesh.position.set(p.x,0,p.z)
  return mesh
}

export function course() {
  return pieces.map(obstacle)
}

export function goldenStar(p: Piece) {
  const s = new Shapes()
  s.star([0,0,-.08],.49,'#ff8900')
  s.star([0,0,0],.412,'#ffe92f')
  s.star([-.13,.12,.12],.065,cream)
  const star=s.mesh(50)
  star.position.set(p.x,p.height+.98,p.z)
  return star
}
