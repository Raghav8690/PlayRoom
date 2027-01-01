import assert from 'node:assert/strict'
import test from 'node:test'
import {setTimeout as delay} from 'node:timers/promises'
import {connect, createServer} from 'node:net'
import {once} from 'node:events'
import {matchMaker} from '@colyseus/core'
import {Client, CloseCode} from '@colyseus/sdk'
import {DropWorld, physicsReady, tickRate} from '../dist/physics.js'
import {startServer} from '../dist/server.js'
import {carousel, lift, slide, toys} from '../dist/fairground.js'
import {seats} from '../dist/course.js'

test('the capsule falls and settles on the top of the box after 90 fixed steps', async t => {
  await physicsReady
  const world = new DropWorld()
  t.after(() => world.dispose())
  assert.equal(tickRate, 30)
  const initial = world.height
  world.step()
  world.reset()
  assert.ok(world.height < initial)
  assert.equal(world.drop, 1)
  while (world.tick < 90) world.step()
  assert.ok(Math.abs(world.height - 0.7) < 0.01)
  assert.ok(world.settled)
  world.reset()
  assert.equal(world.height, initial)
  assert.equal(world.drop, 2)
})

function walk(world, x, z, jump = false) {
  for (let i = 0; i < 90; i++) {
    const p = world.position
    world.drive(3*(x - p.x), 3*(z - p.z), jump && i === 0)
    world.step()
    if (i > 8 && Math.hypot(x - world.position.x, z - world.position.z) < .03 && world.settled) break
  }
  for (let i = 0; i < 9; i++) {
    world.drive(0, 0, false)
    world.step()
  }
  assert.ok(Math.hypot(x - world.position.x, z - world.position.z) < .1, 'reachable pad at ' + [x, z])
}

test('the rail stops a runner, jumps clear it and stale controls stop moving the toy', async t => {
  await physicsReady
  const world = new DropWorld()
  t.after(() => world.dispose())
  walk(world, 0, 0)
  const before = world.position.z
  world.drive(0, Number.NaN, false)
  world.step()
  assert.ok(Math.abs(world.position.z-before)<1e-6)
  for (let i = 0; i < 33; i++) {
    world.drive(0, -1, false)
    world.step()
  }
  assert.ok(Math.abs(world.position.z + 3.33) < .03)
  walk(world, 0, -5.15, true)
  world.drive(1, 0, false)
  for (let i = 0; i < 30; i++) world.step()
  const stopped = world.position
  assert.ok(stopped.x > 1 && stopped.x < 2)
  for (let i = 0; i < 15; i++) world.step()
  assert.ok(Math.abs(stopped.x - world.position.x) < .01)
})

test('all four stars are reachable in one run and falling off the new edge resets the course', async t => {
  await physicsReady
  const world = new DropWorld()
  t.after(() => world.dispose())
  const go = (x,z,jump) => walk(world,x,z,jump)
  go(0,0)
  go(0,-2.25)
  go(0,-5.15,true)
  go(0,-7.2,true)
  assert.equal(world.stars, 1)
  go(-2.08,-8.45)
  go(-4.15,-8.45)
  go(-4.12,-3.05)
  go(-6.15,-3.05,true)
  go(-6.15,-4.9,true)
  go(-6.15,-6.87,true)
  assert.equal(world.stars, 3)
  go(-4.1,-6.87)
  go(-4.1,0)
  go(-1.45,3.4)
  go(-1.45,5.4,true)
  go(0,7.95,true)
  assert.equal(world.stars, 11)
  go(2.2,6.55)
  go(2.15,1.96)
  go(6.1,2.05)
  go(6.8,-1.9)
  go(6.65,-4.85,true)
  go(8.15,-6.55,true)
  go(9.45,-7.65,true)
  assert.equal(world.stars, 15)
  assert.equal(world.drop, 1)
  for (let i = 0; i < 70 && world.drop === 1; i++) {
    world.drive(1,0,false)
    world.step()
  }
  assert.equal(world.drop, 2)
  assert.equal(world.stars, 0)
  assert.ok(Math.abs(world.position.x-seats[0].x)<.001)
  assert.equal(world.position.z, 0)
})

