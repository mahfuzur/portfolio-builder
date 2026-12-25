// Six plants, flat colour inside a dark outline. A leaf is drawn along +x from the point where it joins its stalk; a
// flower stands on its stalk and points up, or hangs from it.
import { blade, smooth } from './draw'
import s from './plants.module.css'

const LENS = blade(58, 11, -0.1, 0.42)
const SWORD = blade(104, 8.5, -0.17, 0.4)
const LAUREL = blade(50, 9.5, -0.05, 0.5)
const HALO = blade(56, 13.5, -0.12, 0.46)
const LEAFLET = blade(25, 6.2, -0.08, 0.5)

// the poppy's leaf is cut into lobes
const lobed = (() => {
  const n = 34
  const edge = (sign) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n
      const wide = 17 * Math.sin(Math.PI * u ** 0.8) ** 0.7 * (0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 4.5))) + 0.6
      return [u * 66 + 4 * Math.sin(u * Math.PI * 9), sign * wide - 5 * Math.sin(u * Math.PI)]
    })
  const mid = Array.from({ length: n + 1 }, (_, i) => [(i / n) * 60, -5 * Math.sin((i / n) * Math.PI)])
  return { whole: smooth([...edge(-1), ...edge(1).reverse()]), half: smooth([...edge(-1), ...[...mid].reverse()]), rib: smooth(mid, false) }
})()

const Blade = ({ d, tone = s.sage, light = s.pale }) => (
  <>
    <path className={tone} d={d.whole} />
    <path className={light} d={d.half} />
    <path className={s.vein} d={d.rib} />
    <path className={s.line} d={d.whole} />
  </>
)

const FAN = 'M14 0C26-5 34-20 39-38C54-35 65-20 67-5C60-6 53-3 47 0C53 3 60 6 67 5C65 20 54 35 39 38C34 20 26 5 14 0Z'

// Every leaf shape, once; the vines refer to them by name.
export function Leaves() {
  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true">
      <defs>
        <g id="an-iris">
          <Blade d={SWORD} />
        </g>
        <g id="an-wisteria">
          <path className={s.vein} d="M0 0Q34-6 62 0" />
          {[0.26, 0.5, 0.74].map((t, i) =>
            [-1, 1].map((side) => (
              <g key={`${i}${side}`} transform={`translate(${62 * t} ${-10 * t * (1 - t)}) rotate(${side * (62 - i * 9)}) scale(${1 - i * 0.1} ${side * (1 - i * 0.1)})`}>
                <Blade d={LEAFLET} />
              </g>
            ))
          )}
          <g transform="translate(58 -1)">
            <Blade d={LEAFLET} />
          </g>
        </g>
        <g id="an-poppy">
          <Blade d={lobed} />
        </g>
        <g id="an-honesty">
          <path className={s.sage} d="M0 0C2-24 20-28 34-18C46-11 56-5 66 0C56 5 46 11 34 18C20 28 2 24 0 0Z" />
          <path className={s.pale} d="M0 0C2-24 20-28 34-18C46-11 56-5 66 0Z" />
          <path className={s.vein} d="M0 0H52M14 0Q22-8 30-10M14 0Q22 8 30 10M28 0Q36-6 42-7M28 0Q36 6 42 7" />
          <path className={s.line} d="M0 0C2-24 20-28 34-18C46-11 56-5 66 0C56 5 46 11 34 18C20 28 2 24 0 0Z" />
        </g>
        <g id="an-ginkgo">
          <path className={s.vein} d="M0 0H16" />
          <path className={s.gold} d={FAN} />
          <path className={s.vein} d="M18-1Q32-10 44-30M20-1Q38-9 56-21M22 0Q40-5 62-9M18 1Q32 10 44 30M20 1Q38 9 56 21M22 0Q40 5 62 9" />
          <path className={s.line} d={FAN} />
        </g>
        <g id="an-laurel">
          <Blade d={LAUREL} />
        </g>
        <g id="an-halo">
          <Blade d={HALO} />
        </g>
        <g id="an-halo-2">
          <Blade d={HALO} tone={s.moss} light={s.sage} />
        </g>
        <g id="an-lens">
          <Blade d={LENS} />
        </g>
      </defs>
    </svg>
  )
}

