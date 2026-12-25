// The building itself: walls, boards, stair, windows, and the sea behind it all.
import { box, dice, dry, flat, oval } from './paint'
import s from './lighthouse.module.css'

export const C = {
  wash: '#f3efe4', washD: '#ddd6c4', washDD: '#bdb5a2',
  slate: '#2f4a5a', slateD: '#223744', slateL: '#5f7f8c',
  red: 'var(--red)', redD: 'var(--red-d)', redL: 'var(--red-l)',
  brass: 'var(--brass)', brassD: 'var(--brass-d)', brassL: 'var(--brass-l)',
  tan: '#d9c39a', tanL: '#e8d7b4', tanD: '#b99c6d', tanDD: '#86693f',
  night: '#16222b',
}
export const P = ({ d, f, o, className }) => <path d={d} fill={f} opacity={o} className={className} />

/* ---------- the stair: one whole turn, drawn so that turns stack without a seam ---------- */
const TURN = 400
const STEPS = 12
const stair = (() => {
  const R = 69
  const at = (a, y) => [80 + Math.cos(a) * R, y + Math.sin(a) * 13]
  const back = { treads: [], edges: [], posts: [], rail: [] }
  const front = { treads: [], edges: [], posts: [], rail: [] }
  const step = (Math.PI * 2) / STEPS
  for (let k = -7; k < STEPS + 7; k++) {
    const a = k * step
    const y = TURN - (k * TURN) / STEPS
    const side = Math.sin(a + step / 2) >= 0 ? front : back
    const p = at(a, y)
    const q = at(a + step * 1.06, y)
    const c = [80 + Math.cos(a + step / 2) * 5, y]
    side.treads.push(flat([c, p, q], `t${k}`, 0.4))
    side.edges.push(flat([p, q, [q[0], q[1] + 8], [p[0], p[1] + 8]], `e${k}`, 0.4), flat([c, p, [p[0], p[1] + 8], [c[0], c[1] + 8]], `f${k}`, 0.3))
    const m = at(a + step / 2, y)
    const top = m[1] - 104
    side.posts.push(box(m[0] - 1.4, top, 2.8, 104, `p${k}`, 0.3))
    // the rail over this tread, in four short pieces
    const over = []
    const under = []
    for (let i = 0; i <= 4; i++) {
      const t = (k + i / 4) * step
      const [x, yy] = at(t, TURN - ((k + i / 4) * TURN) / STEPS)
      over.push([x, yy - 121])
      under.unshift([x, yy - 112])
    }
    side.rail.push(`M${[...over, ...under].map(([x, yy]) => `${x.toFixed(1)} ${yy.toFixed(1)}`).join('L')}Z`)
  }
  const j = (l) => l.join('')
  return [back, front].map((g) => ({ treads: j(g.treads), edges: j(g.edges), posts: j(g.posts), rail: j(g.rail) }))
})()

const steps = [1, 2, 3].map((i) => dry(80 - 3, -20 + i, 80 - 3, 420, 5, `n${i}`, 0.05))

export function Defs() {
  const [back, front] = stair
  return (
    <svg width="0" height="0" className={s.defs} aria-hidden="true" focusable="false">
      <symbol id="lf-turn" viewBox={`0 0 160 ${TURN}`} preserveAspectRatio="none">
        <P d={back.rail} f={C.redD} />
        <P d={back.posts} f={C.slateD} o={0.75} />
        <P d={back.edges} f={C.tanDD} />
        <P d={back.treads} f={C.tanD} />
        <rect x="73" y="-2" width="14" height="404" fill={C.slate} />
        <P d={steps[0]} f={C.slateL} o={0.6} />
        <P d={front.edges} f={C.tanD} />
        <P d={front.treads} f={C.tanL} />
        <P d={front.posts} f={C.slateD} />
        <P d={front.rail} f={C.red} />
      </symbol>
      <symbol id="lf-stones" viewBox="0 0 60 700" preserveAspectRatio="none">
        <rect width="60" height="700" fill={C.wash} />
        {STONES.map(([d, f, o], i) => (
          <P key={i} d={d} f={f} o={o} />
        ))}
      </symbol>
      <symbol id="lf-strokes" viewBox="0 0 1000 700" preserveAspectRatio="none">
        <P d={SHADE} f={C.slateD} o={0.09} />
        <P d={LIGHT} f="#fffaf0" o={0.16} />
      </symbol>
    </svg>
  )
}

