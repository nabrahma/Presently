// One character per pixel. A dot leaves the previous layer visible.
export const palette: Record<string, string> = {
  K: '#101016',
  W: '#fffcef',
  S: '#d2cfe0',
  V: '#afa1ff',
  D: '#7560d4',
  L: '#abfb58',
  G: '#55ae50',
  R: '#ff4d42',
  P: '#ff9780',
  Y: '#ffcc54',
  B: '#58bdfd'
}

const calendar = [
  '....KKKK.........KKKK....',
  '...KWWSSK.......KWWSSK...',
  '...KWWSKK.......KWWSKK...',
  '.KKKWWSKKKKKKKKKKWWSKKKK.',
  'KVVKWWSKVVVVVVVVKWWSKVVVK',
  'KVVKWSSKVVVVVVVVKWSSKVVVK',
  'KVVVKKKVVVVVVVVVVKKKVVVDK',
  'KVVVVVVVVVVVVVVVVVVVVVVDK',
  'KDDDDDDDDDDDDDDDDDDDDDDDK',
  'KKKKKKKKKKKKKKKKKKKKKKKKK',
  'KWWWWWWWWWWWWWWWWWWWWWWSK',
  'KWWWWWWWWWWWWWWWWWWWWWWSK',
  'KWWWWWWWKKWWWWWWWKKWWWWSK',
  'KWWWWWWWKKWWWWWWWKKWWWWSK',
  'KWWWWWWWKKWWWWWWWKKWWWWSK',
  'KWWWWWWWWWWWWWWWWWWWWWWSK',
  'KWWWWPPPWWKWWWWKWWWPPPWSK',
  'KWWWWWWWWWWKKKKWWWWWWWWSK',
  'KWWWWWWWWWWWWWWWWWWWWWWSK',
  'KWWWWWWWWWWWWWWWWWWWWWSSK',
  'KSSSSSSSSSSSSSSSSSSSSSSDK',
  'KKKKKKKKKKKKKKKKKKKKKKKKK',
  '.KDDDDDDDDDDDDDDDDDDDDDDK',
  '..KKKKKKKKKKKKKKKKKKKKKK.'
]

const peace = [
  '..KKK...KKK.',
  '.KWWWK.KWWWK',
  '.KWSWK.KWSWK',
  '.KWSWK.KWSWK',
  '..KWWKKWWSK.',
  '..KWWKKWWSK.',
  '.KKWWWWWKKK.',
  'KWWKKKKWKWWK',
  'KWWWWWWKKWWK',
  'KSSKKKKWWSSK',
  '.KWWWWWWWSK.',
  '..KWWWWSSK..',
  '..KKKKKKKK..',
  '..KWWWWSSK..',
  '...KKKKKK...'
]

const fist = [
  '..KKKKKK..',
  '.KWWWWSK..',
  '.KKKKKKKK.',
  'KWWWWKWWWK',
  'KWKWKWWWSK',
  'KWKWKSSSK.',
  '.KSSSSSK..',
  '..KKKKK...'
]

const sneaker = [
  '...KKKKKK.....',
  '..KLLLKKWK....',
  '..KLLKKLKWKK..',
  '.KLLLKLKLLWWK.',
  '.KLGGLKLLLWWK.',
  'KGGGGGGGGGGGKK',
  'KKKKKKKKKKKKKK',
  'KWWWWWWWWWWWSK',
  '.KKKKKKKKKKKK.'
]

const heel = [
  '...KKKKKK..',
  '..KWWKLLLK.',
  '.KWKKLLLGGK',
  '.KWKLLGGGKK',
  'KWKLLLKSK..',
  'KWKLKKWK...',
  'KSKLLWK....',
  '.KKWWK.....',
  '..KKK......'
]

const arms = [
  '..................................WW.',
  '................................WWWW.',
  '...WWWWWW......................WWWW..',
  '..WWWWWWWW...................WWWW....',
  '.WWWW...WWW................WWWW......',
  '.WWW........................WW.......'
]

export type Layer = [x: number, y: number, rows: string[]]

// Link the hip, knee and ankle with a three-pixel line, snapping to cells.
function leg(hip: number, y: number, kneeX: number, kneeY: number, x: number, ankle: number): Layer {
  const pixels = Array.from({ length: 12 }, () => Array<string>(38).fill('.'))
  function line(x1: number, y1: number, x2: number, y2: number) {
    const steps = Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), 1)
    for (let i = 0; i <= steps; i++) {
      const cx = Math.round(x1 + ((x2 - x1) * i) / steps) - 8
      const cy = Math.round(y1 + ((y2 - y1) * i) / steps) - 22
      for (let j = -1; j <= 1; j++) pixels[cy + j].fill('W', cx - 1, cx + 2)
    }
  }
  line(hip, y, kneeX, kneeY)
  line(kneeX, kneeY, x, ankle)
  return [8, 22, pixels.map((row) => row.join(''))]
}

// Flight, contact, weight transfer and push-off. The back heel folds up
// while the planted shoe moves left at the speed of the ground.
const poses = [
  // lift, heel x/y, toe x/y, back knee x/y, front knee x/y
  [0, 4, 25, 33, 28, 20, 30, 34, 25],
  [1, 6, 24, 31, 29, 20, 31, 35, 27],
  [2, 8, 24, 28, 30, 20, 31, 34, 28],
  [2, 11, 25, 24, 30, 22, 31, 32, 29],
  [1, 14, 27, 20, 30, 24, 30, 30, 30],
  [0, 12, 28, 24, 28, 24, 28, 32, 26],
  [0, 9, 28, 28, 26, 23, 29, 34, 24],
  [0, 6, 27, 32, 26, 21, 30, 35, 24]
]

export const strides = poses.map(([lift, hx, hy, tx, ty, bx, by, fx, fy], i): Layer[] => [
  [
    0,
    8 + lift,
    ['.....VVVVVVVV'.slice(i % 4), '..............', 'WWWWWWWWWWWW'.slice(i % 5), '..............', '....VVVVVV']
  ],
  [9, 12 + lift, arms],
  [3, 17 + lift, fist],
  [9, 17 + lift, ['WW', 'W']],
  leg(23, 24 + lift, bx, by, hx + 8, hy + 3),
  leg(31, 24 + lift, fx, fy, tx + 4, ty + 2),
  [14, 2 + lift, calendar],
  [42, lift, peace],
  [44, 14 + lift, ['WW']],
  [hx, hy, heel],
  [tx, ty, sneaker],
  [14 - i, 37, ['DDDDDDDDDDDD']],
  [28 - ((i * 3) % 17), 38, ['WWWWWWWWW']]
])

// Each glint is centred on its middle pixel. The arms extend by one cell per step.
export const glints = [
  ['.x.', 'xxx', '.x.'],
  ['..x..', '..x..', 'xxxxx', '..x..', '..x..'],
  ['...x...', '...x...', '..xxx..', 'xxxxxxx', '..xxx..', '...x...', '...x...']
]
