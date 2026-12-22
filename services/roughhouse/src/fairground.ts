// Pure dimensions in world metres. Both renderers and the room use these surfaces.
export const carousel = {x: -4.25, z: -14.65, top: .57, radius: 2.64, speed: .58}
export const lift = {x: -8.4, z: -12.85, radius: 1.39, low: .55, high: 4.35}
export const slide = {x: 4.2, start: -13.5, end: -9.62, top: 1.95, width: 2.02}
export const slideAngle = Math.atan2(slide.top, slide.end-slide.start)
export const slideLength = Math.hypot(slide.top, slide.end-slide.start)

export type Platform = {
  x: number, z: number, width: number, depth: number, top: number, bottom: number,
  kind: 'pad' | 'stair' | 'deck' | 'tower' | 'wall' | 'roof'
}
function pad(x: number, z: number, width: number, top: number): Platform {
  return {x,z,width,depth:width,top,bottom:top-.48,kind:'pad'}
}
function stair(x: number,z: number,top: number): Platform {
  return {x,z,width:1.78,depth:1.52,top,bottom:top-.54,kind:'stair'}
}

export const platforms: Platform[] = [
  pad(carousel.x, -11.04, 1.78, .28), pad(lift.x,-10.72,1.4,.27),
  // Right-hand approach to the slide entrance.
  stair(6.46,-10.7,.58), stair(6.46,-12.25,1.26),
  {x:slide.x,z:-15.23,width:5.96,depth:3.46,top:slide.top,bottom:-.33,kind:'deck'},
  {x:slide.x,z:-16.69,width:3.58,depth:.47,top:4.85,bottom:slide.top,kind:'wall'},
  ...[-1,1].map(side => ({
    x:slide.x+side*2.31,z:-15.77,width:1.35,depth:1.35,
    top:4.63,bottom:slide.top,kind:'tower' as const
  })),
  {x:slide.x,z:-15.22,width:5.22,depth:3.86,top:5.21,bottom:4.52,kind:'roof'},
  // Left-hand flight around the side of the house reaches the crown.
  stair(1.08,-13.53,2.61), stair(-.25,-15.07,3.26),
  stair(.1,-16.63,3.93), stair(1.52,-17.94,4.56)
]

export const toys = [
  {kind:'ball', x:-1.05, z:-.62, radius:.33, speed:9.2, mass:1.5},
  {kind:'cushion', x:1.86, z:.78, radius:.39, speed:7.6, mass:1},
  {kind:'dino', x:2.24, z:-1.94, radius:.35, speed:7, mass:2},
  {kind:'ball', x:-5.86, z:1.04, radius:.33, speed:9.2, mass:1.5},
  {kind:'cushion', x:3.38, z:6.45, radius:.39, speed:7.6, mass:1}
] as const

export const carryHeight = 1.06 // distance above the capsule centre
export function launch(id: number, yaw: number, pitch: number) {
  const speed = toys[id].speed
  return {
    x: -Math.sin(yaw)*speed,
    y: Math.max(1,5.5-pitch*4),
    z: -Math.cos(yaw)*speed
  }
}
