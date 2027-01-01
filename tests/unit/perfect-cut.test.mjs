import test from 'node:test'
import assert from 'node:assert/strict'
import {cut,area,percentages,challenge,path,dailySeed} from '../../src/games/perfect-cut/rules.ts'
import {deal,shapes} from '../../src/games/perfect-cut/shapes.ts'

const square=[[0,0],[100,0],[100,100],[0,100]]
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`)

test('a diagonal through two vertices and a central swipe give 100 points',()=>{
  for(const polygon of [square,[...square].reverse()]) {
    assert.equal(area(polygon),10000)
    near(cut(polygon,[0,0],[100,100]).score,100)
    near(cut(polygon,[50,-1],[50,110]).score,100)
  }
})

test('swapping endpoints swaps sides and preserves the unrounded score',()=>{
  const a=[100/3,-10], b=[100/3,120]
  const forward=cut(square,a,b), reverse=cut(square,b,a)
  near(forward.score,200/3)
  near(reverse.score,forward.score)
  near(reverse.percent+forward.percent,100)
  assert.deepEqual(percentages(forward.percent),['33.33%','66.67%'])
  assert.deepEqual(percentages(49.99),['49.99%','50.01%'])
})

test('a line across a U measures both separated arms',()=>{
  const u=[[0,0],[20,0],[20,60],[80,60],[80,0],[100,0],[100,100],[0,100]]
  const result=cut(u,[-1,40],[101,40])
  near(result.score,50)
  near(result.percent,75)
  assert.equal(cut(u,[-1,40],[40,40]),null)
})

test('taps, misses, edge runs, tangents and unfinished swipes cost no turn',()=>{
  for(const [a,b] of [[[10,10],[10,10]],[[50,50],[55,50]],[[0,-10],[100,-10]],
    [[-5,0],[105,0]], [[-10,10],[10,-10]], [[25,25],[150,25]], [[-15,50],[50,50]],
    [[NaN,0],[100,100]]]) assert.equal(cut(square,a,b),null)
})

test('the 50 practice shapes have unique names, no edge crossings and playable interiors',()=>{
  assert.equal(new Set(shapes.map(s=>s.name)).size,50)
  const cross=([x,y],[u,v],[p,q])=>(u-x)*(q-y)-(v-y)*(p-x)
  shapes.forEach(({points},index)=>{
    assert.deepEqual(deal(index,true),[shapes[index]])
    assert(area(points)>1000)
    const n=points.length
    for(let i=0;i<n;i++) {
      const a=points[i], b=points[(i+1)%n]
      assert.notDeepEqual(a,b)
      for(let j=i+2;j<n;j++) {
        if(i===0 && j===n-1) continue
        const c=points[j], d=points[(j+1)%n]
        // Collinear segments can be disjoint, as on the two shoulders of a T.
        if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k]) ||
          Math.max(c[k],d[k])<Math.min(a[k],b[k]))) continue
        assert(cross(a,b,c)*cross(a,b,d)>0 || cross(c,d,a)*cross(c,d,b)>0,shapes[index].name)
      }
    }
    assert(cut(points,[0,200],[400,200]))
  })
})

test('a shared seed reproduces all five distinct daily shapes and the target',()=>{
  const url=new URL(path(20261215,false,421.2351),'https://example.org')
  const parsed=challenge(url.search)
  assert.deepEqual(parsed,{seed:20261215,single:false,target:421.24,version:2})
  assert.equal(challenge('?v=1&seed=12345').seed,12345)
  const run=deal(parsed.seed,false,parsed.version)
  assert.equal(new Set(run.map(s=>s.name)).size,5)
  assert.deepEqual(run,deal(20261215,false))
  assert.notDeepEqual(run,deal(20261216,false))
  const old=challenge('?v=1&mode=five&seed=12345&score=1.00')
  assert.equal(path(old.seed,old.single,old.target,old.version),
    '/games/perfect-cut/?v=1&mode=five&seed=12345&score=1.00')
  assert.deepEqual(deal(49,true,1),[shapes[19]])
  assert.deepEqual(deal(49,true,2),[shapes[49]])
  for(const shape of run) assert(shape.points.flat().every(n=>n>=63 && n<=337))
  assert.deepEqual(challenge('?v=1&mode=practice&seed=0&score=100.00'),{seed:0,single:true,target:100,version:1})
})

test('invalid challenge parameters cannot import a target or an out-of-range seed',()=>{
  for(const params of ['v=3&seed=0','v=1&seed=-1','v=1&seed=1&seed=2','v=1&seed=4294967296']) {
    assert.deepEqual(challenge('?mode=practice&score=50.00&'+params),{single:false,seed:dailySeed(),target:undefined,version:2})
  }
  for(const value of ['100.01','NaN','12.00&score=14.00']) {
    assert.equal(challenge('?v=1&mode=practice&seed=0&score='+value).target,undefined)
  }
})

test('tilted shapes keep full precision within the 100 point limit',()=>{
  for(let i=0;i<60;i++) for(const shape of deal(i,false)) {
    const result=cut(shape.points,[200,0],[200,400])
    assert(result && result.score>0 && result.score<=100)
    near(result.score,2*Math.min(result.percent,100-result.percent))
  }
})