// the cut face of the wall: big dressed stones
const STONES = (() => {
  const rnd = dice('stones')
  const out = []
  for (let y = 0, i = 0; y < 700; y += 70, i++) {
    const cut = i % 2 ? 20 : 38
    out.push([box(-2, y - 1.5, 64, 3, `h${i}`, 0.7), C.washDD, 0.8], [box(cut, y, 2.4, 70, `v${i}`, 0.5), C.washDD, 0.8])
    if (rnd() > 0.35) out.push([dry(i % 2 ? 24 : 4, y + 34, i % 2 ? 56 : 34, y + 36, 40, `s${i}`, 0.35, 4), C.washD, 0.75])
  }
  return out
})()
// brush marks that turn a flat wall round: darker toward the sides
const SHADE = [
  dry(20, -60, 20, 760, 60, 'a', 0.12, 4), dry(70, -60, 70, 760, 60, 'b', 0.7, 3.5), dry(135, -60, 135, 760, 80, 'c', 0.9, 4),
  dry(980, -60, 980, 760, 60, 'd', 0.12, 4), dry(930, -60, 930, 760, 70, 'e', 0.7, 3.5), dry(850, -60, 850, 760, 100, 'f', 0.9, 4),
].join('')
const LIGHT = [dry(380, -40, 380, 740, 260, 'g', 0.95, 5), dry(620, -40, 620, 740, 240, 'h', 0.95, 5)].join('')

const BOARDS = (() => {
  const out = []
  for (let i = -9; i <= 9; i++) {
    const x = 500 + i * 46
    const x2 = 500 + i * 74
    out.push(flat([[x - 1.2, 4], [x + 1.2, 4], [x2 + 3, 100], [x2 - 3, 100]], `b${i}`, 0.8))
  }
  return out.join('')
})()
const PLANKS = [dry(80, 34, 420, 34, 10, 'k1', 0.3, 3), dry(500, 58, 960, 58, 14, 'k2', 0.3, 3), dry(20, 78, 380, 78, 12, 'k3', 0.4, 3)].join('')
const JOISTS = Array.from({ length: 11 }, (_, i) => box(30 + i * 90, 0, 34, 44, `j${i}`, 1)).join('')

// The shell of one round room. A lighthouse narrows as it climbs, so the outside of the wall leans in by --i.
export function Shell({ lamp }) {
  return (
    <div className={s.shell} aria-hidden="true">
      <div className={s.wall}>
        <svg className={s.fill}>
          <use href="#lf-strokes" width="100%" height="100%" />
        </svg>
        <div className={s.dusk} />
      </div>
      <svg className={s.boards} viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path d="M0 26Q500 -14 1000 26V100H0Z" fill={C.tan} />
        <path d="M0 26Q500 -14 1000 26V33Q500 -7 0 33Z" fill={C.tanDD} opacity=".55" />
        <P d={PLANKS} f={C.tanL} o={0.7} />
        <P d={BOARDS} f={C.tanD} o={0.75} />
      </svg>
      <svg className={s.ceiling} viewBox="0 0 1000 60" preserveAspectRatio="none">
        <path d="M0 0H1000V38Q500 66 0 38Z" fill={C.tanDD} />
        <P d={JOISTS} f={C.slateD} o={0.5} />
        <path d="M0 0H1000V12H0Z" fill={C.tanD} />
      </svg>
      <div className={s.slab}>
        <svg className={s.fill} viewBox="0 0 1000 300" preserveAspectRatio="xMidYMin slice">
          <rect width="1000" height="300" fill={C.wash} />
          <P d={SLAB.join} f={C.washDD} o={0.75} />
          <P d={SLAB.stroke} f={C.washD} o={0.75} />
          <rect width="1000" height="9" fill={C.tanDD} />
        </svg>
      </div>
      <div className={s.well} />
      <div className={s.stair}>
        {[0, 1, 2, 3].map((i) => (
          <svg key={i}>
            <use href="#lf-turn" width="100%" height="100%" />
          </svg>
        ))}
      </div>
      <svg className={s.cutL}>
        <use href="#lf-stones" width="100%" height="100%" />
      </svg>
      <svg className={s.cutR}>
        <use href="#lf-stones" width="100%" height="100%" />
      </svg>
    </div>
  )
}
// Under the lamp room, where a narrow screen has its notice: the same stones, in the dark.
export const Deck = () => (
  <svg className={s.deck} viewBox="0 0 1000 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <P d={SLAB.join} f="#38535f" o={0.7} />
    <P d={SLAB.stroke} f="#2b4450" o={0.8} />
  </svg>
)
const SLAB = (() => {
  const j = []
  const st = []
  for (let r = 0; r < 6; r++) {
    j.push(box(-4, 52 + r * 52, 1008, 3, `sr${r}`, 0.8))
    for (let i = 0; i < 9; i++) {
      j.push(box((i + (r % 2 ? 0.5 : 0)) * 122, r * 52, 3, 52, `sv${r}${i}`, 0.6))
      if ((i * 7 + r * 3) % 4 === 0) st.push(dry(i * 122 + 12, r * 52 + 28, i * 122 + 104, r * 52 + 30, 32, `ss${r}${i}`, 0.35, 4))
    }
  }
  return { join: j.join(''), stroke: st.join('') }
})()