// One petal: closed it stands in the bud, open it leans out to its own angle.
const Petal = ({ a = 0, n = 0, shut = 0, late, children }) => (
  <g className={late ? `${s.petal} ${s.late}` : s.petal} style={{ '--a': `${a}deg`, '--shut': `${shut}deg`, '--n': n }}>
    {children}
  </g>
)

const STANDARD = 'M0 0C-20-22-27-60 0-84C27-60 20-22 0 0Z'
const FALL = 'M0 0C-9-16-27-38-21-64C-15-83 15-83 21-64C27-38 9-16 0 0Z'
const POPPY = 'M0 0C-46-8-54-50-26-66C-16-61-8-64 0-61C8-64 16-61 26-66C54-50 46-8 0 0Z'
const POD = 'M-6 0C-26-10-25-42-9-49H9C25-42 26-10 6 0Z'
const ROUND = 'M0 0C-17-7-19-27-8-34C-4-36 4-36 8-34C19-27 17-7 0 0Z'

const Floret = ({ deep }) => (
  <>
    <path className={deep ? s.rose : s.blush} d="M0-3C-15-6-15 12 0 17C15 12 15-6 0-3Z" />
    <path className={s.cream} d="M0 0C-6 1-6 8 0 10C6 8 6 1 0 0Z" />
    <path className={s.line} d="M0-3C-15-6-15 12 0 17C15 12 15-6 0-3Z" />
  </>
)
const RACEME = [
  [-15, 14], [15, 14], [0, 8], [-19, 30], [19, 30], [0, 27], [-15, 47], [15, 47], [0, 45], [-10, 63], [10, 64], [0, 77], [0, 92],
]

