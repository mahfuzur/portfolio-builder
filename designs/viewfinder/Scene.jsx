// The landscape: a sky and six flat layers, near to far. Everything is drawn here once, inside <defs>;
// the finder, the two halves in the circle and the prints all point at the same drawings.
// Layer units: x = 0 is straight ahead when the bench is in the circle, y = 0 is the horizon, down is positive.
import { at } from './optics'

export const BOX = { x: -1000, y: -430, w: 2000, h: 1080 }
export const ref = (key) => `vf-${key}`

const r1 = (n) => Math.round(n * 10) / 10
// the same "random" numbers on the server and in every browser
function dice(seed) {
  let n = seed
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}
const spread = (seed, n, make) => {
  const roll = dice(seed)
  return Array.from({ length: n }, (_, i) => make(roll, i))
}

// ground from a crest line down to below the finder
const ground = (crest) => `M-1000 ${crest[0][1]}` + crest.map(([x, y], i) => (i ? `S${r1(x - (x - crest[i - 1][0]) / 2.4)} ${y} ${x} ${y}` : `L${x} ${y}`)).join('') + `V650H-1000z`

function grass(seed, n, x0, x1, y0, y1, h) {
  return spread(seed, n, (roll) => {
    const x = r1(x0 + roll() * (x1 - x0))
    const y = r1(y0 + roll() * (y1 - y0))
    const t = r1(h * (0.5 + roll()))
    const lean = r1((roll() - 0.45) * t * 0.7)
    return `M${x} ${y}q${r1(lean * 0.2)} ${r1(-t * 0.6)} ${lean} ${-t}`
  }).join('')
}

// grass along the edge of the near verge, close enough to stand as one line
const fringe = (seed, n, h) =>
  spread(seed, n, (roll, i) => {
    const x = r1(-980 + (1960 * (i + roll())) / n)
    const y = r1(264 + (x - 20) ** 2 / 26000 + roll() * 5)
    const t = r1(h * (0.45 + roll() * 0.75))
    const lean = r1((roll() - 0.4) * t * 0.6)
    return `M${x} ${y}q${r1(lean * 0.2)} ${r1(-t * 0.6)} ${lean} ${-t}`
  }).join('')