async function startCourse(t) {
  await physicsReady
  const world = new DropWorld()
  t.after(() => world.dispose())
  walk(world, 0, 0)
  return world
}

test('a nearby toy can be picked up, put down, carried and thrown off the edge for a timed return', async t => {
  const world = await startCourse(t)
  const use = (action, id = 0) => world.props.use({action, id, yaw: Math.PI/2, pitch: 0})
  assert.equal(world.props.nearby, 0)
  use('pick', 3)
  assert.equal(world.props.held, null)
  use('pick')
  use('pick')
  assert.equal(world.props.held, 0)
  assert.equal(world.props.poses()[0], null)
  world.step()
  use('put')
  for (let i=0; i<25; i++) world.step()
  assert.equal(world.props.held, null)
  assert.equal(world.props.nearby, 0)
  use('pick')
  walk(world, -4.12, 0)
  walk(world, -4.12, -9.3)
  walk(world, -9.5, -9.35)
  assert.equal(world.props.held, 0)
  use('throw')
  assert.equal(world.props.held, null)
  for (let i=0; i<16; i++) world.step()
  assert.ok(world.props.poses()[0][0] < -12)
  for (let i=0; i<60 && world.props.poses()[0]; i++) world.step()
  assert.equal(world.props.poses()[0], null)
  for (let i=0; i<89; i++) world.step()
  assert.equal(world.props.poses()[0], null)
  world.step()
  assert.ok(Math.abs(world.props.poses()[0][0] - toys[0].x) < .01)
})

test('cushions and the plush can be held, thrown and restored on reset', async t => {
  const world = await startCourse(t)
  for (const id of [1, 2]) {
    const {x,z}=toys[id]
    walk(world, x*.65, z*.65)
    assert.equal(world.props.nearby,id)
    const input={id,yaw:0,pitch:.26}
    world.props.use({...input,action:'pick'})
    world.step()
    assert.equal(world.props.held,id)
    world.props.use({...input,action:'throw'})
    for(let i=0;i<10;i++) world.step()
    assert.ok(world.props.poses()[id][2] < world.position.z-1.8)
    world.reset()
    walk(world,0,0)
    assert.ok(Math.abs(world.props.poses()[id][2]-z)<.03)
  }
})

test('the castle steps lead to the slide and a second staircase reaches the crown', async t => {
  const world=await startCourse(t)
  const go=(x,z,jump)=>walk(world,x,z,jump)
  function balcony(){
    go(3.96,-2.1)
    go(4.02,-7.7)
    go(6.46,-8.95)
    go(6.46,-10.7,true)
    go(6.46,-12.25,true)
    go(6.45,-14.11,true)
    go(slide.x,-14.23)
    assert.ok(Math.abs(world.height-slide.top-.7)<.02)
  }
  balcony()
  for (let i=0; i<20 && world.rides.riding!=='slide'; i++) {
    world.drive(0,1,false)
    world.step()
  }
  assert.equal(world.rides.riding,'slide')
  world.drive(0,0,false)
  for (let i=0; i<42; i++) world.step()
  assert.ok(world.position.z > slide.end)
  assert.ok(Math.abs(world.height-.7)<.02)
  world.reset()
  go(0,0)
  balcony()
  go(2.28,-14.04)
  go(1.08,-13.53,true)
  go(-.25,-15.07,true)
  go(.1,-16.63,true)
  go(1.52,-17.94,true)
  go(2.73,-16.2,true)
  assert.ok(world.height > 5.8)
})

