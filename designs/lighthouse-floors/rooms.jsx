// What stands in each round room. Every room is painted on one board, 500 by 460, and the things
// a visitor can pick are laid on it as links to their text, so they work without scripts too.
import { box, dice, dry, flat, oval } from './paint'
import { fit } from './model'
import { C, P, Window } from './tower'
import s from './lighthouse.module.css'

// a place on the board, from the side the stair is on
const at = (x, y, w, h) => ({ insetInlineStart: `${x / 5}%`, top: `${y / 4.6}%`, width: `${w / 5}%`, height: `${h / 4.6}%` })
// a size in board units, never too small to read
const size = (n, least = 10) => ({ fontSize: `max(${least}px, ${(n / 5).toFixed(2)}cqi)` })
// Things that hang rise with a tall room; things that stand do not. `lift` is the share of the spare height they take.
const lifted = (lift) => ({ '--lift': lift })
const Board = ({ children, lift }) => (
  <svg className={s.scenery} style={lift ? lifted(lift) : undefined} data-hung={lift ? '' : undefined} viewBox="0 0 500 460" aria-hidden="true">
    {children}
  </svg>
)

function Thing({ x, place, pick, picked, className, children }) {
  return (
    <a
      href={`#${x.id}`}
      className={`${s.thing} ${className}`}
      style={place}
      aria-current={picked ? 'true' : undefined}
      onClick={(e) => {
        if (pick(x.id)) e.preventDefault()
      }}
    >
      {children}
    </a>
  )
}

// newest first in, rows out: the bottom row is full and holds the earliest
function rows(items, per) {
  const top = items.length % per || per
  const out = [items.slice(0, top)]
  for (let i = top; i < items.length; i += per) out.push(items.slice(i, i + per))
  return out
}

/* ------------------------------ store room ------------------------------ */
const crate = {
  body: box(2, 16, 156, 112, 'crate', 1),
  side: [box(2, 16, 14, 112, 'cs1', 0.7), box(144, 16, 14, 112, 'cs2', 0.7)].join(''),
  gaps: [box(16, 51, 128, 3, 'cg1', 0.6), box(16, 90, 128, 3, 'cg2', 0.6)].join(''),
  grain: [dry(20, 34, 140, 33, 24, 'cr1', 0.4, 4), dry(22, 72, 142, 71, 26, 'cr2', 0.45, 4), dry(20, 110, 140, 110, 24, 'cr3', 0.4, 4)].join(''),
  lid: box(-2, 6, 164, 12, 'cl', 0.8),
  ajar: flat([[-4, 2], [158, -18], [160, -7], [-2, 13]], 'ca', 0.8),
  papers: [flat([[34, -14], [70, -20], [74, 20], [38, 20]], 'pp', 0.5), flat([[84, -12], [112, -6], [106, 20], [78, 20]], 'pq', 0.5)],
  nails: [oval(9, 24, 1.8, 1.8), oval(9, 120, 1.8, 1.8), oval(151, 24, 1.8, 1.8), oval(151, 120, 1.8, 1.8)].join(''),
}
function Crate({ x, tint }) {
  const [a, b, d] = [[C.tan, C.tanD, C.tanL], ['#cdb285', '#a88a5a', C.tan], ['#c3b79c', '#9b8f74', '#d6ccb4']][tint % 3]
  return (
    <>
      <svg viewBox="0 0 160 130" preserveAspectRatio="none" aria-hidden="true">
        <g className={s.whenOpen}>
          <P d={crate.papers[0]} f={C.wash} />
          <P d={crate.papers[1]} f={C.washD} />
          <P d={crate.ajar} f={b} />
        </g>
        <P d={crate.body} f={a} />
        <P d={crate.grain} f={d} o={0.75} />
        <P d={crate.gaps} f={C.tanDD} o={0.35} />
        <P d={crate.side} f={b} />
        <P d={crate.nails} f={C.slateD} />
        <g className={s.whenShut}>
          <P d={crate.lid} f={b} />
        </g>
      </svg>
      <span className={s.stencil}>
        <b dir="auto" style={size(fit(x.tag.toUpperCase(), { w: 122, lines: 3, max: 25, min: 12 }))}>
          {x.tag}
        </b>
        {x.when && <i dir="ltr" style={size(14)}>{x.when}</i>}
      </span>
    </>
  )
}
const CRATES = { 1: [232, 190, 1], 2: [184, 152, 2], 3: [168, 138, 2], 4: [168, 138, 2], 5: [126, 122, 3], 6: [126, 122, 3] }
export function Store({ floor, ...rest }) {
  const [w, h, per] = CRATES[floor.items.length]
  const lines = rows(floor.items, per)
  return (
    <>
      <Board lift={0.45}>
        <P d={box(6, 92, 300, 10, 'shelf')} f={C.tanDD} />
        <P d={box(40, 102, 10, 24) + box(262, 102, 10, 24)} f={C.tanDD} />
        {/* tins, a jug and a lamp on the shelf */}
        <P d={box(26, 50, 34, 42)} f={C.red} />
        <P d={box(26, 60, 34, 14)} f={C.wash} />
        <P d={box(66, 58, 28, 34)} f={C.slate} />
        <P d={box(66, 66, 28, 11)} f={C.brass} />
        <P d={flat([[116, 92], [110, 62], [120, 44], [140, 44], [150, 62], [144, 92]], 'jug')} f={C.wash} />
        <P d={flat([[128, 92], [140, 44], [150, 62], [144, 92]], 'jug2')} f={C.washDD} />
        <P d={oval(196, 66, 30, 26, 'coil')} f={C.tan} />
        <P d={oval(196, 66, 21, 18, 'coil2')} f={C.tanD} />
        <P d={oval(196, 66, 11, 9, 'coil3')} f={C.tanDD} />
        <P d={flat([[248, 92], [248, 58], [256, 50], [280, 50], [288, 58], [288, 92]], 'lant')} f={C.brassD} />
        <P d={box(254, 60, 28, 24)} f="#f6dfa0" />
        <P d={box(262, 38, 12, 12)} f={C.brassD} />
      </Board>
      <Board>
        {/* the barrel */}
        <P d={oval(446, 440, 56, 9)} f={C.slateD} o={0.35} />
        <P d={flat([[402, 300], [492, 300], [500, 370], [490, 440], [404, 440], [393, 370]], 'barrel')} f={C.tanDD} />
        <P d={dry(424, 304, 420, 436, 26, 'bs', 0.25, 4)} f={C.tanD} o={0.9} />
        <P d={flat([[399, 326], [495, 326], [497, 340], [397, 340]], 'hoop') + flat([[396, 402], [497, 402], [494, 416], [399, 416]], 'hoop2')} f={C.slate} />
        <P d={oval(447, 300, 46, 9)} f={C.tanD} />
        <P d={oval(447, 300, 37, 6)} f={C.slateD} />
        <P d={oval(200, 441, 200, 9)} f={C.slateD} o={0.28} />
      </Board>
      <Window no={floor.no} x={362} y={16} w={124} />
      {lines.map((line, r) =>
        line.map((x, i) => {
          const row = lines.length - 1 - r
          const left = (390 - per * (w + 4)) / 2 + (per - line.length) * (w + 4) * 0.5 + i * (w + 4)
          return (
            <Thing key={x.id} x={x} place={at(left, 442 - h - row * (h - 7), w, h)} className={s.crate} {...rest} picked={rest.picked === x.id}>
              <Crate x={x} tint={i + r * 2} />
            </Thing>
          )
        })
      )}
    </>
  )
}