// a round leafy tree or bush, as a cluster of discs
function Tree({ x, y, s = 1, seed = 7, fill, lit, trunk }) {
  const puffs = spread(seed, 9, (roll, i) => {
    const a = (i / 9) * Math.PI * 2
    return [r1(Math.cos(a) * 15 * (0.6 + roll() * 0.5)), r1(-38 + Math.sin(a) * 13 * (0.6 + roll() * 0.5)), r1(9 + roll() * 6)]
  })
  return (
    <g transform={`translate(${x} ${y})scale(${s})`}>
      {trunk && <path d="M-2.2 2L-1.4 -30H1.4L2.6 2z" fill={trunk} />}
      <g fill={fill}>
        <circle cy="-38" r="16" />
        {puffs.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill={lit}>
        {puffs.slice(4, 8).map(([cx, cy, r], i) => (
          <circle key={i} cx={r1(cx * 0.8 + 3)} cy={r1(cy - 2)} r={r1(r * 0.6)} />
        ))}
      </g>
    </g>
  )
}
const Poplar = ({ x, y, s = 1, fill }) => <path transform={`translate(${x} ${y})scale(${s})`} d="M0 2C-1 0 -9 -14 -8 -32S-2 -62 0 -66S8 -48 8 -32S1 0 0 2z" fill={fill} />

function Sky({ c }) {
  return (
    <g id={ref('sky')}>
      <rect x="-1000" y="-430" width="2000" height="1080" fill="url(#vf-dusk)" />
      <circle cx="96" cy="6" r="210" fill="url(#vf-glow)" />
      <g fill={c.cloud} opacity=".6">
        <path d="M-420 -150C-360 -166 -300 -158 -262 -164S-150 -172 -96 -158C-170 -150 -240 -150 -300 -146S-390 -144 -420 -150z" />
        <path d="M120 -196C190 -210 260 -204 320 -212S430 -208 470 -198C400 -190 330 -192 260 -186S150 -188 120 -196z" />
        <path d="M-160 -92C-90 -102 -40 -96 20 -102S150 -104 190 -94C130 -86 70 -88 10 -84S-120 -86 -160 -92z" />
        <path d="M-560 -70C-480 -80 -420 -76 -350 -80S-250 -78 -220 -72C-290 -66 -360 -66 -430 -62S-530 -64 -560 -70z" />
      </g>
      <g fill={c.cloudLit} opacity=".75">
        <path d="M-150 -56C-80 -62 0 -58 70 -62S240 -62 300 -54C220 -50 130 -52 60 -48S-90 -50 -150 -56z" />
        <path d="M210 -30C270 -35 330 -32 380 -35S500 -33 530 -28C460 -25 400 -26 340 -24S240 -26 210 -30z" />
        <path d="M-420 -33C-360 -38 -300 -35 -250 -38S-160 -36 -130 -31C-190 -28 -250 -29 -300 -27S-390 -29 -420 -33z" />
      </g>
      <path d="M288 -122a17 17 0 1 0 13 26a14 14 0 1 1 -13 -26z" fill={c.paper} />
      <circle cx="238" cy="-142" r="1.7" fill={c.paper} />
      <circle cx="-300" cy="-210" r="1.4" fill={c.paper} opacity=".8" />
      <circle cx="30" cy="-250" r="1.4" fill={c.paper} opacity=".8" />
    </g>
  )
}

function Lighthouse({ c, on }) {
  const x = at('lighthouse')
  const glints = spread(41, 34, (roll) => {
    const y = 3 + roll() * 30
    const w = 5 + y * 0.9 * roll() + 4
    return `M${r1(96 * 0.55 + (roll() - 0.5) * (70 + y * 5))} ${r1(y)}h${r1(w)}`
  }).join('')
  return (
    <g id={ref('lighthouse')}>
      <path d="M-1000 0H1000V650H-1000z" fill={c.sea} />
      <path d="M-1000 0H1000V2.5H-1000z" fill={c.seaLit} opacity=".7" />
      <path d={glints} stroke={c.seaLit} strokeWidth="1.3" strokeLinecap="round" />
      {/* a far coast on the left, two sails on the right */}
      <path d="M-1000 -16C-760 -30 -600 -20 -470 -12S-300 -3 -250 1V4H-1000z" fill={c.air[5]} />
      <path d="M262 1l1.5 -21l11 18zM259 1l1 -17l-8 15z" fill={c.paper} opacity=".85" />
      <path d="M250 1.5h26l-4 4h-19z" fill={c.air[4]} />
      <path d="M392 1l1 -13l7 11.5zM389 1h13l-2 3h-9z" fill={c.paper} opacity=".7" />
      <g transform={`translate(${r1(x)} 0)`}>
        <path d="M-88 6C-74 0 -58 2 -46 -5S-20 -12 2 -12S34 -8 46 -1S80 1 96 7C60 12 -50 12 -88 6z" fill={c.air[4]} />
        <path d="M-46 -5C-34 -10 -20 -12 2 -12S34 -8 46 -1C30 -5 12 -7 -4 -6S-34 -5 -46 -5z" fill={c.lit[4]} />
        {/* the keeper's house */}
        <path d="M-41 -8V-20H-17V-9z" fill={c.wall} />
        <path d="M-44 -19L-29 -30L-14 -19z" fill={c.roof} />
        <path d="M-35 -17h4v4h-4zM-26 -17h4v4h-4z" fill={c.lines} />
        {on && (
          <g fill="url(#vf-beam)">
            <path d="M3 -72.5L190 -98V-51z" />
            <path d="M-3 -72.5L-190 -98V-51z" transform="translate(0 0)" />
          </g>
        )}
        <path d="M-9.5 -9L-6 -64H6L9.5 -9z" fill={c.paper} />
        <path d="M-8.7 -22L-7.7 -37H7.7L8.7 -22zM-6.9 -50L-6 -64H6L6.9 -50z" fill={c.meter} />
        <path d="M2.5 -64H6L9.5 -9H4z" fill={c.body} opacity=".2" />
        <path d="M-1.5 -44h3v4.5h-3zM-1.5 -29h3v4.5h-3zM-2.6 -9v-8a2.6 2.6 0 0 1 5.2 0v8z" fill={c.glass} />
        <path d="M-9 -66.5H9V-63.5H-9z" fill={c.dark} />
        <path d="M-8.4 -66.5v-4.2M-4.2 -66.5v-4.2M4.2 -66.5v-4.2M8.4 -66.5v-4.2M-8.8 -70.8H8.8" stroke={c.dark} strokeWidth=".7" />
        <path d="M-4.6 -66.5v-11.5H4.6v11.5z" fill={c.lines} />
        <path d="M-1.6 -66.5v-11.5M1.6 -66.5v-11.5" stroke={c.dark} strokeWidth=".6" />
        <path d="M-6 -78C-5 -83 -2 -85 0 -85S5 -83 6 -78zM-.6 -90h1.2v6h-1.2z" fill={c.meter} />
        <circle cy="-72.5" r="26" fill="url(#vf-lamp)" />
        <path d="M-104 8l7 -6l8 2l6 5zM84 9l8 -5l10 1l5 5zM-62 9l6 -4l9 4z" fill={c.air[3]} />
      </g>
    </g>
  )
}

function Windmill({ c, on, turn }) {
  const x = at('windmill')
  const sail = 'M-1 0V-48M-1 -9H-10V-47H-1M-10 -18.5H-1M-10 -28H-1M-10 -37.5H-1M-5.5 -9V-47'
  return (
    <g id={ref('windmill')}>
      <path d={ground([[-1000, 34], [-620, 14], [-380, 2], [-150, -9], [40, 9], [220, 27], [480, 23], [760, 12], [1000, 22]])} fill={c.air[4]} />
      <path d="M-420 5C-330 -4 -220 -10 -130 -8S30 8 110 18C20 13 -60 6 -140 4S-330 4 -420 5z" fill={c.lit[4]} />
      <path d="M-420 22C-300 14 -160 18 -60 26M-380 34C-240 28 -90 34 60 44M430 34C560 26 700 26 820 32" fill="none" stroke={c.lit[4]} strokeWidth="2" opacity=".7" />
      {[[-372, 4, 0.5], [-348, 2, 0.4], [-330, 1, 0.55], [512, 24, 0.55], [540, 22, 0.7], [566, 22, 0.5], [70, 14, 0.42], [92, 17, 0.52]].map(([tx, ty, s], i) => (
        <Tree key={i} x={tx} y={ty} s={s} seed={i + 3} fill={c.air[3]} lit={c.lit[4]} trunk={c.air[3]} />
      ))}
      {on && (
        <g transform={`translate(${r1(x)} 0)`}>
          <path d="M-60 -3h26M34 -3h34" stroke={c.wallDark} strokeWidth="4" strokeDasharray="5 1" />
          <path d="M-17 -5L-10.5 -58H10.5L17 -5z" fill={c.wall} />
          <path d="M4 -58H10.5L17 -5H7z" fill={c.wallDark} />
          <path d="M-20 -21H20V-18.5H-20z" fill={c.woodDark} />
          <path d="M-19 -21v-5M-12 -21v-5M12 -21v-5M19 -21v-5M-20 -26H-11M11 -26H20" stroke={c.woodDark} strokeWidth="1" />
          <path d="M-4 -5v-8a4 4 0 0 1 8 0v8z" fill={c.woodDark} />
          <path d="M-2.5 -36h5v7h-5z" fill={c.lines} />
          <path d="M-12.5 -57C-12 -69 -5 -73 1 -73S12 -68 13 -57z" fill={c.roof} />
          <path d="M-12.5 -57C-12 -69 -5 -73 1 -73C-4 -70 -7 -65 -7.5 -57z" fill={c.roofLit} />
          <g transform={`translate(0 -61)rotate(${turn})`}>
            {[0, 90, 180, 270].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M-10 -9H-1V-47H-10z" fill={c.paper} opacity=".55" />
                <path d={sail} fill="none" stroke={c.dark} strokeWidth="1.1" />
              </g>
            ))}
            <circle r="3" fill={c.dark} />
          </g>
        </g>
      )}
    </g>
  )
}