test('a jump boards the rotating carousel and the balloon rises and returns after dismount', async t => {
  const world=await startCourse(t)
  const go=(x,z,jump)=>walk(world,x,z,jump)
  go(-4.12,0)
  go(-4.12,-9.3)
  go(-4.1,-11.04,true)
  for (let i=0; i<35 && world.rides.riding!=='carousel'; i++) {
    world.drive(.25,-1,i===0)
    world.step()
  }
  assert.equal(world.rides.riding,'carousel')
  const start=world.position
  world.drive(0,0,false)
  for(let i=0; i<60; i++) world.step()
  const end=world.position
  assert.ok(Math.hypot(end.x-start.x,end.z-start.z) > .6)
  assert.ok(Math.hypot(end.x-carousel.x,end.z-carousel.z) < carousel.radius)
  world.reset()
  go(0,0)
  go(-4.12,0)
  go(-4.12,-9.3)
  go(-8.4,-9.35)
  go(-8.4,-10.72,true)
  go(lift.x,lift.z,true)
  for (let i=0; i<90; i++) world.step()
  assert.equal(world.rides.riding,'balloon')
  assert.ok(Math.abs(world.height-lift.high-.7)<.02)
  for(let i=0;i<100;i++){
    world.drive(0,i<23?1:0,i===0)
    world.step()
  }
  assert.equal(world.rides.riding,null)
  assert.ok(Math.abs(world.rides.height-lift.low)<.02)
  assert.equal(world.drop,2)
})

async function until(condition, description) {
  for (let tries = 0; tries < 250; tries++) {
    if (condition()) return
    await delay(20)
  }
  assert.fail(description)
}

test('two clients share a drop, tolerate a skipped sample and resume the same seat', {timeout: 18000}, async t => {
  const server = await startServer(0)
  const {port} = server.transport.server.address()
  const url = 'http://127.0.0.1:' + port
  const sdk = new Client(url)
  const active = new Set()
  t.after(async () => {
    await Promise.all([...active].map(room => room.leave()))
    await server.gracefullyShutdown(false)
  })

  const rejected = await fetch(url + '/matchmake/create/drop_test', {
    method: 'POST', headers: {Origin: 'https://unrelated.invalid', 'Content-Type': 'application/json'},
    body: '{}'
  })
  assert.equal(rejected.ok, false)
  assert.equal((await matchMaker.query({name: 'drop_test'})).length, 0)

  const a = await sdk.joinOrCreate('drop_test')
  active.add(a)
  const first = new Map()
  let started, elapsed
  a.onMessage('snapshot', sample => {
    if (!started) started = {tick: sample.tick, time: performance.now()}
    if (sample.tick === started.tick + 2 * tickRate) elapsed = performance.now() - started.time
    first.set(sample.tick, sample)
  })
  const b = await new Client(url).joinOrCreate('drop_test')
  active.add(b)
  assert.equal(a.roomId, b.roomId)
  assert.notEqual(a.sessionId, b.sessionId)
  const second = new Map()
  let skipped
  b.onMessage('snapshot', sample => {
    if (sample.drop === 2 && !skipped) skipped = sample.tick
    else second.set(sample.tick, sample)
  })
  await until(() => [...first.values()].some(s => s.settled && s.observers === 2), 'first landing')
  a.send('drop')
  b.send('drop')
  await until(() => [...second.values()].some(s => s.drop === 2 && s.settled), 'shared second landing')
  assert.ok(skipped)
  assert.ok(!second.has(skipped))
  assert.ok(second.has(skipped + 2))
  assert.deepEqual(second.get(skipped + 2), first.get(skipped + 2))
  assert.ok(second.get(skipped + 2).height > 1)
  assert.ok([...first.values()].every(s => s.tick % 2 === 0 && s.drop <= 2))
  await until(() => elapsed !== undefined, 'two seconds of simulation')
  // Allow scheduling jitter, but catch a second timer stealing time from the room clock.
  assert.ok(elapsed > 1300 && elapsed < 3300, `60 room ticks took ${elapsed} ms`)

  const session = b.sessionId
  const previousTick = Math.max(...second.keys())
  b.reconnection.minUptime = 0
  b.reconnection.delay = 100
  const resumed = new Promise(resolve => b.onReconnect.once(resolve))
  b.connection.close(CloseCode.MAY_TRY_RECONNECT, 'test disconnect')
  await resumed
  await until(() => [...second.values()].some(s => s.observers === 2 &&
    s.tick > previousTick + 2 && first.has(s.tick)), 'snapshots after reconnect')
  assert.equal(b.sessionId, session)
  assert.equal(b.roomId, a.roomId)
  const latest = [...second.keys()].filter(tick => first.has(tick)).at(-1)
  assert.deepEqual(second.get(latest), first.get(latest))
  await Promise.all([a.leave(), b.leave()])
  active.clear()
  await until(() => !matchMaker.getLocalRoomById(a.roomId), 'dispose after the last client leaves')
})

