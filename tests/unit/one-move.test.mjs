import assert from 'node:assert/strict'
import {test} from 'node:test'
import {boards,challenge,maxScore,path} from '../../src/games/one-move/boards.ts'
import {complete,loadProgress,unlocked} from '../../src/games/one-move/progress.ts'
import {aimAt,wrap,LIMIT,origin,preview,radius,Round} from '../../src/games/one-move/round.ts'

function play(index,angle,seed=0) {
  const round=new Round(index,seed)
  assert(round.launch(angle))
  for(let i=0;i<LIMIT && !round.finished;i++) round.step()
  assert(round.finished)
  return round
}

test('each of the 30 One Move boards has a winning shot and scores each target just once',()=>{
  const winners=[44,18,288,174,138,0,132,42,84,6,
    120,120,240,120,36,98,70,276,122,338,86,276,28,36,286,2,156,22,72,58]
  assert.equal(boards.length,winners.length)
  let timedOut=false,settled=false
  for(const [index,angle] of winners.entries()) {
    const board=boards[index], round=play(index,angle)
    assert(round.cleared,board.name)
    assert(round.hits.length>=board.goal)
    const active=round.pieces.filter(p=>!p.body.isStatic)
    assert(active.length>=30 && active.length<=60)
    for(const p of active.filter(p=>p.kind!=='domino')) {
      assert.equal(p.body.circleRadius,radius)
      assert.equal(p.width,radius*2)
      assert.equal(p.height,p.width)
    }
    assert(round.tick>=360 && round.tick<=1080)
    assert.equal(round.hits.length,active.filter(p=>p.hit!==undefined).length)
    assert.equal(round.score,round.hits.reduce((sum,h)=>sum+h.points,0))
    assert(round.score<=maxScore(index))
    assert.equal(round.bestCombo,Math.max(...round.hits.map(h=>h.combo)))
    assert(round.hits.some(h=>h.bonus && h.points>=40))
    timedOut ||= round.tick===LIMIT
    settled ||= round.tick<LIMIT && round.hits.length<active.length-1
    const score=round.score
    round.step()
    assert.equal(round.score,score)
    assert.equal(round.launch(0),false)
  }
  assert(timedOut && settled)
})

test('one launch only, with full-circle aiming and a guide matching the initial flight',()=>{
  const r=new Round(0)
  r.step()
  assert.equal(r.tick,0)
  assert.equal(aimAt(origin.x,200),0)
  for(let angle=0;angle<360;angle++) {
    const a=angle*Math.PI/180
    assert.equal(aimAt(origin.x+60*Math.sin(a),origin.y+60*Math.cos(a)),angle)
  }
  assert.equal(wrap(-1),359)
  assert.equal(wrap(360),0)
  for(const bad of [Infinity,NaN,-Infinity]) assert(!r.launch(bad))
  assert(r.launch(19))
  assert(!r.launch(-19))
  const guide=preview(19)
  for(let i=1;i<=8;i++) {
    r.step()
    const pt=guide.next().value, actual=r.marble.body.position
    assert(Math.hypot(actual.x-pt.x,actual.y-pt.y)<.01)
  }
  assert.equal(r.hits.length,0)
})

test('the marble banks off the ceiling and the preview follows its return',()=>{
  const round=new Round(0)
  round.launch(180)
  let returned=false
  for(const pt of preview(180)) {
    round.step()
    if(round.hits.length) break
    const {position,velocity}=round.marble.body
    if(velocity.y>0) returned=true
    assert(Math.hypot(pt.x-position.x,pt.y-position.y)<8)
  }
  assert(returned && round.hits.length>0)
})

test('the same seed repeats, star impulses vary across seeds and a shot can miss the goal',()=>{
  const first=play(0,boards[0].aim)
  assert.deepEqual(first.hits,play(0,boards[0].aim).hits)
  const bumperBoard=new Round(10)
  assert(bumperBoard.pieces.some(piece=>piece.kind==='bumper' && piece.body.isStatic))
  const rollerBoard=new Round(11)
  assert(rollerBoard.pieces.some(piece=>piece.kind==='roller' && !piece.body.isStatic))
  const different=play(0,boards[0].aim,24681357)
  assert.deepEqual(first.hits[0],different.hits[0])
  assert.notDeepEqual(first.hits,different.hits)
  const miss=play(0,13)
  assert(!miss.cleared)
  assert.equal(miss.hits[0].points,10)
  assert.equal(miss.hits[1].points,12)
})

test('challenge links carry one board and optional score and reject invalid values',()=>{
  const read=(i,n)=>challenge(new URL(path(i,n),'https://playroom.example').search)
  assert.deepEqual(read(9,630),{index:9,target:630})
  const url=new URL(path(3,123,4294967295),'https://playroom.example')
  assert.deepEqual(challenge(url.search),{index:3,target:123,seed:4294967295})
  assert.equal(challenge('?v=2&board=7&seed=4294967296').seed,undefined)
  assert.deepEqual(read(0,0),{index:0,target:0})
  assert.deepEqual(read(3),{index:3,target:undefined})
  assert.deepEqual(read(29),{index:29,target:undefined})
  assert.deepEqual(challenge('?v=2&board=31'),{index:0,target:undefined})
  for(const query of ['?board=2','?v=3&board=2','?v=1&board=2&board=1','?v=1&board=11']) {
    assert.deepEqual(challenge(query),{index:0,target:undefined})
  }
  for(const score of ['-1','9999','42.6','50&score=2','']) {
    assert.deepEqual(challenge('?v=1&board=3&score='+score),{index:2,target:undefined})
  }
})

test('only a clear or an explicit skip unlocks one level and a skip can be redeemed',()=>{
  let progress=loadProgress(null)
  assert.equal(unlocked(progress),0)
  assert.deepEqual(complete(progress,2,'cleared'),[])
  progress=complete(progress,0,'skipped')
  assert.deepEqual(progress,['skipped'])
  assert.equal(unlocked(progress),1)
  assert.deepEqual(loadProgress(JSON.stringify(progress)),progress)
  progress=complete(progress,0,'cleared')
  assert.deepEqual(complete(progress,0,'skipped'),['cleared'])
  for(let i=1;i<boards.length-1;i++) progress=complete(progress,i,'cleared')
  assert.equal(unlocked(progress),boards.length-1)
  assert.equal(complete(progress,boards.length-1,'skipped'),progress)
  progress=complete(progress,boards.length-1,'cleared')
  assert.equal(unlocked(progress),boards.length-1)
  assert(progress.every(s=>s==='cleared'))
  assert.deepEqual(loadProgress('["cleared",null]'),[])
  assert.deepEqual(loadProgress('broken'),[])
})