// a footbridge with one lantern for every project on the roll, the chosen one lit
function Bridge({ c, on, lamps, lampLit }) {
  const x = at('bridge')
  const arch = (u) => 27 - 21 * (1 - u * u) // height of the deck, u from -1 to 1
  const posts = Array.from({ length: 13 }, (_, i) => -1 + i / 6)
  const lights = Array.from({ length: lamps }, (_, i) => (lamps === 1 ? 0 : -0.86 + (1.72 * i) / (lamps - 1)))
  const size = lamps > 12 ? 0.62 : lamps > 7 ? 0.8 : 1
  return (
    <g id={ref('bridge')}>
      <path d={ground([[-1000, 46], [-640, 30], [-320, 36], [-60, 33], [160, 30], [330, 33], [560, 27], [800, 40], [1000, 36]])} fill={c.air[3]} />
      <path d="M-480 48C-340 38 -200 44 -60 42S130 38 190 44C80 52 -60 50 -180 56S-400 58 -480 48z" fill={c.lit[3]} opacity=".8" />
      {/* the river comes down from the right and widens towards us */}
      <path d="M470 29C420 32 360 33 330 36S262 45 268 54S330 68 330 82S150 112 90 140S-40 220 -90 320H420C440 220 470 140 440 104S400 62 396 52S440 37 500 30z" fill={c.river} />
      <path d="M430 33C380 37 338 38 330 42S318 56 340 66S372 88 340 104S200 150 170 220C250 160 400 130 404 100S366 64 368 52S400 38 440 33z" fill={c.riverLit} opacity=".55" />
      {[[136, 38, 0.85], [160, 36, 1], [184, 38, 0.8], [492, 34, 1.05], [520, 34, 0.9], [-540, 38, 0.9], [-566, 38, 0.7]].map(([tx, ty, s], i) => (
        <Poplar key={i} x={tx} y={ty} s={s} fill={i % 2 ? c.air[2] : c.air[3]} />
      ))}
      {[[-430, 40, 0.9], [-396, 41, 0.7], [560, 34, 0.9], [604, 37, 1.1], [100, 38, 0.62], [-90, 38, 0.6], [-62, 38, 0.45]].map(([tx, ty, s], i) => (
        <Tree key={i} x={tx} y={ty} s={s} seed={i + 21} fill={c.air[2]} lit={c.lit[3]} trunk={c.air[2]} />
      ))}
      {on && (
        <g transform={`translate(${r1(x)} 0)`}>
          <path d="M-168 36C-150 28 -136 27 -124 28L-116 58L-160 62zM168 34C150 27 136 27 124 28L116 58L164 62z" fill={c.air[2]} />
          {/* the bridge in the water */}
          <path d="M-96 66C-50 82 50 82 96 66C60 90 -60 90 -96 66z" fill={c.woodDark} opacity=".28" />
          <path d={`M-126 40C-70 6 70 6 126 40L118 50C66 20 -66 20 -118 50z`} fill={c.woodDark} />
          <path d="M-130 30C-66 -2 66 -2 130 30L128 36C66 5 -66 5 -128 36z" fill={c.wood} />
          <path d="M-130 30C-66 -2 66 -2 130 30L129.4 32C66 0 -66 0 -129.4 32z" fill={c.woodLit} />
          <path d={posts.map((u) => `M${r1(u * 124)} ${r1(arch(u) + 1)}v-24`).join('')} stroke={c.wood} strokeWidth="3" />
          <path d="M-128 5C-66 -26 66 -26 128 5M-126 16C-66 -14 66 -14 126 16" fill="none" stroke={c.woodLit} strokeWidth="2.6" />
          <path d="M-74 26V62M74 26V62M-70 26V62M70 26V62" stroke={c.woodDark} strokeWidth="3" />
          {lights.map((u, i) => (
            <g key={i} transform={`translate(${r1(u * 124)} ${r1(arch(u) - 22)})scale(${size})`}>
              <path d="M0 0V-17" stroke={c.dark} strokeWidth="1.6" />
              {i === lampLit && <circle cy="-23" r="24" fill="url(#vf-lamp)" />}
              <path d="M-4.5 -17L-5.5 -27H5.5L4.5 -17z" fill={i === lampLit ? c.lines : c.glass} />
              <path d="M-7 -27L0 -33L7 -27zM-5 -18.5h10v2.5h-10z" fill={c.dark} />
            </g>
          ))}
          <path d={grass(77, 40, -168, -112, 34, 62, 13) + grass(78, 40, 112, 166, 34, 62, 13)} fill="none" stroke={c.air[2]} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

// a cottage with six windows; the lit one moves on with every job
function Cottage({ c, on, windowLit }) {
  const x = at('cottage')
  const panes = [[-58, 28], [-32, 28], [32, 28], [58, 28], [-32, -14], [32, -14]]
  return (
    <g id={ref('cottage')}>
      <path d={ground([[-1000, 50], [-560, 46], [-284, 58], [0, 66], [240, 78], [520, 62], [780, 56], [1000, 64]])} fill={c.air[2]} />
      <path d="M-700 60C-560 50 -440 64 -300 64S-60 74 40 78C-120 88 -260 84 -400 84S-640 78 -700 60z" fill={c.lit[2]} opacity=".55" />
      <path d="M520 74C640 62 760 62 900 72M560 88C680 78 800 80 940 90" stroke={c.lit[2]} strokeWidth="3" fill="none" opacity=".5" />
      <g transform={`translate(${r1(x)} 0)`}>
        <Tree x={-124} y={56} s={2} seed={31} fill={c.air[1]} lit={c.air[2]} trunk={c.woodDark} />
        <Tree x={118} y={58} s={1.35} seed={35} fill={c.air[1]} lit={c.air[2]} trunk={c.woodDark} />
        {on && (
          <>
            <path d="M-8 58C-6 74 26 82 60 92S110 116 96 140H190C190 112 130 92 90 82S12 70 10 58z" fill={c.path[2]} />
            <path d="M46 -52V-74H60V-40z" fill={c.wallDark} />
            <path d="M44 -76H62V-72H44z" fill={c.roof} />
            <path d="M53 -78C48 -92 62 -98 58 -112S72 -132 68 -150C82 -132 74 -120 72 -110S62 -92 58 -78z" fill={c.paper} opacity=".4" />
            <path d="M-78 58V4H78V58z" fill={c.wall} />
            <path d="M-78 4H78V12H-78z" fill={c.body} opacity=".22" />
            <path d="M-92 8L-66 -46H66L92 8z" fill={c.roof} />
            <path d="M-92 8L-66 -46H66L64 -42H-63L-86 8z" fill={c.roofLit} />
            <path d="M-72 -34H72M-78 -22H78M-83 -10H83" stroke={c.body} strokeWidth="1" opacity=".28" />
            {[-32, 32].map((d) => (
              <g key={d} transform={`translate(${d} 0)`}>
                <path d="M-15 2V-20H15V2z" fill={c.wall} />
                <path d="M-20 -18L0 -36L20 -18z" fill={c.roofLit} />
              </g>
            ))}
            {panes.map(([px, py], i) => (
              <g key={i} transform={`translate(${px} ${py})`}>
                {i === windowLit && <circle r="34" fill="url(#vf-lamp)" />}
                <path d="M-9.5 -10.5H9.5V10.5H-9.5z" fill={c.wallDark} />
                <path d="M-7.5 -8.5H7.5V8.5H-7.5z" fill={i === windowLit ? c.lines : c.glass} />
                <path d="M0 -8.5V8.5M-7.5 0H7.5" stroke={c.wallDark} strokeWidth="1.4" />
                {py > 0 && <path d="M-11 10.5H11V13H-11z" fill={c.wallDark} />}
              </g>
            ))}
            <path d="M-12 58V24a12 10 0 0 1 24 0V58z" fill={c.wallDark} />
            <path d="M-9 58V25a9 8 0 0 1 18 0V58z" fill={c.meter} />
            <path d="M-9 58V25a9 8 0 0 1 9 -8V58z" fill={c.body} opacity=".14" />
            <circle cx="5" cy="40" r="1.4" fill={c.lines} />
            <path d="M-15 58H15V61H-15z" fill={c.wallDark} />
            {[-70, -48, -26, 26, 46, 68].map((bx, i) => (
              <Tree key={i} x={bx} y={66} s={0.36 + (i % 3) * 0.05} seed={i + 50} fill={c.air[1]} lit={c.air[2]} />
            ))}
          </>
        )}
        <path d="M-190 76V54M-166 76V54M-142 76V54M-118 77V55M-94 77V55M-200 60H-86M-200 68H-86" stroke={c.wallDark} strokeWidth="2.6" />
      </g>
    </g>
  )
}

function Bicycle({ c, on }) {
  const x = at('bicycle')
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 12
    return `M${r1(Math.cos(a) * 29)} ${r1(Math.sin(a) * 29)}L${r1(-Math.cos(a) * 29)} ${r1(-Math.sin(a) * 29)}`
  }).join('')
  const Wheel = ({ cx }) => (
    <g transform={`translate(${cx} 108)`}>
      <path d={spokes} stroke={c.wall} strokeWidth=".5" opacity=".8" />
      <circle r="31" fill="none" stroke={c.body} strokeWidth="4.4" />
      <circle r="28.4" fill="none" stroke={c.wall} strokeWidth="1.1" />
      <circle r="3.4" fill={c.wallDark} />
    </g>
  )
  return (
    <g id={ref('bicycle')}>
      <path d={ground([[-1000, 104], [-520, 98], [-200, 112], [60, 106], [300, 98], [560, 88], [820, 96], [1000, 90]])} fill={c.air[1]} />
      <path d="M1000 128C760 118 520 116 330 124S-60 150 -210 176S-420 220 -560 300H-150C-60 236 40 196 180 170S520 144 700 146S900 152 1000 156z" fill={c.path[1]} opacity=".9" />
      <path d="M1000 140C760 130 560 130 360 138S60 162 -80 198" fill="none" stroke={c.path[0]} strokeWidth="2.5" opacity=".5" />
      <path d={grass(11, 150, -900, 180, 104, 150, 15) + grass(12, 130, 330, 980, 92, 118, 15)} fill="none" stroke={c.lit[1]} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M396 120V72M452 118V68M508 117V65M564 116V64M620 117V66M676 118V68M396 80L452 76L508 73L564 72L620 74L676 77M396 96L452 92L508 89L564 88L620 90L676 93" fill="none" stroke={c.woodDark} strokeWidth="4" />
      {on && (
        <g transform={`translate(${r1(x)} 0)`}>
          <ellipse cy="141" rx="92" ry="5" fill={c.body} opacity=".3" />
          <Wheel cx={-48} />
          <Wheel cx={50} />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* mudguards, stand, chain */}
            <path d="M-83 104A35 35 0 0 1 -22 84M15 105A35 35 0 0 1 72 81" stroke={c.wall} strokeWidth="2.4" />
            <path d="M-46 110L-56 141" stroke={c.wallDark} strokeWidth="2.6" />
            <path d="M-48 104.500L-2 101M-48 111.500L-2 117" stroke={c.body} strokeWidth="1.4" />
            {/* frame */}
            <path d="M-48 108L-2 109L38 66M-2 109L-16 58L-48 108M-13 69L36 60" stroke={c.meter} strokeWidth="4.6" />
            <path d="M33 47L40 72Q43 94 50 108" stroke={c.meter} strokeWidth="4.2" />
            <path d="M-16 58L-18 48" stroke={c.wall} strokeWidth="3" />
            {/* bars, bell */}
            <path d="M33 47L30 39M30 39Q41 34 46 41M30 39Q20 35 11 41" stroke={c.wall} strokeWidth="3" />
            <path d="M11 41L4 43.500M46 41L49 47" stroke={c.woodDark} strokeWidth="5" />
            {/* rack */}
            <path d="M-20 67H-84M-80 67L-50 108" stroke={c.wallDark} strokeWidth="2.4" />
          </g>
          <circle cx="-2" cy="109" r="8" fill={c.wallDark} />
          <circle cx="-2" cy="109" r="5" fill={c.body} />
          <path d="M-2 109L9 122M4 122H15M-2 109L-13 97M-18 97H-8" stroke={c.wall} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-33 47Q-34 42 -26 42L-6 44Q-1 45 -4 48Q-14 48 -18 51Q-30 52 -33 47z" fill={c.woodDark} />
          {/* panniers, buckled, with something rolled on the rack */}
          <path d="M-82 70H-32L-35 105Q-36 110 -41 110H-73Q-78 110 -79 105z" fill={c.wood} />
          <path d="M-83 69H-31L-33 84Q-57 90 -81 84z" fill={c.woodLit} />
          <path d="M-71 72V95M-43 72V95" stroke={c.woodDark} strokeWidth="3" />
          <path d="M-74 88h6v5h-6zM-46 88h6v5h-6z" fill={c.lines} />
          <rect x="-82" y="55" width="50" height="12" rx="6" fill={c.wall} />
          <path d="M-72 55v12M-42 55v12" stroke={c.woodDark} strokeWidth="2.4" />
          <circle cx="-78" cy="61" r="3" fill="none" stroke={c.wallDark} strokeWidth="1" />
          {/* front basket and lamp */}
          <path d="M44 48H76L71 70H48z" fill={c.woodLit} />
          <path d="M46 55H74M47 62H73M52 48L54 70M60 48V70M68 48L66 70" stroke={c.wood} strokeWidth="1.2" />
          <path d="M43 46.500H77" stroke={c.woodDark} strokeWidth="3" strokeLinecap="round" />
          <circle cx="58" cy="76" r="4.500" fill={c.lines} />
          <path d={grass(15, 34, -96, 96, 140, 152, 14)} fill="none" stroke={c.air[0]} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

function Bench({ c, on }) {
  const leaves = spread(19, 96, (roll, i) => {
    const a = roll()
    const x = -620 + a * 330
    const y = -168 + a * 34 + roll() * (50 + 66 * (1 - a))
    return { x: r1(x), y: r1(y), s: r1(0.8 + roll() * 0.7), t: Math.round(roll() * 180), tone: i % 3 }
  })
  const fallen = spread(29, 40, (roll, i) => ({ x: r1(-460 + roll() * 920), y: r1(214 + roll() * 110), t: Math.round(roll() * 180), tone: i % 3 }))
  const leaf = 'M-9 0C-5 -6 4 -6 9 0C4 6 -5 6 -9 0z'
  const tone = [c.dark, c.air[1], c.lit[1]]
  return (
    <g id={ref('bench')}>
      <path d={ground([[-1000, 178], [-560, 180], [-240, 190], [60, 188], [340, 194], [700, 184], [1000, 188]])} fill={c.air[0]} />
      <path d="M-760 262C-500 214 -220 204 40 204S560 212 1000 250V330C640 262 300 250 20 252S-520 290 -760 360z" fill={c.path[0]} />
      <path d="M-420 236C-200 220 0 218 180 222S420 232 520 238C360 236 200 232 40 234S-280 240 -420 236zM-300 262C-100 246 120 244 300 250C160 252 -60 254 -300 262z" fill={c.lines} opacity=".13" />
      {/* the near verge: the evening light just reaches it */}
      <path d="M-1000 300C-640 268 -300 262 20 262S640 276 1000 340V650H-1000z" fill="url(#vf-verge)" />
      <path d={fringe(61, 420, 24)} fill="none" stroke={c.air[0]} strokeWidth="2.2" strokeLinecap="round" />
      <path d={fringe(62, 420, 18)} fill="none" stroke={c.verge} strokeWidth="2" strokeLinecap="round" />
      <path d={grass(5, 260, -960, 960, 184, 206, 20)} fill="none" stroke={c.air[0]} strokeWidth="2.2" strokeLinecap="round" />
      <path d={grass(6, 120, -960, 960, 190, 212, 16)} fill="none" stroke={c.lit[0]} strokeWidth="1.6" strokeLinecap="round" />
      {/* the tree the bench stands under */}
      <path d="M-700 224C-664 120 -676 0 -690 -120L-740 -430H-560C-600 -250 -606 -60 -596 40S-570 180 -540 216z" fill={c.dark} />
      <path d="M-620 -90C-560 -150 -480 -164 -396 -134S-330 -116 -306 -122M-600 -40C-560 -82 -510 -104 -452 -100" fill="none" stroke={c.dark} strokeWidth="7" strokeLinecap="round" />
      {leaves.map((l, i) => (
        <path key={i} d={leaf} transform={`translate(${l.x} ${l.y})rotate(${l.t})scale(${l.s})`} fill={tone[l.tone]} />
      ))}
      {fallen.map((l, i) => (
        <path key={i} d={leaf} transform={`translate(${l.x} ${l.y})scale(1 .5)rotate(${l.t})scale(.7)`} fill={i % 2 ? c.wood : c.woodLit} opacity=".8" />
      ))}
      {on && (
        <g>
          <ellipse cy="211" rx="150" ry="7" fill={c.body} opacity=".45" />
          {/* back legs and the uprights of the back */}
          <path d="M-98 206L-94 84M98 206L94 84M0 170L0 84" stroke={c.iron} strokeWidth="6" strokeLinecap="round" />
          {/* the back */}
          {[
            [80, 114],
            [98, 116],
            [116, 118],
          ].map(([y, w], i) => (
            <g key={i}>
              <rect x={-w} y={y} width={w * 2} height="13" rx="2.5" fill={c.wood} />
              <rect x={-w} y={y} width={w * 2} height="3" rx="1.5" fill={c.woodLit} />
              <path d={`M${-w + 20} ${y + 7}h60M${-w + 110} ${y + 9}h74M${w - 40} ${y + 6}h26`} stroke={c.woodDark} strokeWidth=".9" opacity=".55" />
            </g>
          ))}
          <g fill={c.iron}>
            {[-94, 0, 94].map((bx) => [87, 105, 123].map((by) => <circle key={`${bx}${by}`} cx={bx} cy={by} r="1.8" />))}
          </g>
          {/* the seat, seen a little from above */}
          <path d="M-116 143H116L128 164H-128z" fill={c.woodLit} />
          <path d="M-118.500 148.500H118.500M-122 154.500H122" stroke={c.woodDark} strokeWidth="1.6" />
          <rect x="-129" y="164" width="258" height="8" rx="2" fill={c.wood} />
          <path d="M-129 171H129" stroke={c.woodDark} strokeWidth="2" />
          {/* cast iron ends */}
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`} fill="none" stroke={c.iron} strokeWidth="7" strokeLinecap="round">
              <path d="M96 118C112 114 126 120 130 128S126 142 119 139" />
              <path d="M126 134C122 150 128 158 122 172C116 188 128 200 134 210" />
              <path d="M122 176C96 178 70 178 52 173" strokeWidth="4" />
              <path d="M126 210H142" />
            </g>
          ))}
          {/* a book left on the seat */}
          <g transform="translate(58 0)">
            <path d="M-23 150L20 147L30 156L-15 160z" fill={c.meter} />
            <path d="M-15 160L30 156V161L-15 165.500zM-23 150L-15 160V165.500L-23 155z" fill={c.paper} />
            <path d="M-15 165.500L30 161" stroke={c.meter} strokeWidth="1.4" />
          </g>
          <path d={grass(8, 60, -168, 168, 206, 222, 22)} fill="none" stroke={c.dark} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

export default function SceneDefs({ c, has, item, counts }) {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="vf-dusk" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-330" y2="0">
          <stop offset="0" stopColor={c.skyTop} />
          <stop offset=".55" stopColor={c.skyMid} />
          <stop offset="1" stopColor={c.skyLow} />
        </linearGradient>
        <linearGradient id="vf-verge" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="262" y2="400">
          <stop offset="0" stopColor={c.verge} />
          <stop offset="1" stopColor={c.air[0]} />
        </linearGradient>
        <radialGradient id="vf-glow">
          <stop offset="0" stopColor={c.lines} stopOpacity=".85" />
          <stop offset="1" stopColor={c.lines} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vf-lamp">
          <stop offset="0" stopColor={c.lines} stopOpacity=".75" />
          <stop offset=".3" stopColor={c.lines} stopOpacity=".28" />
          <stop offset="1" stopColor={c.lines} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vf-beam" gradientUnits="userSpaceOnUse" cx="0" cy="-72.5" r="190">
          <stop offset="0" stopColor={c.lines} stopOpacity=".7" />
          <stop offset="1" stopColor={c.lines} stopOpacity="0" />
        </radialGradient>
        <Sky c={c} />
        <Lighthouse c={c} on={has.lighthouse} />
        <Windmill c={c} on={has.windmill} turn={18 + ((item.windmill || 0) * 27) % 90} />
        <Bridge c={c} on={has.bridge} lamps={Math.min(24, counts.bridge || 0)} lampLit={(item.bridge || 0) % 24} />
        <Cottage c={c} on={has.cottage} windowLit={(item.cottage || 0) % 6} />
        <Bicycle c={c} on={has.bicycle} />
        <Bench c={c} on={has.bench} />
      </defs>
    </svg>
  )
}