test('practice swaps pads, blocks passage through the partner and keeps the chosen seat on reset', async t => {
  const world=await startCourse(t)
  for (const seat of [1,0]) {
    world.reset(seat)
    for(let i=0;i<50;i++) world.step()
    assert.ok(world.settled)
    assert.ok(Math.abs(world.position.x-seats[seat].x)<.001)
    assert.equal(world.props.nearby,seat)
    const direction=Math.sign(seats[1-seat].x)
    for(let i=0;i<35;i++) {
      world.drive(direction,0,false)
      world.step()
    }
    assert.ok(Math.abs(world.position.x-(seats[1-seat].x-direction*.54))<.04)
    world.reset()
    assert.equal(world.seat,seat)
    for(let i=0;i<50;i++) world.step()
  }
})

async function sparring(t) {
  const world=await startCourse(t)
  world.setSpar(true)
  for (let n=0;n<36;n++) world.step()
  const [a,b]=world.spar.fighters
  const steps=n=>{while(n-->0) world.step()}
  const approach=()=>{
    for (let i=0;i<13;i++) {
      world.spar.drive(0,{x:1,z:0,jump:false})
      world.step()
    }
    world.spar.drive(0,{x:0,z:0,jump:false})
    steps(8)
  }
  return {world,a,b,steps,approach}
}

test('a miss has recovery, a connecting push moves a resisting rival and a clash pushes both',async t=>{
  const {world,a,b,steps,approach}=await sparring(t)
  const fight=world.spar
  fight.act(0,'push')
  steps(1)
  assert.equal(b.motion,'idle')
  assert.equal(fight.snapshot(false).fighters[0].cooldown,21)
  approach()
  fight.act(0,'push')
  fight.act(1,'push')
  const start=a.body.translation().x
  const other=b.body.translation().x
  steps(1)
  assert.equal(a.motion,'hit')
  assert.equal(b.motion,'hit')
  fight.drive(1,{x:-1,z:0,jump:false})
  steps(8)
  assert.ok(a.body.translation().x<start-.5)
  assert.ok(b.body.translation().x>other+.5)
})

test('a lift raises a solid opponent gradually and a running throw adds forward momentum',async t=>{
  const {world,a,b,steps,approach}=await sparring(t)
  approach()
  world.spar.act(0,'lift')
  steps(3)
  assert.equal(a.motion,'carry')
  assert.ok(b.body.translation().y<.95)
  steps(14)
  assert.ok(b.body.translation().y>1.45)
  for (let i=0;i<18;i++) {
    world.spar.drive(0,{x:1,z:0,jump:false})
    world.step()
  }
  assert.ok(a.body.linvel().x>4 && a.body.linvel().x<4.8)
  world.spar.act(0,'push')
  steps(1)
  assert.equal(world.spar.snapshot(false).grip,0)
  assert.ok(b.body.linvel().x>10 && b.body.linvel().y>3)
  assert.equal(a.motion,'throw')
  steps(45)
  assert.ok(b.grounded)
  world.setSpar(false)
  steps(40)
  assert.ok(!world.spar && world.settled)
  assert.equal(world.props.nearby,0)
})

for (const counter of ['jump','push','reverse']) {
  test('the lifted player can break a grip by using '+counter,async t=>{
    const {world,a,b,steps,approach}=await sparring(t)
    approach()
    world.spar.act(0,'lift')
    steps(1)
    const fight=world.spar
    for (let i=0;i<44;i++) {
      fight.act(1,'push')
      fight.drive(1,{x:0,z:i%2 ? -1:1,jump:true})
      world.step()
    }
    assert.equal(fight.snapshot(false).grip,1)
    assert.equal(fight.snapshot(false).secure,true)
    steps(1)
    assert.equal(fight.snapshot(false).secure,false)
    for(let i=0;i<50 && a.motion==='carry';i++) {
      if(counter==='push' && i%9===0) fight.act(1,'push')
      fight.drive(1,{x:0,z:counter==='reverse' ? (i%12<6 ? 1:-1) : 0,jump:counter==='jump' && i%9===0})
      world.step()
    }
    assert.equal(a.motion,'hit')
    assert.equal(fight.snapshot(false).grip,0)
    steps(30)
    assert.ok(b.grounded)
  })
}