/* ---------- a deep-set window, 120 x 160 in room units ---------- */
const ARCH = 'M16 150V62a44 44 0 0 1 88 0V150Z'
const SEA_STROKES = [dry(20, 22, 100, 22, 6, 'w1', 0.4), dry(10, 40, 70, 41, 8, 'w2', 0.4), dry(40, 62, 110, 62, 9, 'w3', 0.4), dry(10, 88, 90, 88, 12, 'w4', 0.4)].join('')
const CLOUDS = [
  [dry(20, 60, 88, 58, 12, 'cl1', 0.4), dry(40, 72, 108, 72, 7, 'cl2', 0.4)].join(''),
  [dry(30, 44, 110, 46, 9, 'cl3', 0.4), dry(14, 80, 80, 78, 9, 'cl4', 0.4)].join(''),
  [dry(16, 88, 100, 90, 8, 'cl5', 0.35), dry(50, 56, 104, 54, 6, 'cl6', 0.4)].join(''),
]
export function Window({ no, x, y, w = 120, mirror }) {
  const id = `lf-pane-${no}`
  return (
    <svg className={s.window} viewBox="0 0 120 176" style={{ insetInlineStart: `${x / 5}%`, top: `${y / 4.6}%`, width: `${w / 5}%` }} aria-hidden="true">
      <clipPath id={id}>
        <path d={ARCH} />
      </clipPath>
      <path d="M2 164V60a58 58 0 0 1 116 0V164Z" fill={C.washDD} />
      <path d="M2 164V60a58 58 0 0 1 58 -58V20a44 44 0 0 0 -44 42V150Z" fill={C.wash} />
      <g clipPath={`url(#${id})`}>
        <rect className={s.sky} width="120" height="160" />
        <P d={CLOUDS[no % 3]} className={s.cloud} />
        {no % 3 === 1 && <P d="M38 50q8 -8 14 0q6 -8 14 0q-8 -3 -14 4q-6 -7 -14 -4Z" f={C.wash} />}
        {no % 3 === 2 && <circle className={s.sun} cx="78" cy="84" r="11" />}
        <g className={s.paneStars}>
          <P d="M34 44h2.400v2.400h-2.400ZM60 34h2v2h-2ZM86 52h2.600v2.600h-2.600ZM46 70h1.800v1.800h-1.800ZM74 76h2v2h-2Z" f="#f3e6bf" />
        </g>
        <g className={s.paneSea}>
          <rect className={s.seaFill} width="120" height="200" />
          <P d={SEA_STROKES} className={s.foam} />
          {no % 2 === 0 && <P d="M66 5l12 0l-2 4h-8ZM71 4v-12l7 11Z" f={C.wash} />}
        </g>
        <g className={s.pass}>
          <path d="M-10 -10H18L70 170H-60Z" fill="#ffe9ad" opacity=".38" />
          <path d="M-2 -10H10L34 170H-28Z" fill="#fff3cf" opacity=".6" />
        </g>
      </g>
      <path d="M58 18h4v132h-4zM16 82h88v4H16z" fill={mirror ? C.washD : C.wash} />
      <P d={flat([[-2, 150], [122, 150], [122, 164], [-2, 164]], 'sill', 0.7)} f={C.wash} />
      <P d={flat([[-2, 164], [122, 164], [118, 172], [2, 172]], 'sill2', 0.7)} f={C.washDD} />
    </svg>
  )
}

/* ---------- sky and sea behind the tower: one picture for the whole climb ---------- */
const STARS = (() => {
  const rnd = dice('stars')
  return Array.from({ length: 90 }, () => {
    const [x, y, r] = [rnd() * 1600, rnd() * 640, 1 + rnd() * 1.7]
    return `M${x.toFixed(0)} ${(y - r).toFixed(1)}l${r.toFixed(1)} ${r.toFixed(1)}l-${r.toFixed(1)} ${r.toFixed(1)}l-${r.toFixed(1)} -${r.toFixed(1)}Z`
  }).join('')
})()
const SKYSTROKES = [
  [40, 90, 520, 84, 34], [-60, 190, 260, 186, 26], [300, 236, 760, 242, 22], [900, 120, 1500, 112, 40], [1180, 220, 1660, 226, 26], [760, 330, 1240, 326, 20], [-40, 380, 380, 384, 22], [1240, 400, 1640, 396, 18],
].map((a, i) => dry(...a, `sky${i}`, 0.42, 4)).join('')
const SEASTROKES = [
  [0, 12, 500, 12, 8], [700, 14, 1300, 14, 7], [1200, 36, 1640, 36, 12], [-40, 48, 360, 50, 14], [420, 74, 980, 72, 16], [1040, 108, 1600, 110, 20], [20, 130, 520, 132, 22], [620, 170, 1240, 168, 26], [0, 226, 700, 230, 30], [860, 250, 1600, 246, 32],
].map((a, i) => dry(...a, `sea${i}`, 0.42, 4)).join('')

export function Backdrop() {
  return (
    <div className={s.outside} aria-hidden="true">
      <svg className={s.skyArt} viewBox="0 0 1600 640" preserveAspectRatio="xMidYMin slice">
        <P d={SKYSTROKES} className={s.cloud} />
        <P d={STARS} className={s.stars} />
      </svg>
      <div className={s.beamAbroad} />
      <div className={s.seaAbroad}>
        <svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMin slice">
          <P d={SEASTROKES} className={s.foam} />
        </svg>
      </div>
    </div>
  )
}
