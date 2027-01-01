import * as T from 'three'
import type {DropSnapshot} from '../../../shared/roughhouse/drop'
import {carryHeight, launch, toys} from '../../../services/roughhouse/src/fairground'
import {Shapes} from './shapes'

function model(id:number) {
  const s = new Shapes()
  const {kind,radius}=toys[id]
  if (kind==='ball') {
    const colours = ['#ff386c','#fff8c4','#2f96ff','#fff8c4','#ffc419','#fff8c4']
    for (let i=0;i<6;i++) s.add(new T.SphereGeometry(radius,9,24,i*Math.PI/3,Math.PI/3),
      colours[(i+id)%6],[0,0,0],[.55,0,-.7])
  } else if (kind==='cushion') {
    const colour=id===1?'#fc4a9d':'#8b60ff'
    s.box([0,0,0],[.79,.32,.65],colour,.15)
    s.box([0,0,0],[.807,.055,.662],'#ffebd4',.026)
    for (const sign of [-1,1]) {
      const star = new T.CircleGeometry(.17, 10)
      const pos=star.getAttribute('position')
      for(let i=2;i<=10;i+=2) pos.setXY(i,pos.getX(i)*.5,pos.getY(i)*.5)
      s.add(star,'#ffed63',[0,sign*.163,0],[-sign*Math.PI/2,0,0])
    }
  } else {
    const green='#62e054'
    s.puff([0,-.084,0],[.228,.255,.222],green)
    s.puff([0,-.093,.117],[.179,.204,.13],'#ffffb8')
    s.puff([0,.151,.036],[.263,.22,.231],green,22)
    s.puff([0,.092,.208],[.23,.125,.133],green)
    for (const side of [-1,1]) {
      s.puff([side*.144,-.249,.09],[.096,.08,.109],green)
      s.puff([side*.112,.2,.226],[.036,.051,.027],'#301948')
      s.puff([side*.106,.218,.248],[.014,.014,.012],'#ffffff',8)
      s.puff([side*.216,-.06,.072],[.071,.091,.105],green)
    }
    for(let j=0;j<4;j++) s.puff([0,.35-j*.133,-j*.071],[.062,.085,.087],'#ff8746')
  }
  const mesh=s.mesh(kind==='ball'?95:19)
  mesh.castShadow=true
  return mesh
}

export function addToys(scene:T.Scene) {
  const props=toys.map((_,id)=>model(id))
  const glow=new T.Mesh(new T.TorusGeometry(.5,.034,8,48), new T.MeshBasicMaterial({color:0xfff579}))
  glow.rotation.x=-Math.PI/2
  const dots=Array.from({length:12},(_,i)=>new T.Mesh(
    new T.SphereGeometry(.055,8,6),
    new T.MeshBasicMaterial({color:i%2 ? 0xffea53:0xfffffa})))
  for (const obj of [...props,glow,...dots]) {
    obj.visible=false
    scene.add(obj)
  }
  const rotation=new T.Quaternion(), end=new T.Vector3()
  const previous=props.map(()=>new T.Vector3())
  const turns=props.map(()=>new T.Quaternion())
  function update(prior: DropSnapshot, next: DropSnapshot) {
    next.props.forEach((p,id)=>{
      if (!p) return
      const start=prior.props[id] ?? p
      previous[id].fromArray(start)
      turns[id].fromArray(start,3)
    })
  }

  function render(sample: DropSnapshot, t:number, centre:T.Vector3, yaw:number, pitch:number) {
    props.forEach((mesh,id)=>{
      const p=sample.props[id]
      const rival=sample.duel?.fighters.find((fighter, seat)=>seat!==sample.seat && fighter.active && fighter.held===id)
      mesh.visible=!!p || sample.held===id || rival?.held===id
      if (sample.held===id) {
        mesh.position.copy(centre)
        mesh.position.y+=carryHeight
        mesh.rotation.set(0,yaw,0)
      } else if (rival?.held===id) {
        mesh.position.set(rival.x,rival.y+carryHeight,rival.z)
        mesh.rotation.set(0,rival.yaw+Math.PI,0)
      } else if (p) {
        mesh.position.lerpVectors(previous[id],end.fromArray(p),t)
        mesh.quaternion.slerpQuaternions(turns[id],rotation.fromArray(p,3),t)
      }
    })
    glow.visible=sample.nearby!==null
    if (sample.nearby!==null) {
      const id=sample.nearby
      glow.position.copy(props[id].position)
      glow.position.y-=toys[id].kind==='cushion' ? .12 : .27
    }
    const v=sample.held===null ? null : launch(sample.held,yaw,pitch)
    dots.forEach((dot,i)=>{
      dot.visible=!!v
      if (!v) return
      const time=(i+1)*.085
      dot.position.set(centre.x+v.x*time, centre.y+carryHeight+v.y*time-9*time*time,centre.z+v.z*time)
      dot.visible=dot.position.y>0
    })
  }
  return {update,render}
}