/* ------------------------------ living room ------------------------------ */
const FRAMES = {
  1: [[30, 14, 290, 214]],
  2: [[14, 14, 160, 204], [184, 14, 160, 204]],
  3: [[14, 8, 150, 222], [174, 8, 170, 106], [174, 124, 170, 106]],
  4: [[14, 4, 170, 128], [194, 14, 150, 104], [14, 142, 150, 104], [174, 128, 170, 118]],
}
export function Living({ floor, ...rest }) {
  const spots = FRAMES[floor.items.length]
  return (
    <>
      <Board>
        <P d={oval(230, 440, 226, 15, 'rug')} f={C.red} />
        <P d={oval(230, 440, 200, 11, 'rug2')} f={C.tanL} />
        <P d={oval(230, 440, 178, 8, 'rug3')} f={C.red} />
        {/* stove and its pipe */}
        <P d={box(398, 190, 22, 96)} f={C.slateD} />
        <P d={box(398, 190, 8, 96)} f={C.slateL} o={0.6} />
        <P d={flat([[410, 206], [500, 206], [500, 186], [398, 186]], 'elbow')} f={C.slateD} />
        <P d={box(489, 180, 9, 32, 'collar')} f={C.brassD} />
        <P d={flat([[366, 284], [460, 284], [466, 296], [360, 296]], 'stovetop')} f={C.slate} />
        <P d={box(370, 296, 86, 124, 'stove')} f={C.slateD} />
        <P d={dry(380, 300, 380, 418, 14, 'sv', 0.2)} f={C.slateL} o={0.6} />
        <P d={flat([[386, 420], [380, 440], [370, 440], [374, 420]], 'l1') + flat([[442, 420], [456, 420], [460, 440], [450, 440]], 'l2')} f={C.slateD} />
        <P d={box(388, 318, 54, 48)} f={C.night} />
        <P d={flat([[394, 362], [400, 342], [408, 352], [415, 328], [424, 350], [431, 340], [437, 362]], 'fire', 0.6)} f={C.red} />
        <P d={flat([[403, 362], [410, 350], [416, 342], [423, 354], [428, 362]], 'fire2', 0.6)} f="#f0c25a" />
        <P d={box(388, 384, 54, 6)} f={C.brass} />
        {/* kettle */}
        <P d={flat([[404, 284], [398, 262], [410, 250], [432, 250], [444, 262], [438, 284]], 'kettle')} f={C.brass} />
        <P d={flat([[440, 270], [458, 254], [462, 258], [442, 280]], 'spout', 0.4) + oval(421, 247, 5, 4)} f={C.brassD} />
        {/* the armchair */}
        <P d={flat([[44, 296], [62, 262], [150, 262], [168, 296], [168, 400], [44, 400]], 'chair')} f={C.slate} />
        <P d={dry(70, 280, 74, 392, 34, 'ch', 0.35, 4)} f={C.slateL} o={0.7} />
        <P d={flat([[56, 352], [158, 352], [160, 384], [54, 384]], 'seat')} f={C.slateL} />
        <P d={flat([[24, 338], [34, 326], [54, 328], [60, 344], [60, 424], [28, 424]], 'arm')} f={C.slateD} />
        <P d={flat([[154, 344], [160, 328], [180, 326], [190, 338], [186, 424], [154, 424]], 'arm2')} f={C.slateD} />
        <P d={box(56, 384, 102, 40)} f={C.slate} />
        <P d={box(32, 424, 12, 16) + box(170, 424, 12, 16)} f={C.tanDD} />
        <P d={flat([[96, 300], [142, 292], [148, 344], [102, 350]], 'cushion', 1.4)} f={C.brass} />
        {/* side table, teapot, cup */}
        <P d={oval(262, 350, 58, 9)} f={C.tanD} />
        <P d={oval(262, 347, 58, 8)} f={C.tanL} />
        <P d={flat([[257, 354], [267, 354], [270, 424], [254, 424]], 'leg') + flat([[232, 440], [254, 418], [270, 418], [292, 440]], 'foot')} f={C.tanDD} />
        <P d={oval(246, 326, 24, 18)} f={C.wash} />
        <P d={flat([[266, 326], [284, 312], [288, 316], [270, 336]], 'tsp', 0.4) + oval(246, 306, 5, 4)} f={C.wash} />
        <P d={oval(238, 330, 12, 11)} f={C.washDD} o={0.6} />
        <P d={flat([[290, 330], [310, 330], [307, 346], [293, 346]], 'cup', 0.4)} f={C.red} />
      </Board>
      <Window no={floor.no} x={374} y={4} w={118} />
      {floor.items.map((x, i) => {
        const [l, t, w, h] = spots[i]
        const words = (x.text[0] || x.list?.join(', ') || '').slice(0, 220)
        return (
          <Thing key={x.id} x={x} place={{ ...at(l, t, w, h), ...lifted(0.45) }} className={s.frame} {...rest} picked={rest.picked === x.id}>
            <b style={size(17, 13)}>{x.tag}</b>
            <span className={s.excerpt} dir="auto" aria-hidden="true" style={size(12.5)}>
              {words}
            </span>
          </Thing>
        )
      })}
    </>
  )
}