export function Bloom({ plant }) {
  if (plant === 'iris')
    return (
      <g>
        <Petal a={-27} n={0}>
          <path className={s.blush} d={STANDARD} />
          <path className={s.line} d={STANDARD} />
        </Petal>
        <Petal a={27} n={0}>
          <path className={s.blush} d={STANDARD} />
          <path className={s.line} d={STANDARD} />
        </Petal>
        <Petal a={0} n={1}>
          <path className={s.petalLight} d={STANDARD} />
          <path className={s.vein} d="M0-10V-66M0-20Q-9-36-8-54M0-20Q9-36 8-54" />
          <path className={s.line} d={STANDARD} />
        </Petal>
        {[-116, 116].map((a) => (
          <Petal key={a} a={a} n={2}>
            <path className={s.rose} d={FALL} />
            <path className={s.gold} d="M0-6C-6-18-6-32 0-46C6-32 6-18 0-6Z" />
            <path className={s.line} d={FALL} />
          </Petal>
        ))}
        <Petal a={180} shut={180} n={3} late>
          <path className={s.rose} d={FALL} />
          <path className={s.gold} d="M0-6C-7-18-7-32 0-48C7-32 7-18 0-6Z" />
          <path className={s.vein} d="M-9-36Q-12-52-9-66M9-36Q12-52 9-66" />
          <path className={s.line} d={FALL} />
        </Petal>
        <path className={s.outlined} d="M-8 6C-13-6-8-15 0-18C8-15 13-6 8 6C4 10-4 10-8 6Z" />
      </g>
    )
  if (plant === 'wisteria')
    return (
      <g className={s.raceme}>
        <path className={s.stalk} d="M0-6Q3 40 0 92" />
        {RACEME.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${-x * 1.3}) scale(${1.16 - y / 190})`}>
            <Petal n={y / 26}>
              <Floret deep={i % 3 !== 2} />
            </Petal>
          </g>
        ))}
      </g>
    )
  if (plant === 'poppy')
    return (
      <g>
        {[-68, 68].map((a) => (
          <Petal key={a} a={a} n={1}>
            <path className={s.rose} d={POPPY} />
            <path className={s.vein} d="M0-14V-44M-6-14Q-18-28-20-46M6-14Q18-28 20-46" />
            <path className={s.line} d={POPPY} />
          </Petal>
        ))}
        <Petal a={0} n={0}>
          <path className={s.blush} d={POPPY} />
          <path className={s.vein} d="M0-52V-58M-16-46Q-20-52-20-58M16-46Q20-52 20-58" />
          <path className={s.line} d={POPPY} />
        </Petal>
        <PoppyHead />
      </g>
    )
  if (plant === 'honesty')
    return (
      <g>
        {[-86, 86, -44, 44, 0].map((a, i) => (
          <Petal key={a} a={a} n={i / 2}>
            <path className={s.stalk} d="M0 0Q-3-16 0-30" />
            <path className={i % 2 ? s.blush : s.cream} d="M0-28C-26-34-24-76 0-82C24-76 26-34 0-28Z" />
            <path className={s.vein} d="M0-36C-17-40-16-69 0-73C16-69 17-40 0-36Z" />
            <path className={s.seed} d="M-4-50h.1M5-58h.1M2-45h.1" />
            <path className={s.line} d="M0-28C-26-34-24-76 0-82C24-76 26-34 0-28ZM0-82V-89" />
          </Petal>
        ))}
        <Rosette petals={4} scale={0.62} />
      </g>
    )
  if (plant === 'ginkgo')
    return (
      <g>
        {[-104, 104, -54, 54, 0].map((a, i) => (
          <Petal key={a} a={a} n={i / 2}>
            <g transform={`rotate(-90) scale(${i === 4 ? 1.24 : 1.08})`}>
              <use href="#an-ginkgo" />
            </g>
          </Petal>
        ))}
        <circle className={s.outlinedRose} r="7" />
      </g>
    )
  return (
    <g>
      {[-100, 100, -62, 62, -26, 26].map((a, i) => (
        <Petal key={a} a={a} n={i / 2}>
          <g transform={`rotate(-90) scale(1.12 ${a < 0 ? 1.12 : -1.12})`}>
            <use href="#an-laurel" />
          </g>
        </Petal>
      ))}
      {[[-13, -20], [13, -20], [0, -34], [0, -8]].map(([x, y]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
          <Petal n={4}>
            <circle className={s.outlinedRose} r="8" />
          </Petal>
        </g>
      ))}
    </g>
  )
}

export const PoppyHead = () => (
  <g>
    <path className={s.sage} d={POD} />
    <path className={s.pale} d="M-6 0C-26-10-25-42-9-49H-2C-10-36-10-12-2 0Z" />
    <path className={s.vein} d="M-3-2Q-10-26-4-47M4-2Q11-26 5-47" />
    <path className={s.line} d={POD} />
    <path className={s.outlinedGold} d="M-19-50Q-16-59-10-55Q-6-64 0-58Q6-64 10-55Q16-59 19-50Q10-44 0-44Q-10-44-19-50Z" />
  </g>
)

// a plain open flower, the same from every side
export const Rosette = ({ petals = 5, scale = 1 }) => (
  <g transform={`scale(${scale})`}>
    {Array.from({ length: petals }, (_, i) => (
      <Petal key={i} a={(i * 360) / petals} n={i / 3}>
        <path className={i % 2 && petals > 4 ? s.blush : s.rose} d={ROUND} />
        <path className={s.vein} d="M0-8V-25" />
        <path className={s.line} d={ROUND} />
      </Petal>
    ))}
    <circle className={s.outlinedGold} r="7.5" />
  </g>
)

export { s as plantStyles }
