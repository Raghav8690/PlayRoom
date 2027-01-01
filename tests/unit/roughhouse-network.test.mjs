import assert from 'node:assert/strict'
import {test} from 'node:test'
import {LocalMovement, SnapshotBuffer} from '../../src/games/roughhouse/network.ts'

test('remote interpolation advances in order, holds during missing samples and clears on respawn',()=>{
  const buffer=new SnapshotBuffer()
  for(let i=0;i<3;i++) buffer.push({tick:2*i,drop:1},100+200*i/3)
  const first=buffer.blend(250)
  assert.equal(first.before.tick,0)
  assert.equal(first.after.tick,2)
  assert.ok(first.t>0 && first.t<1)
  const held=buffer.blend(500)
  assert.equal(held.after.tick,4)
  assert.equal(held.t,1)
  buffer.push({tick:6,drop:1},511)
  const afterGap=buffer.blend(511)
  assert.equal(afterGap.after.tick,4)
  assert.equal(afterGap.t,1)
  buffer.push({tick:8,drop:2},600)
  assert.equal(buffer.blend(600).before.drop,2)
})

test('local prediction caps distance and drops acknowledged jumps and held poses',()=>{
  const movement=new LocalMovement()
  const pose={x:0,y:.7,z:0,vx:0,vy:0,vz:0,active:true,grounded:true,held:null,motion:'idle'}
  movement.send({sequence:1,drop:1,x:1,z:0,jump:true},100)
  const immediate=movement.predict(pose,100,155)
  assert.ok(immediate.x>0 && immediate.y>.7)
  const capped=movement.predict(pose,100,195)
  assert.ok(capped.x<=.48 && capped.y<=1.18)
  movement.acknowledge(1)
  assert.equal(movement.predict(pose,150,195).y,.7)
  assert.deepEqual(movement.predict({...pose,motion:'held'},150,195),{x:0,y:.7,z:0})
  movement.clear()
  assert.deepEqual(movement.predict(pose,150,195),{x:0,y:.7,z:0})
})