/* ------------------------------ workroom ------------------------------ */
const chest = {
  body: box(4, 34, 152, 94, 'chest', 1),
  shade: box(4, 114, 152, 14, 'chests', 0.8),
  brush: dry(14, 40, 150, 40, 10, 'cb', 0.4, 3),
  lid: flat([[2, 36], [2, 20], [12, 8], [148, 8], [158, 20], [158, 36]], 'lid', 0.9),
  lidBrush: dry(20, 17, 144, 16, 9, 'lb', 0.4, 3),
  open: flat([[8, 34], [4, -14], [156, -14], [152, 34]], 'open', 0.9),
  inner: flat([[14, 34], [11, -7], [149, -7], [146, 34]], 'inner', 0.7),
  saw: flat([[24, 34], [40, -10], [54, -6], [44, 34]], 'saw', 0.4),
  brace: flat([[74, 34], [74, 0], [66, 0], [66, -8], [92, -8], [92, 0], [84, 0], [84, 34]], 'brace', 0.4),
  rule: flat([[106, 34], [122, -12], [131, -9], [118, 34]], 'rule', 0.4),
  corners: [flat([[2, 128], [2, 108], [22, 128]], 'c1', 0.4), flat([[158, 128], [158, 108], [138, 128]], 'c2', 0.4)].join(''),
  latch: box(70, 28, 20, 14, 'latch', 0.5),
}
const WOOD = [
  [C.slate, C.slateD, C.slateL],
  [C.red, C.redD, C.redL],
  ['#86693f', '#6b5230', '#a08152'],
  ['#5f7f8c', '#48656f', '#7f9ca6'],
  ['#a5803a', '#81622a', '#bf9a52'],
]
function Chest({ x, tint, w }) {
  const k = w / 158 // big chests have big labels
  const [a, b, c] = WOOD[tint % 5]
  return (
    <>
      <svg viewBox="0 0 160 130" preserveAspectRatio="none" aria-hidden="true">
        <g className={s.whenOpen}>
          <P d={chest.open} f={b} />
          <P d={chest.inner} f={C.night} o={0.55} />
          <P d={chest.saw} f={C.washD} />
          <P d={chest.brace} f={C.brass} />
          <P d={chest.rule} f={C.tanL} />
        </g>
        <P d={chest.body} f={a} />
        <P d={chest.shade} f={b} />
        <g className={s.whenShut}>
          <P d={chest.lid} f={a} />
          <P d={chest.lidBrush} f={c} o={0.8} />
          <path d="M2 33h156v4H2z" fill={b} />
        </g>
        <P d={chest.corners} f={C.brass} />
        <P d={chest.latch} f={C.brass} />
      </svg>
      <span className={s.label}>
        <b dir="auto" style={size(fit(x.tag, { w: 122 * k, lines: 2, max: 16 * k, min: 11 * k }), 9.5)}>
          {x.tag}
        </b>
        {x.by && <span dir="auto" style={size(11.5 * k, 9.5)}>{x.by}</span>}
        {x.when && <i dir="ltr" style={size(11 * k, 9.5)}>{x.when}</i>}
      </span>
    </>
  )
}
// how many chests stand on the bench, how many on the floor, and how wide they are
const CHESTS = { 1: [0, 1, 222], 2: [0, 2, 206], 3: [0, 3, 160], 4: [2, 2, 158], 5: [2, 3, 158] }
export function Work({ floor, ...rest }) {
  const n = floor.items.length
  const [up, , w] = CHESTS[n]
  const h = w * 0.815
  return (
    <>
      <Board lift={0.45}>
        {/* tools on their pegs */}
        <P d={box(8, 6, 326, up ? 100 : 128, 'pegs', 1.4)} f={C.tanD} />
        <P d={dry(20, 40, 320, 38, 60, 'pg', 0.35, 6)} f={C.tan} o={0.6} />
        <g>
          <P d={flat([[30, 34], [104, 22], [106, 32], [36, 58]], 'blade', 0.6)} f={C.washD} />
          <P d={flat([[14, 28], [36, 26], [40, 58], [18, 62]], 'handle', 0.8)} f={C.red} />
          <P d={oval(27, 44, 6, 8)} f={C.tanD} />
          <P d={box(140, 36, 8, 62, 'ham')} f={C.tanDD} />
          <P d={flat([[122, 24], [160, 22], [166, 30], [160, 40], [122, 38]], 'hamh', 0.6)} f={C.slate} />
          <P d={flat([[190, 24], [196, 18], [200, 30], [208, 30], [212, 18], [218, 24], [214, 42], [209, 46], [209, 94], [199, 94], [199, 46], [194, 42]], 'span', 0.5)} f={C.slateL} />
          <P d={flat([[240, 20], [250, 20], [276, 92], [270, 96]], 'div1', 0.4) + flat([[250, 20], [240, 20], [226, 92], [232, 96]], 'div2', 0.4) + oval(245, 20, 8, 8)} f={C.brass} />
          <P d={box(296, 22, 10, 40, 'ch1')} f={C.red} />
          <P d={flat([[297, 62], [305, 62], [308, 98], [294, 98]], 'ch2', 0.4)} f={C.washD} />
          <P d={box(316, 22, 9, 34, 'ch3')} f={C.slate} />
          <P d={flat([[317, 56], [324, 56], [322, 92], [319, 92]], 'ch4', 0.4)} f={C.washD} />
        </g>
      </Board>
      <Board>
        {up ? (
          <>
            <P d={box(0, 248, 500, 15, 'bench')} f={C.tanDD} />
            <P d={dry(10, 252, 480, 252, 7, 'bb', 0.3)} f={C.tanD} />
            <P d={box(4, 263, 14, 176, 'bl') + box(482, 263, 14, 176, 'br')} f={C.tanDD} />
            <P d={box(18, 270, 464, 166, 'under')} f={C.night} o={0.13} />
            {/* a vice, an oil can and a plane at the free end of the bench */}
            <P d={flat([[374, 248], [374, 224], [364, 224], [364, 212], [404, 212], [404, 224], [394, 224], [394, 248]], 'vice', 0.6)} f={C.slate} />
            <P d={box(400, 214, 24, 7, 'vs')} f={C.slateL} />
            <P d={flat([[440, 248], [440, 226], [452, 216], [464, 226], [464, 248]], 'can', 0.6)} f={C.red} />
            <P d={flat([[450, 218], [452, 196], [454, 218]], 'can2', 0.2)} f={C.slateD} />
          </>
        ) : (
          <>
            <P d={box(18, 214, 310, 9, 'sh')} f={C.tanDD} />
            <P d={box(44, 223, 8, 18) + box(290, 223, 8, 18)} f={C.tanDD} />
            <P d={box(40, 178, 30, 36, 'q1')} f={C.slate} />
            <P d={box(40, 190, 30, 10, 'q2')} f={C.wash} />
            <P d={flat([[86, 214], [86, 188], [100, 176], [114, 188], [114, 214]], 'q3', 0.6)} f={C.red} />
            <P d={flat([[98, 178], [100, 152], [102, 178]], 'q4', 0.2)} f={C.slateD} />
            <P d={flat([[134, 214], [134, 202], [150, 196], [210, 196], [218, 204], [218, 214]], 'plane', 0.6)} f={C.tanD} />
            <P d={flat([[164, 196], [178, 176], [186, 178], [178, 196]], 'iron', 0.4)} f={C.slateL} />
            <P d={oval(256, 196, 20, 18)} f={C.tanL} />
            <P d={oval(256, 196, 8, 7)} f={C.tanDD} />
          </>
        )}
        <P d={oval(250, 441, 240, 9)} f={C.slateD} o={0.25} />
      </Board>
      <Window no={floor.no} x={362} y={4} w={122} />
      {floor.items.map((x, i) => {
        const onBench = i < up
        const row = onBench ? up : n - up
        const k = onBench ? i : i - up
        const gap = onBench ? 14 : 5
        const wide = row * w + (row - 1) * gap
        const left = onBench ? 20 : (500 - wide) / 2
        return (
          <Thing key={x.id} x={x} place={at(left + k * (w + gap), (onBench ? 249 : 443) - h, w, h)} className={s.chest} {...rest} picked={rest.picked === x.id}>
            <Chest x={x} tint={i + floor.no} w={w} />
          </Thing>
        )
      })}
    </>
  )
}

