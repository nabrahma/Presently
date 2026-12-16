import { pixelPaths } from './Artwork'

const pencil = pixelPaths([
  [
    1,
    1,
    [
      '.............KKKK...',
      '............KPPPRK..',
      '...........KKPPPRRK.',
      '..........KWKKPRRRK.',
      '.........KKWWKKRRK..',
      '........KYKKWWKKK...',
      '.......KYWWKKWWK....',
      '......KYWWYYKKK.....',
      '.....KYWWYYRYK......',
      '....KYWWYYRYK.......',
      '...KYWWYYRYK........',
      '..KYWWYYRYK.........',
      '..KKWYYRYK..........',
      '.KWKKYRYK...........',
      '.KWWKKYK............',
      '.KWWWKK.............',
      'KKKWWK..............',
      'KKKKK...............',
      'KK..................',
      '...KKKKKKKKKKKKKKKK.'
    ]
  ]
])

export function PencilArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 22 23" className={className} shapeRendering="crispEdges">
      {pencil}
    </svg>
  )
}