test('sparring binds each tab to one fighter and hands an empty seat back to the bot',async t=>{
  const server=await startServer(0)
  const url='http://127.0.0.1:'+server.transport.server.address().port
  const a=await new Client(url).joinOrCreate('drop_test')
  const b=await new Client(url).joinOrCreate('drop_test')
  let left,right
  a.onMessage('snapshot',s=>{left=s})
  b.onMessage('snapshot',s=>{right=s})
  t.after(async()=>{
    await a.leave()
    await server.gracefullyShutdown(false)
  })
  await until(()=>left?.settled && right?.settled,'course ready')
  b.send('spar',true)
  await until(()=>left.duel && right.duel && left.settled && right.settled,'both fighters landed')
  assert.equal(left.seat,0)
  assert.equal(right.seat,1)
  assert.equal(right.duel.bot,false)
  b.send('drive',{x:-1,z:0,jump:false})
  await until(()=>right.x<.7,'P2 moved left')
  assert.ok(Math.abs(left.x-seats[0].x)<.02)
  await b.leave()
  await until(()=>left.duel?.bot,'bot takes over')
  a.send('spar',false)
  await until(()=>!left.duel && left.settled,'back to the course')
})

test('a standing throw clears three metres even without a run-up',async t=>{
  const {world,b,steps,approach}=await sparring(t)
  approach()
  world.spar.act(0,'lift')
  steps(20)
  const origin=b.body.translation().x
  world.spar.act(0,'push')
  steps(1)
  assert.ok(b.body.linvel().x>7 && b.body.linvel().x<8)
  assert.equal(b.motion,'thrown')
  for (let i=0;i<35 && !b.grounded;i++) {
    assert.equal(b.motion,'thrown')
    steps(1)
  }
  assert.ok(b.grounded)
  assert.equal(b.motion,'roll')
  world.spar.act(1,'strike')
  steps(1)
  assert.equal(b.motion,'roll')
  steps(16)
  assert.equal(b.motion,'idle')
  assert.ok(b.body.translation().x>origin+3)
})

test('one strike input alternates a fast punch and a stronger kick, with recovery between taps',async t=>{
  const {world,a,b,steps,approach}=await sparring(t)
  approach()
  const f=world.spar
  f.act(0,'strike')
  steps(1)
  assert.equal(a.motion,'punch')
  f.act(0,'strike')
  steps(3)
  assert.equal(b.motion,'idle')
  assert.equal(a.nextStrike,'kick')
  steps(1)
  assert.equal(b.motion,'hit')
  const jab=b.body.linvel().x
  assert.ok(jab>1)
  steps(14)
  for (let i=0;i<8;i++) {
    f.drive(0,{x:.5,z:0,jump:false})
    steps(1)
  }
  f.drive(0,{x:0,z:0,jump:false})
  steps(4)
  f.act(0,'strike')
  steps(6)
  assert.equal(a.motion,'kick')
  assert.equal(b.motion,'idle')
  steps(1)
  assert.equal(b.motion,'hit')
  assert.ok(b.body.linvel().x>jab+1)
  assert.equal(a.nextStrike,'punch')
})

test('a whiff cannot hit a distant fighter or damage a held partner',async t=>{
  const {world,a,b,steps,approach}=await sparring(t)
  world.spar.act(0,'strike')
  steps(16)
  assert.equal(b.motion,'idle')
  assert.ok(Math.abs(b.body.translation().x-seats[1].x)<.01)
  approach()
  world.spar.act(0,'lift')
  steps(14)
  world.spar.act(0,'strike')
  world.spar.act(1,'strike')
  steps(8)
  assert.equal(a.motion,'carry')
  assert.equal(b.motion,'held')
})