/* ------------------------------ chart room ------------------------------ */
// A sea chart made from the letters of a project's name: a coast, soundings and a course.
function chartArt(name) {
  const rnd = dice(name)
  const n = 26
  const phase = [rnd() * 6, rnd() * 6, rnd() * 6]
  const cx = 60 + rnd() * 60
  const cy = 58 + rnd() * 44
  const ring = (r) =>
    flat(
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const k = 1 + 0.24 * Math.sin(a * 2 + phase[0]) + 0.17 * Math.sin(a * 3 + phase[1]) + 0.09 * Math.sin(a * 5 + phase[2])
        return [cx + Math.cos(a) * r * k * 1.35, cy + Math.sin(a) * r * k]
      }),
      name + r, 0.6
    )
  const marks = Array.from({ length: 16 }, () => [16 + rnd() * 268, 14 + rnd() * 120])
  const to = [230 + rnd() * 44, 30 + rnd() * 84]
  return { rings: [ring(66), ring(50), ring(35), ring(17)], marks, course: [[cx + 44, cy + 6], [170 + rnd() * 20, 40 + rnd() * 70], to] }
}
function OpenChart({ x }) {
  const a = chartArt(x.title)
  return (
    <div className={s.open} aria-hidden="true">
      <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice">
        <rect width="300" height="150" fill="#f7f2e2" />
        <P d={a.rings[0]} f="#cfdeda" />
        <P d={a.rings[1]} f="#b3cbca" />
        <P d={a.rings[2]} f={C.tan} />
        <P d={a.rings[3]} f={C.tanD} />
        {a.marks.map(([mx, my], i) => (
          <rect key={i} x={mx.toFixed(0)} y={my.toFixed(0)} width={i % 3 ? 5 : 2.4} height="2" fill={C.slate} opacity=".5" />
        ))}
        <path d={`M${a.course.map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L')}`} fill="none" stroke="var(--red)" strokeWidth="2" strokeDasharray="7 4" />
        <path transform={`translate(${a.course[2].map((v) => v.toFixed(0)).join(' ')})`} d="M-5 -5L5 5M5 -5L-5 5" stroke="var(--red)" strokeWidth="2.6" />
        <path d="M5 5h290v140H5z" fill="none" stroke={C.slate} strokeWidth="1.2" />
      </svg>
      <span>
        <b dir="auto" style={size(fit(x.title, { w: 196, lines: 2, max: 22, min: 13 }), 11)}>
          {x.title}
        </b>
      </span>
    </div>
  )
}
const roll = {
  tube: box(4, 6, 150, 47, 'tube', 0.9),
  shade: box(4, 42, 150, 11, 'tube2', 0.6),
  end: oval(154, 29.5, 7, 23.5, 'tend', 0.4),
  end2: oval(154, 29.5, 3.6, 13, 'tend2', 0.3),
}
export function Charts({ floor, ...rest }) {
  const n = floor.items.length
  const per = n < 4 ? 1 : 2
  const deep = Math.ceil(n / per)
  const [w, h] = [per === 1 ? 300 : 166, 80]
  const top = 206 - deep * h
  const open = floor.items.find((x) => x.id === rest.picked) || floor.items[0]
  return (
    <>
      <Board lift={0.45}>
        {/* the rack */}
        <P d={box(4, top - 8, per * w + 16, deep * h + 14, 'rack', 1.2)} f={C.tanDD} />
        {Array.from({ length: deep * per }, (_, i) => (
          <P key={i} d={box(12 + (i % per) * w + 2, top + Math.floor(i / per) * h + 3, w - 6, h - 8, `slot${i}`, 0.8)} f={C.slateD} o={0.8} />
        ))}
        {top > 60 && (
          <>
            <P d={box(24, top - 44, 40, 36, 'bk1') + box(68, top - 52, 14, 44, 'bk2')} f={C.slate} />
            <P d={box(84, top - 48, 16, 40, 'bk3')} f={C.red} />
            <P d={box(102, top - 42, 12, 34, 'bk4')} f={C.brass} />
            <P d={oval(230, top - 38, 26, 26, 'globe')} f={C.slateL} />
            <P d={flat([[216, top - 52], [232, top - 60], [244, top - 44], [232, top - 30], [220, top - 36]], 'land')} f={C.tan} />
            <P d={box(227, top - 14, 6, 8) + box(212, top - 10, 36, 4)} f={C.brass} />
          </>
        )}
      </Board>
      <Board>
        {/* the table, tipped toward the reader */}
        <P d={flat([[62, 398], [84, 398], [70, 442], [46, 442]], 'tl1') + flat([[416, 398], [438, 398], [454, 442], [430, 442]], 'tl2')} f={C.tanDD} />
        <P d={flat([[52, 224], [448, 224], [494, 404], [6, 404]], 'table', 1.2)} f={C.tanD} />
        <P d={dry(70, 246, 440, 246, 26, 'tb', 0.3, 5) + dry(30, 380, 470, 380, 30, 'tb2', 0.3, 5)} f={C.tan} o={0.8} />
        <P d={flat([[6, 404], [494, 404], [494, 416], [6, 416]], 'tedge')} f={C.tanDD} />
        <P d={oval(250, 442, 230, 8)} f={C.slateD} o={0.22} />
        {/* dividers and a lead weight */}
        <P d={flat([[438, 262], [446, 262], [470, 330], [465, 333]], 'dv1', 0.3) + flat([[446, 262], [438, 262], [432, 334], [437, 335]], 'dv2', 0.3) + oval(442, 261, 7, 6)} f={C.brass} />
        <P d={oval(48, 352, 17, 9)} f={C.slateD} />
        <P d={oval(48, 346, 15, 8)} f={C.slate} />
      </Board>
      <Window no={floor.no} x={366} y={4} w={120} />
      {floor.items.map((x, i) => (
        <Thing key={x.id} x={x} place={{ ...at(12 + (i % per) * w, top + Math.floor(i / per) * h, w - 4, h - 3), ...lifted(0.45) }} className={s.roll} {...rest} picked={open === x}>
          <svg viewBox="0 0 162 60" preserveAspectRatio="none" aria-hidden="true">
            <P d={roll.tube} f={C.wash} />
            <P d={roll.shade} f={C.washDD} />
            <P d={roll.end} f={C.washD} />
            <P d={roll.end2} f={C.tanDD} />
          </svg>
          <span dir="auto" style={size(fit(x.tag, { w: per === 1 ? 236 : 126, lines: per === 1 ? 1 : 2, max: per === 1 ? 18 : 15, min: 11 }))}>
            <b>{x.tag}</b>
          </span>
        </Thing>
      ))}
      <div className={s.table} style={at(74, 236, 352, 160)}>
        <OpenChart key={open.id} x={open} />
      </div>
    </>
  )
}

