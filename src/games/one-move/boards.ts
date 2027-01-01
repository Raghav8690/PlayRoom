// Four shelves, left to right. Each cell is a domino (d), a spring ball (*),
// a heavy roller (o), bare rail (-), or an opening (space). Ramps are x, y, length, tilt.
type Board = {
  name: string
  goal: number
  aim: number
  rows: string[]
  ramps: [number,number,number,number][]
  bumpers?: [number,number][]
}

export const boards:Board[] = [
  {name:'First domino',goal:16,aim:44,rows:[
    '  ddd*ddddd   ',
    'dd*dddd  dd*d ',
    '  dddddd*ddd  ',
    'ddd*dddddd*ddd',
  ],ramps:[[54,245,80,17],[426,368,80,-19]]},
  {name:'Split decision',goal:13,aim:18,rows:[
    'ddd*d    d*ddd',
    '   dd*d*ddd   ',
    'dd*ddd  ddd*dd',
    'd*dddddddddd*d',
  ],ramps:[[240,160,104,-19],[49,276,72,22],[431,276,72,-22]]},
  {name:'Downhill jam',goal:13,aim:335,rows:[
    'd*dddd*       ',
    '    dd*ddd*   ',
    '        *ddd*d',
    'dddd*dddd*dddd',
  ],ramps:[[357,168,172,-20],[85,293,116,16],[207,425,107,23]]},
  {name:'Pop rocks',goal:23,aim:0,rows:[
    ' d*d  **  d*d ',
    '   *dddddd*   ',
    'd*ddd    ddd*d',
    'dd*ddd**ddd*dd',
  ],ramps:[[240,400,105,12]]},
  {name:'The waterfall',goal:27,aim:28,rows:[
    '    *ddd  *ddd',
    'dd*ddd  d*    ',
    '    *ddd*ddddd',
    'dddd*ddddd*ddd',
  ],ramps:[[60,170,87,24],[420,287,87,-24],[60,410,87,24]]},
  {name:'Lucky bounce',goal:22,aim:6,rows:[
    'ddd*      *ddd',
    '  ddd*dd*ddd  ',
    'ddd*d    d*ddd',
    'dd*dddddddd*dd',
  ],ramps:[[189,167,82,24],[291,167,82,-24],[240,420,133,-13]]},
  {name:'Mind the gap',goal:32,aim:351,rows:[
    '   ddd*  dd*d ',
    'dd*d   d*dd   ',
    '  dd*dd   d*dd',
    'ddd*dd  dd*ddd',
  ],ramps:[[50,155,74,-20],[419,299,88,20],[240,524,43,0]]},
  {name:'Double trouble',goal:32,aim:42,rows:[
    '*dddd    dddd*',
    '  dd*    *dd  ',
    '    d*dd*d    ',
    'd*ddd*dd*ddd*d',
  ],ramps:[[240,123,107,15],[58,382,88,20],[422,382,88,-20]]},
  {name:'The zigzag',goal:24,aim:23,rows:[
    'd*ddd d*d     ',
    '     *ddd dd*d',
    '*dddd  *d     ',
    'dddd*ddddd*ddd',
  ],ramps:[[397,159,122,23],[83,286,122,-23],[397,410,122,23]]},
  {name:'Grand finale',goal:40,aim:0,rows:[
    ' dd*d ** d*dd ',
    'd*ddd    ddd*d',
    '  *ddd**ddd*  ',
    'd*dd*dddd*dd*d',
  ],ramps:[[240,291,64,14],[136,99,76,-19],[344,99,76,19]]},
  {name:'Rubber room',goal:20,aim:120,rows:[
    'dd*dd    dd*dd',
    '   d*dddd*d   ',
    'd*dddd  dddd*d',
    'ddd*dddddd*ddd',
  ],ramps:[[44,278,70,23]],bumpers:[[240,151]]},
  {name:'Heavy delivery',goal:22,aim:120,rows:[
    '  d*od    do*d',
    'o*dddd  dddd*o',
    '   dd*oo*dd   ',
    'dodd*dddd*dodd',
  ],ramps:[[77,170,88,-19],[405,408,76,21]]},
  {name:'Corner pocket',goal:22,aim:235,rows:[
    'o*dd      dd*o',
    '  *ddd  dddo  ',
    'd*do   od*d   ',
    'dd*dddddddd*dd',
  ],ramps:[[241,158,140,0],[55,276,70,24]],bumpers:[[385,262]]},
  {name:'Bumper alley',goal:26,aim:123,rows:[
    '  od*d  d*do  ',
    'dd*dd    dd*dd',
    '  ddodd*dodd  ',
    'd*dddd**dddd*d',
  ],ramps:[[240,401,94,-17]],bumpers:[[155,138],[325,139]]},
  {name:'Package drop',goal:24,aim:36,rows:[
    'd*oddd        ',
    '   dd*do      ',
    '      od*dddd ',
    'dddo*dddd*oddd',
  ],ramps:[[341,170,144,-26],[99,417,104,20]],bumpers:[[79,282]]},
  {name:'Wrecking crew',goal:23,aim:94,rows:[
    '  od*    *do  ',
    'ddo*dd  dd*odd',
    ' o*dd    dd*o ',
    'd*dddooodddd*d',
  ],ramps:[[322,140,96,20],[427,278,71,-19]],bumpers:[[83,286]]},
  {name:'The funnel',goal:25,aim:66,rows:[
    'ddo*      *odd',
    '  dd*d  d*dd  ',
    '    o*dd*o    ',
    'dd*oddddddo*dd',
  ],ramps:[[103,265,141,24],[377,265,141,-24]],bumpers:[[240,351]]},
  {name:'Shelf switch',goal:25,aim:280,rows:[
    'd*ddd   o*do  ',
    '      dd*ddddo',
    'oddd*d    d*dd',
    'dd*ddodddo*ddd',
  ],ramps:[[330,134,123,-15],[86,280,113,24],[238,424,62,12]]},
  {name:'Ricochet café',goal:29,aim:122,rows:[
    'dd*o  dd  o*dd',
    '   od*dd*do   ',
    'd*dd      dd*d',
    'dd*dddd**dd*dd',
  ],ramps:[[65,152,89,21]],bumpers:[[359,120],[120,283],[361,421]]},
  {name:'Stepping stones',goal:24,aim:334,rows:[
    ' ddod    dod* ',
    ' o*ddd  ddd*o ',
    'ddd*d  *dddodd',
    'do*dddooodd*od',
  ],ramps:[[244,154,102,-20],[52,287,95,20],[430,289,89,-22]],bumpers:[[237,396]]},
  {name:'Cross traffic',goal:26,aim:82,rows:[
    'd*ddo    odd*d',
    '  odd*  *ddo  ',
    'dd*ddodo*ddddd',
    'dodd*    *ddod',
  ],ramps:[[109,157,97,18],[371,159,97,-18]],bumpers:[[240,290],[58,421],[423,415]]},
  {name:'Tilt-a-whirl',goal:29,aim:280,rows:[
    'dd*d   dd*do  ',
    '   od*d*dd    ',
    'o*d     ddod*d',
    'dd*ddoddod*ddd',
  ],ramps:[[325,129,117,26],[157,271,107,-26],[347,411,115,-20]],bumpers:[[75,130]]},
  {name:'Twin towers',goal:24,aim:24,rows:[
    'do*dd    dd*od',
    'dd*do    od*dd',
    'd*ddd    ddd*d',
    'ddodd*dd*ddodd',
  ],ramps:[[239,374,101,9]],bumpers:[[240,150],[240,286]]},
  {name:'Chain mail',goal:29,aim:40,rows:[
    ' o*ddo  odd*o ',
    'ddodd*    *odd',
    '  d*ddoo*d*d  ',
    'dddod*dd*doddd',
  ],ramps:[[240,133,73,-16],[66,282,87,-18],[416,432,74,18]],bumpers:[[148,428]]},
  {name:'Crisscross',goal:28,aim:290,rows:[
    'ddd*od     d*o',
    'o*d     od*ddd',
    'dd*ddo  dd*dod',
    'ddod*dddd*oddd',
  ],ramps:[[372,148,128,-23],[117,282,108,23],[306,425,80,-17]],bumpers:[[240,307]]},
  {name:'Cannonball run',goal:30,aim:6,rows:[
    'ood*      *doo',
    '  oodd**ddoo  ',
    'dd*do    od*dd',
    'oddd*oddo*dddo',
  ],ramps:[[240,147,142,14],[69,277,89,22],[412,420,86,-24]],bumpers:[[233,400]]},
  {name:'Pinball gauntlet',goal:31,aim:152,rows:[
    ' d*do    od*d ',
    'ddod*  *doddod',
    '   o*ddd*o    ',
    'ddd*oddddo*ddd',
  ],ramps:[[121,161,70,-16],[365,275,99,23]],bumpers:[[315,120],[158,281],[395,413]]},
  {name:'Break the bridge',goal:27,aim:18,rows:[
    'dd*dd    dd*dd',
    'oddd*o  o*dddo',
    '  ddo*  *odd  ',
    'dd*ddddoddd*dd',
  ],ramps:[[328,133,102,-23],[172,298,75,12],[59,418,84,23]],bumpers:[[427,411]]},
  {name:'The big squeeze',goal:29,aim:68,rows:[
    'o*ddd    ddd*o',
    ' ddo*    *odd ',
    'ddodd*    *odd',
    'd*ddod**dodd*d',
  ],ramps:[[96,144,82,19],[386,271,107,-23],[360,428,77,13]],bumpers:[[315,120],[143,283]]},
  {name:'One last bounce',goal:27,aim:62,rows:[
    ' dd*od  do*dd ',
    'o*ddd    ddd*o',
    'ddod*dddd*oddd',
    'd*dod*dd*dod*d',
  ],ramps:[[240,153,94,14],[57,290,86,21],[422,426,72,-18]],bumpers:[[337,124],[142,408]]},
]