test('the same grab and throw intents handle toys and opponents in Spar',async t=>{
  const {world,a,b,steps,approach}=await sparring(t)
  const grip={intent:'grip',yaw:0,pitch:0}
  const release={...grip,intent:'throw'}
  world.grab(0,grip)
  world.grab(1,grip)
  assert.equal(world.props.heldBy(a.body),0)
  assert.equal(world.props.heldBy(b.body),1)
  world.grab(1,release)
  assert.equal(world.props.heldBy(b.body),null)
  assert.equal(world.props.heldBy(a.body),0)
  world.grab(0,release)
  assert.equal(world.props.heldBy(a.body),null)
  approach()
  world.grab(0,grip)
  steps(14)
  assert.equal(a.motion,'carry')
  assert.equal(b.motion,'held')
  world.grab(0,release)
  steps(1)
  assert.equal(a.motion,'throw')
  assert.equal(b.motion,'thrown')
})

test('private fighters agree across 150 ms RTT, reject duplicate input and rematch with the same seats', {timeout: 45000}, async t => {
  const server = await startServer(0)
  const port = server.transport.server.address().port
  const url = 'http://127.0.0.1:' + port
  const sockets = new Set()
  const slowLink = createServer(lower=>{
    const upper=connect(port,'127.0.0.1')
    for (const [source,target] of [[lower,upper],[upper,lower]]) {
      sockets.add(source)
      source.setNoDelay(true)
      source.on('close',()=>sockets.delete(source))
      source.on('error',()=>target.destroy())
      source.on('data',data=>setTimeout(()=>{if (!target.destroyed) target.write(data)},75))
      source.on('end',()=>setTimeout(()=>target.end(),75))
    }
  }).listen(0,'127.0.0.1')
  await once(slowLink,'listening')
  const host = await new Client(url).create('private_spar')
  const friend = await new Client('http://127.0.0.1:'+slowLink.address().port).joinById(host.roomId)
  t.after(async () => {
    await Promise.all([host.leave(), friend.leave()])
    for (const socket of sockets) socket.destroy()
    await new Promise(resolve=>slowLink.close(resolve))
    await server.gracefullyShutdown(false)
  })
  let left, right
  const hostPoses = new Map()
  const friendPoses = new Map()
  host.onMessage('snapshot', s => {
    left = s
    if (s.duel) hostPoses.set(s.tick, s.duel.fighters)
  })
  friend.onMessage('snapshot', s => {
    right = s
    if (s.duel) friendPoses.set(s.tick, s.duel.fighters)
  })
  const playing = () => left?.lobby.phase === 'playing' && right?.lobby.phase === 'playing'
  const result = () => left?.lobby.phase === 'result' && right?.lobby.phase === 'result'
  const simulation = matchMaker.getLocalRoomById(host.roomId).simulation
  await until(() => left?.duel && right?.duel, 'private sparring seats')
  host.send('ready', true)
  friend.send('ready', true)
  await until(playing, 'both ready and countdown completed')
  assert.equal(left.seat, 0)
  assert.equal(right.seat, 1)
  const rtt = await new Promise(resolve=>friend.ping(resolve))
  assert.ok(rtt>=135 && rtt<500,`simulated round trip was ${rtt} ms`)

  const initial = right.x
  const drive = (sequence,x,jump=false,drop=right.drop)=>friend.send('drive',{sequence,drop,x,z:0,jump})
  drive(1,1,false,right.drop-1)
  await delay(350)
  assert.equal(right.inputAck,0)
  assert.ok(Math.abs(right.x-initial)<.02)
  drive(1,1)
  await until(() => right.x > initial + .15 && right.inputAck===1, 'delayed client movement acknowledged')
  assert.equal(left.inputAck,0,'acknowledgements are per seat')
  drive(2,0)
  await delay(500)
  assert.deepEqual(hostPoses.get(right.tick), friendPoses.get(right.tick))
  drive(3,0,true)
  await until(() => right.height > 1.2 && right.inputAck===3, 'one jump reaches its apex')
  await until(() => right.settled, 'jump landed')
  drive(3,0,true)
  await delay(350)
  assert.equal(right.inputAck,3)
  assert.ok(right.settled, 'a duplicated jump cannot fire after landing')
  const strike = {action:'strike',sequence:4,drop:right.drop}
  friend.send('fight',strike)
  await until(() => right.inputAck===4 && right.duel.fighters[1].nextStrike==='kick', 'strike acknowledged')
  await until(() => right.duel.fighters[1].cooldown===0, 'strike recovered')
  friend.send('fight',strike)
  await delay(350)
  assert.equal(right.duel.fighters[1].nextStrike,'kick','a retransmitted strike cannot start a second attack')

  // Place both bodies below the edge before one physics tick to exercise the draw.
  const fall = seat => {
    const body = simulation.spar.fighters[seat].body
    body.setTranslation({x: 0, y: -3.1, z: 0}, true)
  }
  fall(0)
  fall(1)
  await until(result, 'both players receive a result')
  assert.equal(left.lobby.result, 'draw')
  assert.deepEqual(left.lobby, right.lobby)
  assert.ok(left.lobby.score.every(score => score === 0))

  const advance = async () => {
    const drop = left.drop
    host.send('continue', drop)
    host.send('continue', drop)
    await until(() => left.lobby.ready[0], 'host voted to continue')
    assert.equal(left.lobby.phase, 'result', 'one seat cannot start a new round')
    friend.send('continue', drop)
    await until(playing, 'both votes begin the next round')
    host.send('continue', drop)
    friend.send('continue', drop)
  }

  for (let stars = 1; stars <= 3; stars++) {
    await advance()
    fall(1)
    await until(result, 'both players receive a round winner')
    assert.deepEqual(left.lobby, right.lobby)
    assert.equal(left.lobby.result, 0)
    assert.equal(left.lobby.score[0], stars)
    assert.ok(left.lobby.score.slice(1).every(score => score === 0))
    assert.equal(left.lobby.matchOver, stars === 3)
  }
  await advance()
  assert.equal(left.lobby.round, 1)
  assert.ok(left.lobby.score.every(score => score === 0))
  assert.equal(left.seat, 0)
  assert.equal(right.seat, 1)
})