/* ------------------------------ watch room ------------------------------ */
function Dial({ x, turn }) {
  const n = Math.min(24, x.words.length)
  const ticks = Array.from({ length: n }, (_, i) => {
    const a = (-120 + (n === 1 ? 120 : (240 * i) / (n - 1))) * (Math.PI / 180)
    const q = (r, d) => [50 + Math.sin(a + d) * r, 50 - Math.cos(a + d) * r]
    return flat([q(35, -0.05), q(35, 0.05), q(25, 0.05), q(25, -0.05)], `tk${i}`, 0.1)
  }).join('')
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <P d={oval(51, 53, 47, 47, 'ds', 0.5)} f={C.night} o={0.35} />
      <P d={oval(50, 50, 47, 47, 'd1', 0.5)} f={C.brass} />
      <P d={oval(50, 50, 47, 47, 'd2', 0.5, 0.45, 0.8)} f={C.brassL} />
      <P d={oval(50, 50, 39, 39, 'd3', 0.4)} f={C.brassD} />
      <circle className={s.face} cx="50" cy="50" r="37" />
      <P d={ticks} f={C.slateD} />
      <g className={s.needle} style={{ '--turn': `${turn}deg` }}>
        <path d="M50 18L53.500 52H46.500Z" fill="var(--red)" />
        <path d="M46.500 52H53.500L52 66H48Z" fill={C.slateD} />
      </g>
      <P d={oval(50, 50, 5, 5, 'd4', 0.2)} f={C.brass} />
    </svg>
  )
}
// cells for the instruments: across, wide, high, dial
const DIALS = { 1: [1, 310, 250, 200], 2: [2, 156, 220, 150], 3: [2, 156, 142, 92], 4: [2, 156, 142, 92], 5: [3, 108, 142, 88], 6: [3, 108, 142, 88] }
export function Watch({ floor, ...rest }) {
  const n = floor.items.length
  const [per, w, h, d] = DIALS[n]
  const lines = rows(floor.items, per)
  const high = lines.length * h
  return (
    <>
      <Board>
        {/* the desk, the log and a lamp */}
        <P d={box(8, 344, 270, 14, 'desk')} f={C.tanDD} />
        <P d={dry(20, 347, 262, 347, 6, 'dk', 0.3)} f={C.tanD} />
        <P d={box(18, 358, 74, 82, 'dl')} f="#765a34" />
        <P d={box(26, 366, 58, 28, 'dr1') + box(26, 402, 58, 28, 'dr2')} f={C.tanDD} />
        <P d={oval(55, 380, 4, 4) + oval(55, 416, 4, 4)} f={C.brass} />
        <P d={box(252, 358, 14, 82, 'dl2')} f="#765a34" />
        <P d={flat([[104, 344], [108, 330], [152, 326], [156, 338], [160, 326], [204, 330], [208, 344]], 'log', 0.8)} f={C.wash} />
        <P d={dry(114, 335, 148, 332, 5, 'lg1', 0.2, 2.4) + dry(166, 332, 200, 335, 5, 'lg2', 0.2, 2.4)} f={C.slateL} o={0.8} />
        <P d={flat([[30, 344], [34, 326], [58, 326], [62, 344]], 'oil')} f={C.brass} />
        <P d={flat([[38, 326], [34, 308], [41, 290], [51, 290], [58, 308], [54, 326]], 'glass')} f="#f6dfa0" />
        <P d={flat([[43, 324], [41, 314], [46, 302], [51, 314], [49, 324]], 'wick', 0.4)} f={C.red} />
        {/* the stool */}
        <P d={oval(158, 392, 32, 7)} f={C.red} />
        <P d={flat([[138, 396], [146, 396], [136, 440], [128, 440]], 'st1', 0.4) + flat([[170, 396], [178, 396], [188, 440], [180, 440]], 'st2', 0.4)} f="#765a34" />
        {/* the telescope, looking out */}
        <P d={flat([[388, 300], [398, 300], [364, 440], [354, 440]], 'tr1', 0.5) + flat([[392, 300], [402, 300], [440, 440], [430, 440]], 'tr2', 0.5) + box(390, 300, 9, 132, 'tr3', 0.4)} f={C.tanDD} />
        <P d={flat([[312, 312], [318, 326], [400, 292], [393, 274]], 'tube1', 0.6)} f={C.brass} />
        <P d={flat([[393, 270], [402, 296], [478, 262], [466, 232]], 'tube3', 0.6)} f={C.red} />
        <P d={flat([[466, 228], [479, 264], [488, 260], [475, 224]], 'tube4', 0.4) + flat([[388, 270], [398, 297], [405, 294], [395, 267]], 'tube5', 0.4)} f={C.brassD} />
        <P d={dry(320, 314, 392, 283, 5, 'tg', 0.2, 2.2)} f={C.brassL} />
        <P d={oval(396, 302, 12, 9)} f={C.slateD} />
      </Board>
      <Window no={floor.no} x={350} y={4} w={140} />
      {lines.map((line, r) =>
        line.map((x, i) => {
          const left = 6 + (326 - per * w) / 2 + (per - line.length) * w * 0.5 + i * w
          return (
            <Thing key={x.id} x={x} place={{ ...at(left, (300 - high) / 2 + r * h, w - 6, h - 6), ...lifted(0.4) }} className={s.dial} {...rest} picked={rest.picked === x.id}>
              <span style={{ width: `${(d / (w - 6)) * 100}%` }}>
                <Dial x={x} turn={((r * 3 + i) * 67 + 40) % 220 - 110} />
              </span>
              <b dir="auto" style={size(fit(x.tag, { w: w - 26, lines: 2, max: d > 120 ? 20 : 14, min: 10.5 }))}>
                {x.tag}
              </b>
            </Thing>
          )
        })
      )}
    </>
  )
}

