import {drawFace} from './faces.ts'
import {WIDTH,HEIGHT,radius,preview,type Piece,type Round,type Point} from './round.ts'

type Pen=CanvasRenderingContext2D
const ink='#151427', cream='#fffbe2', gold='#ffda41'
const paints=['#45e6d2','#ff6887','#a88aff','#57bcff']
const tau=Math.PI*2

function dot(c:Pen,x:number,y:number,r:number,color:string,border=0) {
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fillStyle=color
  c.fill()
  if(border) {
    c.strokeStyle=ink
    c.lineWidth=border
    c.stroke()
  }
}

function box(c:Pen,x:number,y:number,w:number,h:number,r:number,color:string,border=0) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fillStyle=color
  c.fill()
  if(border) {
    c.strokeStyle=ink
    c.lineWidth=border
    c.stroke()
  }
}

function rail(c:Pen,w:number,h:number) {
  const x=-w/2,y=-h/2
  box(c,x,y+4,w,h,5,'#14132b93')
  box(c,x,y,w,h,5,'#52567f',2)
  box(c,x+2,y+1,w-4,3,2,'#adb4dc')
  for(let i=x+14;i<w/2-12;i+=12) {
    c.fillStyle='#36385e'
    c.beginPath()
    c.moveTo(i,5); c.lineTo(i+4,-2); c.lineTo(i+9,-2); c.lineTo(i+5,5)
    c.fill()
  }
  for(const sign of [-1,1]) dot(c,sign*(w/2-7),1,2,'#ccd2f9',1)
}

function domino(c:Pen,p:Piece) {
  box(c,-9.5,-22,19,50,4,'#10102a99')
  box(c,-9.5,-25,19,50,4,paints[p.color],2.4)
  box(c,-8,19,16,5,2,'#23184940')
  box(c,-7,-23,14,3,2,'#ffffff99')
  box(c,-7,-1,14,1.5,1,'#1c143277')
  for(const [x,y] of [[-3,-15],[3,-8],[0,10]]) dot(c,x,y,y>0?3:2.4,ink)
}

function spring(c:Pen) {
  dot(c,0,2,16,'#15142b88')
  dot(c,0,0,radius,'#ff7026',2.5)
  dot(c,0,-1,12,gold)
  c.beginPath()
  for(let i=0;i<10;i++) {
    const a=i*tau/10,r=i%2?5:10
    c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
  }
  c.fillStyle=cream
  c.fill()
  c.strokeStyle='#c14315'
  c.lineWidth=1.6
  c.stroke()
}

function roller(c:Pen) {
  dot(c,0,0,radius,'#617da5',2.5)
  dot(c,-1,-2,11,'#bfe3ff')
  box(c,-11,-3,22,7,2,'#476183')
  for(const x of [-6,6]) dot(c,x,.5,2,'#e7f4ff')
}

function bumper(c:Pen) {
  dot(c,0,0,radius,'#7affda',2.5)
  dot(c,0,0,10,'#087967')
  dot(c,0,0,5,'#dcfff6')
  for(const x of [-11,11]) dot(c,x,-5,1.7,cream)
}

// Stop the dotted guide at first contact, including sloped rails.
function touches({x,y}:Point,p:Piece,r:number) {
  if(p.kind==='marble') return false
  const {position,angle}=p.body
  const dx=x-position.x,dy=y-position.y
  if(p.kind==='spring'||p.kind==='roller'||p.kind==='bumper') return Math.hypot(dx,dy)<=r+p.width/2
  const u=dx*Math.cos(angle)+dy*Math.sin(angle)
  const v=dy*Math.cos(angle)-dx*Math.sin(angle)
  return Math.hypot(Math.max(0,Math.abs(u)-p.width/2),Math.max(0,Math.abs(v)-p.height/2))<=r
}

function guide(c:Pen,round:Round,angle:number) {
  let count=0
  for(const pt of preview(angle)) {
    count++
    if(pt.bank) dot(c,pt.x,pt.y,5,gold,1.5)
    if(round.pieces.some(p=>touches(pt,p,radius))) {
      c.setLineDash([4,5])
      c.strokeStyle=cream
      c.lineWidth=1.8
      c.beginPath()
      c.arc(pt.x,pt.y,radius,0,tau)
      c.stroke()
      c.setLineDash([])
      break
    }
    if(count%2===0) dot(c,pt.x,pt.y,2.7,pt.banked ? gold : cream)
  }
}

function label(c:Pen,x:number,y:number,text:string,color:string,size:number) {
  c.font=size+'px "Archivo Black", sans-serif'
  c.textAlign='center'
  c.strokeStyle=ink
  c.lineWidth=4
  c.strokeText(text,x,y)
  c.fillStyle=color
  c.fillText(text,x,y)
}

export function paint(c:Pen,round:Round,angle:number,trail:Point[],reduce:boolean,face:number) {
  const scale=c.canvas.width/WIDTH
  c.setTransform(scale,0,0,scale,0,0)
  c.clearRect(0,0,WIDTH,HEIGHT)
  c.lineJoin='round'
  if(!round.started) guide(c,round,angle)
  if(!reduce) {
    for(const [i,pt] of trail.entries()) dot(c,pt.x,pt.y,2+i,'#ffdc4340')
  }
  for(const p of round.pieces) {
    const {x,y}=p.body.position
    c.save()
    c.translate(x,y)
    c.rotate(p.body.angle)
    if(p.hit!==undefined) {
      const age=round.tick-p.hit
      if(age<30 && !reduce) dot(c,0,0,32-age/2,'#fff7af77')
      if(age>25) c.globalAlpha=.52
    }
    switch(p.kind) {
      case 'domino': domino(c,p);break
      case 'rail': rail(c,p.width,p.height);break
      case 'spring': spring(c);break
      case 'roller': roller(c);break
      case 'bumper': bumper(c);break
      case 'marble': drawFace(c,face);break
    }
    c.restore()
  }
  if(reduce) return
  for(const hit of round.hits) {
    const t=(round.tick-hit.tick)/68
    if(t>=1) continue
    c.save()
    c.globalAlpha=Math.min(1,(1-t)*2)
    const radius=18+t*(hit.bonus?76:38)
    for(let i=0;i<7;i++) {
      const a=i*tau/7+hit.tick
      dot(c,hit.x+Math.cos(a)*radius,hit.y+Math.sin(a)*radius+t*t*22,3*(1-t),i%2?gold:paints[i%4])
    }
    label(c,Math.max(24,Math.min(WIDTH-24,hit.x)),hit.y-25-36*t,'+'+hit.points,hit.bonus?gold:cream,hit.bonus?20:15)
    c.restore()
  }
  if(round.combo>=3 && !round.finished) {
    label(c,WIDTH/2,52,round.combo+'× COMBO!',gold,26)
  }
}