export function hitPoints(combo:number,star:boolean) {
  return 10+Math.min(10,combo-1)*2+(star?30:0)
}

export function maxScore(index:number) {
  const targets=boards[index].rows.join('').match(/[d*o]/g)??[]
  return targets.reduce((sum,cell,i)=>sum+hitPoints(i+1,cell==='*'),0)
}

export function challenge(search:string) {
  const params=new URLSearchParams(search)
  const read=(key:string)=>params.getAll(key).length===1 ? params.get(key) : null
  const board=read('board')
  const version=read('v')
  if(!['1','2'].includes(version??'') || !board || !/^[1-9]\d?$/.test(board) || +board>(version==='1'?10:boards.length))
    return {index:0,target:undefined}
  const score=read('score')
  const index=+board-1
  const raw=read('seed')
  const seed=raw && /^\d{1,10}$/.test(raw) && +raw<=0xffffffff ? +raw : undefined
  return {index,...(seed===undefined?{}:{seed}),target:score && /^\d{1,4}$/.test(score) && +score<=maxScore(index) ? +score : undefined}
}

export function path(index:number,score?:number,seed?:number) {
  return '/games/one-move/?v=2&board='+(index+1)+(score===undefined?'':'&score='+score)
    +(seed===undefined?'':'&seed='+seed)
}