test('private rooms start solo, seat eight people and score only the final elimination', {timeout: 25000}, async t => {
  const server = await startServer(0)
  const url = 'http://127.0.0.1:' + server.transport.server.address().port
  const clients = []
  const latest = []
  t.after(async () => {
    await Promise.allSettled(clients.map(room => room.leave()))
    await server.gracefullyShutdown(false)
  })

  async function join(code) {
    const client = new Client(url)
    const room = await (code ? client.joinById(code) : client.create('private_spar'))
    const index = clients.push(room)-1
    room.onMessage('snapshot', sample => {latest[index] = sample})
    return room
  }

  const solo = await join()
  solo.send('ready', true)
  await until(() => latest[0]?.lobby.phase === 'playing', 'solo countdown completed')
  assert.equal(latest[0].duel.bot, true)
  assert.equal(latest[0].duel.fighters.filter(f => f.active).length, 2)
  await solo.leave()

  const host = await join()
  for (let i = 1; i < 8; i++) await join(host.roomId)
  await assert.rejects(() => new Client(url).joinById(host.roomId))
  const group = clients.slice(1)
  await until(() => group.every((_,i) => latest[i+1]?.lobby.occupied.length === 8), 'all eight seats visible')
  for (const room of group) room.send('ready', true)
  await until(() => group.every((_,i) => latest[i+1].lobby.phase === 'playing'), 'eight fighters ready')
  assert.deepEqual(latest.slice(1).map(sample => sample.seat), [0,1,2,3,4,5,6,7])
  assert.equal(latest[1].duel.bot, false)
  assert.equal(latest[1].duel.fighters.filter(f => f.active).length, 8)

  const world = matchMaker.getLocalRoomById(host.roomId).simulation
  const fall = seat => world.spar.fighters[seat].body.setTranslation({x:0,y:-3.1,z:0},true)
  fall(0)
  await until(() => !latest[1].duel.fighters[0].active, 'fallen host eliminated')
  assert.equal(latest[1].lobby.phase, 'playing')
  assert.ok(latest[1].lobby.score.every(value => value === 0))
  for (let i = 1; i < 7; i++) fall(i)
  await until(() => group.every((_,i) => latest[i+1].lobby.phase === 'result'), 'everyone receives the final result')
  assert.equal(latest[1].lobby.result, 7)
  assert.equal(latest[1].lobby.score[7], 1)
  for (const sample of latest.slice(1)) assert.deepEqual(sample.lobby, latest[1].lobby)
})

