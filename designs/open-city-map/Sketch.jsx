// The city as a plain drawing: the picture sent with the page, and the ground of the minimap.
import { blend, tints } from './painter'

const line = (points) => 'M' + points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')
const join = (shapes) => shapes.map((p) => line(p) + 'Z').join('')

// how much room the city takes when the sheet is turned by an angle
export function extent(city, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const e = [Infinity, Infinity, -Infinity, -Infinity]
  for (const b of [...city.blocks, ...city.parks])
    for (const [x, y] of b.shape) {
      e[0] = Math.min(e[0], x * c - y * s)
      e[1] = Math.min(e[1], x * s + y * c)
      e[2] = Math.max(e[2], x * c - y * s)
      e[3] = Math.max(e[3], x * s + y * c)
    }
  return e
}

export default function Sketch({ city, colors, roofs, fillOf }) {
  const t = tints(colors)
  const blocks = new Map()
  for (const b of city.blocks) blocks.set(b.d, [...(blocks.get(b.d) || []), b.shape])
  for (const p of city.plazas) blocks.set(p.d, [...(blocks.get(p.d) || []), p.shape])
  const water = line(city.water.filter((_, i) => i % 3 === 0))
  const all = join([...blocks.values()].flat())
  return (
    <g strokeLinejoin="round" fill="none">
      <g stroke={t.streets} strokeWidth="24">
        {city.roads.map((r, i) => (
          <path key={i} d={line(r.path)} />
        ))}
        <path d={all + join(city.parks.map((p) => p.shape))} strokeWidth="29" />
      </g>
      <path d={water} stroke={t.water} strokeWidth={city.river} />
      <path d={city.spans.map(line).join('')} stroke={t.streets} strokeWidth="26" />
      {city.rails.slice(1, 3).map((r, i) => (
        <path key={i} d={line(r)} stroke={blend(t.land, t.ink, 0.5)} strokeWidth="6" />
      ))}
      <path d={join(city.parks.map((p) => p.shape))} fill={t.park} />
      <path d={join(city.parks.filter((p) => p.pond).map((p) => p.pond))} fill={t.water} />
      {[...blocks].map(([d, shapes]) => (
        <path key={d} d={join(shapes)} fill={fillOf ? fillOf(d) : t.block[d]} />
      ))}
      {roofs && Object.keys(t.roof).map((d) => <path key={d} d={join(city.buildings.filter((b) => b.d === d).map((b) => b.shape))} fill={t.roof[d][0]} />)}
    </g>
  )
}
