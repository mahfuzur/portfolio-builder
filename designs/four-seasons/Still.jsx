// The view in the first days of spring, as plain SVG in the page. It is there before any script runs,
// and stays as the picture above the text if none ever does. The tree in it is the tree all year.
import { memo } from 'react'
import { CLOUDS, HOUSE, WORLD, cloud, fold, grass, hill, ridge, woods, written } from './land'
import { treeOf } from './tree'

const BOX = `${WORLD.x} ${WORLD.y} ${WORLD.w} ${WORLD.h}`
const [FROM, TO] = [-1000, 620]

const buds = () =>
  treeOf()
    .buds.concat(treeOf().first)
    .map(({ x, y, v: [a, b] }) => {
      const n = (v) => Math.round(v * 10) / 10
      return `M${n(x)} ${n(y)}q${n(a * 5 - b * 4)} ${n(b * 5 + a * 4)} ${n(a * 10)} ${n(b * 10)}q${n(b * 4 - a * 5)} ${n(-a * 4 - b * 5)} ${n(-a * 10)} ${n(-b * 10)}`
    })
    .join('')

export const StillBack = memo(function StillBack({ c }) {
  const { x, y } = HOUSE
  return (
    <svg viewBox={BOX} data-still="">
      {CLOUDS.map(([a, b, k], i) => (
        <path key={i} fill={c.cloud[0]} opacity=".72" d={written(cloud, a, b, k * (i % 2 ? 0.78 : 0.9))} />
      ))}
      <path fill={c.hill[0]} d={written(ridge)} />
      <path fill={c.house[0]} d={`M${x - 17} ${y - 21}h4v-22h6v6h18l12 18h-6v25h-34zM${x - 23} ${y - 19}l12-18h22l12 18z`} />
      <path fill={c.woods[0]} d={`M${x + 1} ${y - 15}h9v10h-9z`} />
      <path fill={c.woods2[0]} d={written(woods, 1, 0.8)} />
      <path fill={c.woods[0]} d={written(woods, 0, 0.8)} />
    </svg>
  )
})

export const Tree = memo(function Tree({ c }) {
  return (
    <svg viewBox={BOX}>
      <path fill={c.bark} d={treeOf().d} />
    </svg>
  )
})

export const StillFront = memo(function StillFront({ c }) {
  return (
    <svg viewBox={BOX} data-still="">
      <path fill={c.bud} d={buds()} />
      <path fill={c.blade[0]} d={written(grass, 0, 15, FROM, TO)} />
      <path fill={c.ground[0]} d={written(hill)} />
      <path fill={c.fold[0]} d={written(fold)} />
      <path fill={c.blade2[0]} d={written(grass, 2, 15, FROM, TO, true)} />
      <path fill={c.blade[0]} d={written(grass, 4, 15, FROM, TO, true)} />
    </svg>
  )
})