test('private seats survive a fall during reconnect and transfer the host on expiry', {timeout: 40000}, async t => {
  const server = await startServer(0)
  const url = 'http://127.0.0.1:' + server.transport.server.address().port
  const sdk = new Client(url)
  let host = await sdk.create('private_spar')
  const friend = await sdk.joinById(host.roomId)
  t.after(async () => {
    await Promise.allSettled([host.leave(), friend.leave()])
    await server.gracefullyShutdown(false)
  })

  const initialSession = host.sessionId
  const code = host.roomId
  const instance = matchMaker.getLocalRoomById(code)
  const sim = instance.simulation
  let hostState, friendState
  const sampleHost = state => { hostState = state }
  host.onMessage('snapshot', sampleHost)
  friend.onMessage('snapshot', state => { friendState = state })
  const bothPlaying = () => hostState?.lobby.phase === 'playing' && friendState?.lobby.phase === 'playing'
  host.send('ready', true)
  friend.send('ready', true)
  await until(bothPlaying, 'initial round started')
  assert.equal(friendState.lobby.host, 0)

  const body = sim.spar.fighters[0].body
  const nearby = sim.props.near(body)
  assert.notEqual(nearby, null)
  sim.props.use({id:nearby,action:'pick',yaw:0,pitch:0},body)
  assert.equal(sim.props.heldBy(body), nearby)
  sim.spar.drive(0, {x:1,z:0,jump:true})
  sim.spar.act(0, 'strike')

  const firstToken = host.reconnectionToken
  host.reconnection.enabled = false
  host.connection.close(CloseCode.MAY_TRY_RECONNECT, 'test transport drop')
  await until(() => friendState.lobby.reconnecting.includes(0), 'host seat reserved')
  assert.equal(friendState.lobby.suspended, true)
  assert.equal(friendState.lobby.host, 0)
  assert.deepEqual(friendState.lobby.occupied, [0,1])
  assert.equal(sim.props.heldBy(body), null)
  assert.deepEqual(sim.spar.fighters[0].drive, {x:0,z:0,jump:false})
  body.setTranslation({x:0,y:-3.1,z:0},true)
  await until(() => !friendState.duel.fighters[0].active, 'gravity eliminates the reserved fighter')
  assert.equal(friendState.lobby.phase, 'playing')
  assert.ok(friendState.lobby.score.every(score => score === 0))

  host = await sdk.reconnect(firstToken)
  host.onMessage('snapshot', sampleHost)
  assert.equal(host.sessionId, initialSession)
  await until(() => hostState?.lobby.phase === 'result', 'fall scored after the host returns')
  assert.equal(hostState.seat, 0)
  assert.equal(hostState.duel.fighters[0].active, false)
  assert.equal(hostState.lobby.result, 1)
  assert.equal(hostState.lobby.score[1], 1)
  assert.deepEqual(hostState.lobby.occupied, [0,1])
  assert.deepEqual(hostState.lobby.reconnecting, [])

  host.send('continue', hostState.drop)
  friend.send('continue', hostState.drop)
  await until(bothPlaying, 'second round started')
  const expiryToken = host.reconnectionToken
  host.reconnection.enabled = false
  host.connection.close(CloseCode.MAY_TRY_RECONNECT, 'test expired reservation')
  await until(() => friendState.lobby.reconnecting.includes(0), 'second reservation began')
  const started = performance.now()
  for (let tries = 0; tries < 185 && friendState.lobby.reconnecting.length; tries++) await delay(100)
  assert.ok(performance.now()-started >= 14400, 'reservation is held through grace')
  assert.deepEqual(friendState.lobby.reconnecting, [])
  assert.equal(friendState.lobby.host, 1)
  assert.equal(friendState.lobby.phase, 'waiting')
  assert.deepEqual(friendState.lobby.occupied, [1])
  assert.ok(friendState.lobby.score.every(score => score === 0))
  await assert.rejects(() => sdk.reconnect(expiryToken))
})
