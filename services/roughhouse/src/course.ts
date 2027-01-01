// Pure course data consumed by both the server world and the local Three.js scene.
// All pieces stand on y = 0. x/z are centres, sizes are full spans in metres.
export const arena = {width: 24, depth: 20}
export const seats = [
  {name:'Tangerine', colour:'#ff9a1f', x:-1.42},
  {name:'Sky', colour:'#4fd8ff', x:1.42}
] as const
export const roomSeats = [
  {...seats[0], z: 0}, {...seats[1], z: 0},
  {name:'Berry', colour:'#ff629e', x:-2.9, z:-1.65},
  {name:'Lime', colour:'#a8eb46', x:2.9, z:-1.65},
  {name:'Grape', colour:'#b581ff', x:-2.9, z:1.65},
  {name:'Lemon', colour:'#ffde48', x:2.9, z:1.65},
  {name:'Mint', colour:'#47e2b0', x:0, z:-2.45},
  {name:'Cherry', colour:'#ff5555', x:0, z:2.45}
] as const
export type Piece = {
  kind: 'rail' | 'step' | 'post' | 'drum' | 'pool'
  x: number
  z: number
  width: number
  depth: number
  height: number
  star?: boolean
}

function box(kind: 'rail' | 'step', x: number, z: number, width: number, depth: number, height: number, star = false): Piece {
  return {kind, x, z, width, depth, height, star}
}

function round(kind: 'post' | 'drum' | 'pool', x: number, z: number, diameter: number, height: number, star = false): Piece {
  return {kind, x, z, width: diameter, depth: diameter, height, star}
}

export const pieces: Piece[] = [
  // North. Vault the striped hurdle, then hop up to the castle podium.
  box('rail', 0, -3.85, 3.7, .5, .64),
  round('drum', 0, -7.2, 2.8, .78, true),
  round('post', -3.2, -6.3, 1.02, 1.64),
  round('post', 3.2, -6.3, 1.02, 1.64),
  // West. The highest prize is accessible from the lower stair.
  box('step', -6.15, -3.15, 2.65, 1.65, .54),
  box('step', -6.15, -4.86, 2.65, 1.65, 1.08),
  box('step', -6.15, -6.87, 2.65, 2.25, 1.62, true),
  round('post', -9.4, -4.65, 1.5, 1.9),
  round('post', -9.4, -.85, 1.34, 1.34),
  // East. Hop across the soft ball bed or take the clear lane around it.
  round('pool', 6.65, -4.85, 4.1, .74),
  round('drum', 9.45, -7.65, 2.12, .9, true),
  box('rail', 5.25, .15, .5, 2.95, .71),
  round('post', 8.55, .3, 1.15, 1.45),
  // South. A slalom, two balance beams and a pair of stepping drums.
  ...[-1, 1].flatMap(side => [
    round('post', 3.7*side, 3.4, 1.12, 1.47),
    round('post', 6.65*side, 5.25, 1.42, 1.82),
    round('post', 9.65*side, 3.55, 1.15, 1.38),
    box('step', 6.6*side, 7.95, 5.4, 1.02, .66),
  ]),
  round('drum', -1.45, 5.4, 2.14, .55),
  round('drum', 0, 7.95, 2.66, 1.18, true),
]

export const prizes = pieces.filter(piece => piece.star)
