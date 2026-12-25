// The strip of land: a few roofs and a line of poplars, no place in particular. Everything stands on y = 0.
import s from './sky-hours.module.css'

const poplar = (x, h, w) => `M${x} 2C${x - w * 0.62} ${-h * 0.12} ${x - w * 0.6} ${-h * 0.52} ${x} ${-h}C${x + w * 0.6} ${-h * 0.52} ${x + w * 0.62} ${-h * 0.12} ${x} 2Z`
const roof = (x, w, wall, peak, lean = 0.5) => `M${x} 2V${-wall}H${x - 4}L${x + w * lean} ${-peak}L${x + w + 4} ${-wall}H${x + w}V2Z`

const SHAPES = {
  poplars: [
    [0, 50, 13],
    [19, 61, 14],
    [38, 56, 13],
    [58, 68, 15],
    [77, 59, 14],
    [97, 64, 14],
    [116, 49, 13],
  ]
    .map((p) => poplar(...p))
    .join(''),
  // a long low house with a chimney, a gable end behind it, and a shed
  roofs: `${roof(0, 62, 17, 36)}M10 -24V-41H18V-24Z${roof(58, 36, 25, 48)}M92 2V-13L128 -21V2Z`,
  bushes: 'M0 2C0 -9 9 -13 15 -9C19 -18 33 -17 35 -8C43 -12 52 -6 51 2Z',
  hut: `${roof(0, 40, 14, 31)}M28 -18V-34H34V-18Z`,
}

const Row = ({ className }) => (
  <g className={className}>
    {[
      // the places where the sun comes up and goes down are left open
      ['poplars', '86%'],
      ['roofs', '45%'],
      ['bushes', '41%'],
      ['bushes', '60%'],
      ['hut', '24%'],
    ].map(([shape, x]) => (
      <svg key={x} x={x} y="0" overflow="visible">
        <g className={s.spot}>
          <path d={SHAPES[shape]} />
        </g>
      </svg>
    ))}
  </g>
)

export default function Land() {
  return (
    <div className={s.land} aria-hidden="true">
      <svg className={s.ground} viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path d="M0 5C150 0 300 7 480 4S800 0 1000 6V100H0Z" />
      </svg>
      <svg className={s.standing}>
        <Row className={s.shadow} />
        <Row className={s.shape} />
      </svg>
    </div>
  )
}