/* ---------- what stands in the far corner, under the notice, when there is width for it ---------- */
const spines = (x, y, w, h, seed) => {
  const rnd = dice(seed)
  const out = []
  for (let at = x; at < x + w - 8; ) {
    const thick = 7 + rnd() * 9
    const tall = h * (0.68 + rnd() * 0.28)
    out.push([box(at, y + h - tall, thick, tall, seed + at, 0.4), [C.red, C.slate, C.brass, C.wash, C.slateL, '#6b5230'][Math.floor(rnd() * 6)]])
    at += thick + 1.4
  }
  return out.map(([d, f], i) => <P key={i} d={d} f={f} />)
}
const CORNERS = {
  store: (
    <>
      <P d={oval(150, 172, 146, 8)} f={C.slateD} o={0.28} />
      <P d={flat([[44, 170], [30, 120], [42, 84], [60, 74], [56, 60], [84, 60], [80, 74], [100, 86], [110, 124], [98, 170]], 'sack', 2)} f={C.tanL} />
      <P d={dry(84, 92, 90, 164, 26, 'sks', 0.35, 4)} f={C.tanD} o={0.75} />
      <P d={box(56, 71, 28, 6)} f={C.red} />
      <P d={flat([[104, 172], [96, 138], [112, 112], [126, 106], [122, 96], [144, 96], [142, 106], [160, 116], [170, 142], [160, 172]], 'sack2', 2)} f={C.tan} />
      <P d={box(120, 103, 25, 5)} f={C.slate} />
      <P d={oval(236, 150, 50, 22)} f={C.tanDD} />
      <P d={oval(236, 142, 50, 21)} f={C.tan} />
      <P d={oval(236, 140, 38, 15)} f={C.tanD} />
      <P d={oval(236, 138, 26, 10)} f={C.tan} />
      <P d={oval(236, 137, 14, 5)} f={C.tanDD} />
    </>
  ),
  living: (
    <>
      <P d={oval(150, 172, 140, 7)} f={C.slateD} o={0.28} />
      <P d={box(24, 74, 210, 98, 'bc', 1.2)} f={C.tanDD} />
      <P d={box(33, 84, 192, 36, 'bc1') + box(33, 128, 192, 36, 'bc2')} f="#4d3b20" />
      {spines(36, 84, 118, 36, 'sp1')}
      {spines(70, 128, 150, 36, 'sp2')}
      <P d={box(168, 104, 48, 15, 'bx')} f={C.brass} />
      <P d={flat([[176, 74], [172, 48], [206, 48], [202, 74]], 'pot')} f={C.red} />
      <P d={flat([[186, 50], [168, 22], [174, 14], [190, 42]], 'lf1') + flat([[188, 50], [186, 4], [196, 2], [194, 50]], 'lf2') + flat([[194, 50], [208, 18], [216, 24], [200, 50]], 'lf3') + flat([[184, 52], [156, 40], [158, 32], [186, 46]], 'lf4')} f="#6f7f5c" />
      <P d={box(46, 56, 50, 18, 'ck1')} f={C.tanD} />
      <P d={oval(71, 52, 17, 17)} f={C.tanD} />
      <P d={oval(71, 52, 12, 12)} f={C.wash} />
      <P d="M70 44h2v8l6 3l-1 2l-7 -4Z" f={C.slateD} />
    </>
  ),
  work: (
    <>
      <P d={oval(150, 172, 146, 8)} f={C.slateD} o={0.25} />
      <P d={flat([[52, 92], [62, 92], [44, 172], [34, 172]], 'sh1', 0.5) + flat([[62, 92], [72, 92], [92, 172], [82, 172]], 'sh2', 0.5) + flat([[202, 92], [212, 92], [194, 172], [184, 172]], 'sh3', 0.5) + flat([[212, 92], [222, 92], [242, 172], [232, 172]], 'sh4', 0.5)} f={C.tanDD} />
      <P d={box(12, 74, 262, 18, 'plank', 1.2)} f={C.tan} />
      <P d={dry(20, 82, 262, 82, 12, 'plb', 0.35, 3)} f={C.tanL} />
      <P d={flat([[106, 172], [100, 134], [148, 134], [142, 172]], 'pail')} f={C.slate} />
      <P d={oval(124, 134, 24, 5)} f={C.night} />
      <P d={dry(110, 140, 112, 170, 8, 'pb', 0.2)} f={C.slateL} />
      <P d={flat([[176, 74], [182, 58], [232, 54], [236, 74]], 'plane2')} f={C.red} />
      <P d={flat([[204, 58], [214, 36], [222, 38], [216, 58]], 'pli', 0.4)} f={C.washD} />
      <P d={oval(84, 68, 10, 6) + oval(100, 70, 8, 5) + oval(66, 70, 7, 4)} f={C.tanL} />
    </>
  ),
  chart: (
    <>
      <P d={oval(150, 172, 142, 7)} f={C.slateD} o={0.25} />
      <P d={box(20, 82, 240, 90, 'pc', 1.2)} f={C.tanDD} />
      <P d={[90, 110, 130, 150].map((y) => box(30, y, 220, 15, `pd${y}`)).join('')} f={C.tanD} />
      <P d={[90, 110, 130, 150].flatMap((y) => [box(78, y + 6, 18, 4, `ph${y}`, 0.2), box(184, y + 6, 18, 4, `pi${y}`, 0.2)]).join('')} f={C.brass} />
      <P d={box(12, 74, 256, 10, 'pt')} f="#6b5230" />
      <P d={flat([[70, 74], [104, 14], [138, 74], [128, 74], [104, 32], [80, 74]], 'sx', 0.4) + flat([[66, 66], [142, 66], [138, 74], [70, 74]], 'sxa', 0.4) + flat([[101, 16], [107, 16], [122, 70], [116, 72]], 'sxb', 0.3)} f={C.brass} />
      <P d={box(84, 38, 26, 8)} f={C.slateD} />
      <P d={box(176, 60, 62, 14, 'bk')} f={C.red} />
      <P d={box(182, 48, 52, 12, 'bk2')} f={C.wash} />
    </>
  ),
  watch: (
    <>
      <P d={oval(150, 172, 142, 7)} f={C.night} o={0.35} />
      <P d={box(20, 40, 236, 132, 'fl', 1.2)} f={C.tanDD} />
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = [28 + (i % 4) * 56, 48 + Math.floor(i / 4) * 41]
        const [a, b] = [[C.red, C.wash], [C.brass, C.slateL], [C.wash, C.slate], [C.slateL, C.brass], [C.wash, C.red]][i % 5]
        return (
          <g key={i}>
            <P d={box(x, y, 50, 34, `ho${i}`)} f="#3b2e1a" />
            <P d={oval(x + 25, y + 23, 17, 10, `fg${i}`, 1)} f={a} />
            <P d={box(x + 9, y + 21, 32, 5, `fb${i}`)} f={b} />
          </g>
        )
      })}
      <P d={flat([[120, 40], [116, 30], [124, 8], [148, 8], [156, 30], [152, 40]], 'bell')} f={C.brass} />
      <P d={dry(128, 12, 124, 36, 8, 'bellb', 0.2)} f={C.brassL} />
      <P d={oval(136, 6, 6, 5) + oval(136, 41, 5, 4)} f={C.brassD} />
    </>
  ),
}
export const Corner = ({ kind }) => (
  <svg className={s.corner} viewBox="0 0 300 180" aria-hidden="true">
    {CORNERS[kind]}
  </svg>
)

export const ROOMS = { store: Store, living: Living, work: Work, chart: Charts, watch: Watch }
