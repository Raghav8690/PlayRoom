export type Point = [number,number]
const board:Point[] = [[0,0],[400,0],[400,400],[0,400]]

export function area(points:Point[]) {
  let sum=0
  points.forEach(([x,y],i)=>{
    const [u,v]=points[(i+1)%points.length]
    sum+=x*v-y*u
  })
  return Math.abs(sum)/2
}

export function cut(shape:Point[],a:Point,b:Point) {
  const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy)
  if(!Number.isFinite(length) || length<12) return null
  const nx=-dy/length, ny=dx/length
  const distance=([x,y]:Point)=>nx*(x-a[0])+ny*(y-a[1])
  // Collinear joins between disconnected pieces cancel in the signed area.
  // Use the clipped board as a mask so those joins never leave visible seams.
  function clip(points:Point[],side:number) {
    const out:Point[]=[]
    points.forEach((p,i)=>{
      const q=points[(i+1)%points.length]
      const s=distance(p)*side, t=distance(q)*side
      if(s>=0) out.push(p)
      if(s*t<0) out.push([p[0]+(q[0]-p[0])*s/(s-t),p[1]+(q[1]-p[1])*s/(s-t)])
    })
    return out
  }
  const left=clip(shape,1), right=clip(shape,-1)
  const A=area(left), B=area(right)
  if(Math.min(A,B)<1e-6) return null
  // Require the actual swipe to span the cut, including all lobes.
  const hits=left.filter(p=>Math.abs(distance(p))<1e-7)
    .map(([x,y])=>((x-a[0])*dx+(y-a[1])*dy)/length)
  if(!hits.length || Math.min(...hits)<-1e-6 || Math.max(...hits)>length+1e-6) return null
  return {score:100*(1-Math.abs(A-B)/(A+B)), percent:100*A/(A+B),
    halves:[1,-1].map(side=>({mask:clip(board,side),x:side*nx*13,y:side*ny*13}))}
}
export type Cut = NonNullable<ReturnType<typeof cut>>

export function percentages(percent:number) {
  const first=Math.round(percent*100)
  return [first,10000-first].map(value=>(value/100).toFixed(2)+'%')
}

export function dailySeed() {
  return Number(new Date().toISOString().slice(0,10).replaceAll('-',''))
}
export function challenge(query:string) {
  const params=new URLSearchParams(query)
  const seed=params.get('seed')??''
  const mode=params.get('mode')??'five'
  const single=mode==='practice'
  const target=params.get('score')??''
  const valid=(key:string)=>params.getAll(key).length===1
  const version=params.get('v')
  if(!valid('v') || (version!=='1' && version!=='2') || !valid('seed') || !/^\d{1,10}$/.test(seed) ||
    +seed>0xffffffff || params.getAll('mode').length>1 || (!single && mode!=='five'))
    return {seed:dailySeed(),single:false,target:undefined,version:2 as const}
  return {seed:+seed,single,version:version==='1' ? 1 as const : 2 as const,target:valid('score') && /^\d{1,3}\.\d{2}$/.test(target) &&
    +target<=(single?100:500) ? +target : undefined}
}
export function path(seed:number,single:boolean,score?:number,version:1|2=2) {
  return '/games/perfect-cut/?v='+version+'&mode='+(single?'practice':'five')+'&seed='+seed+
    (score===undefined?'':'&score='+score.toFixed(2))
}
