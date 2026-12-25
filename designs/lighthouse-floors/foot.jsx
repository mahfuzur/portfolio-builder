// The first screen: the foot of the tower on its rock at low tide.
import { box, dice, dry, flat, oval } from './paint'
import { fit } from './model'
import { C, P } from './tower'
import s from './lighthouse.module.css'

const arch = (x, y, w, h, r) => {
  const pts = [[x, y + h]]
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (Math.PI * i) / 12
    pts.push([x + w / 2 + (Math.cos(a) * w) / 2, y + r + Math.sin(a) * r])
  }
  return [...pts, [x + w, y + h]]
}
const quoins = Array.from({ length: 5 }, (_, i) => box(i % 2 ? 10 : 2, 142 + i * 50, i % 2 ? 34 : 42, 46, `ql${i}`, 0.9) + box(216, 142 + i * 50, i % 2 ? 34 : 42, 46, `qr${i}`, 0.9)).join('')

function Door() {
  return (
    <svg viewBox="0 0 260 470" aria-hidden="true">
      <P d={flat(arch(20, 14, 220, 390, 108), 'surround', 1)} f={C.washDD} />
      <P d={quoins} f={C.washD} />
      <P d={flat(arch(34, 28, 192, 376, 94), 'reveal', 0.8)} f={C.slateD} />
      <P d={flat(arch(44, 38, 176, 366, 86), 'door', 0.8)} f={C.red} />
      <P d={dry(70, 90, 66, 396, 34, 'do1', 0.35, 5) + dry(150, 60, 154, 390, 44, 'do2', 0.4, 6)} f={C.redL} o={0.55} />
      <P d={[82, 116, 150, 184].map((x) => box(x, x === 82 || x === 184 ? 58 : 42, 2.6, 344, `pl${x}`, 0.5)).join('')} f={C.redD} />
      <P d={dry(210, 100, 212, 400, 16, 'do3', 0.2, 4)} f={C.redD} o={0.7} />
      {/* hinges, a porthole, a handle, a letter slot */}
      <P d={flat([[44, 150], [138, 154], [146, 160], [138, 166], [44, 170]], 'hg1', 0.7) + flat([[44, 330], [138, 334], [146, 340], [138, 346], [44, 350]], 'hg2', 0.7)} f={C.night} />
      <P d={oval(132, 104, 31, 31, 'port', 0.6)} f={C.brassD} />
      <P d={oval(131, 103, 30, 30, 'port1', 0.6)} f={C.brass} />
      <circle className={s.porthole} cx="131" cy="103" r="21" />
      <P d={flat([[118, 110], [138, 86], [146, 90], [124, 118]], 'shine', 0.4)} f="#ffffff" o={0.35} />
      <P d={oval(196, 246, 10, 10)} f={C.brassD} />
      <P d={oval(195, 244, 9, 9)} f={C.brass} />
      <P d={box(190, 262, 11, 18, 'lock')} f={C.brass} />
      <P d={oval(195.500, 269, 2, 3)} f={C.night} />
      <P d={box(104, 232, 54, 12, 'slot')} f={C.brass} />
      <P d={box(110, 236, 42, 4, 'slot2', 0.2)} f={C.night} />
      {/* two worn steps */}
      <P d={flat([[14, 404], [246, 404], [250, 430], [10, 430]], 'step1', 1)} f={C.washD} />
      <P d={flat([[14, 404], [246, 404], [247, 413], [13, 413]], 'step1b', 1)} f={C.wash} />
      <P d={flat([[-6, 430], [266, 430], [272, 474], [-12, 474]], 'step2', 1)} f={C.washDD} />
      <P d={flat([[-6, 430], [266, 430], [268, 441], [-8, 441]], 'step2b', 1)} f={C.washD} />
      <P d={dry(40, 420, 230, 421, 8, 'moss', 0.4, 3)} f="#8b9a76" o={0.8} />
    </svg>
  )
}

// The lantern on its bracket. It has a flame once the lamp upstairs is lit.
const Bracket = () => (
  <svg className={s.bracket} viewBox="0 0 130 220" aria-hidden="true">
    <P d={box(104, 20, 12, 120, 'bkp')} f={C.night} />
    <P d={flat([[110, 32], [110, 42], [52, 42], [44, 50], [38, 46], [48, 32]], 'bka', 0.7) + flat([[108, 112], [108, 124], [72, 42], [82, 42]], 'bkb', 0.7)} f={C.night} />
    <P d={flat([[14, 82], [44, 60], [74, 82], [70, 90], [18, 90]], 'roof', 0.7) + box(41, 46, 6, 18, 'hook')} f={C.slateD} />
    <path className={s.flame} d="M20 90H68L62 160H26Z" />
    <P d={flat([[44, 156], [35, 138], [44, 112], [53, 138]], 'fl', 0.6)} className={s.wick} />
    <P d={flat([[18, 90], [23, 90], [29, 160], [24, 160]], 'g1', 0.3) + flat([[65, 90], [70, 90], [64, 160], [59, 160]], 'g2', 0.3) + box(42, 90, 4, 70, 'g3', 0.3) + flat([[20, 160], [68, 160], [72, 172], [16, 172]], 'gb', 0.5)} f={C.slateD} />
  </svg>
)

const rock = (() => {
  const rnd = dice('barnacles')
  const spots = Array.from({ length: 70 }, () => {
    const x = rnd() * 1600
    return box(x, 96 + rnd() * 90 + Math.abs(x - 800) * 0.05, 3 + rnd() * 3, 3 + rnd() * 2, `bn${x}`, 0.6)
  }).join('')
  // bladderwrack at the tide line: tufts of thin fronds, hanging
  const weed = Array.from({ length: 26 }, (_, i) => {
    const x = 20 + i * 62 + rnd() * 34
    const y = 176 + rnd() * 26 + Math.abs(x - 800) * 0.03
    return Array.from({ length: 5 + Math.floor(rnd() * 5) }, (_, k) => {
      const fx = x + k * 7 + rnd() * 5
      const h = 18 + rnd() * 34
      const lean = (rnd() - 0.5) * 16
      return flat([[fx - 3, y + rnd() * 6], [fx + 3, y], [fx + 3.6 + lean * 0.6, y + h * 0.6], [fx + lean, y + h], [fx - 2 + lean * 0.5, y + h * 0.55]], `wd${i}${k}`, 0.7, 12)
    }).join('')
  }).join('')
  return { spots, weed }
})()
export function Rocks() {
  return (
    <svg className={s.rocks} viewBox="0 0 1600 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <P d={flat([[-20, 330], [-20, 150], [70, 118], [150, 132], [240, 70], [380, 58], [470, 34], [700, 26], [960, 24], [1160, 40], [1240, 64], [1370, 80], [1440, 128], [1540, 120], [1620, 156], [1620, 330]], 'rock', 5, 30)} f={C.slate} />
      <P d={flat([[240, 70], [380, 58], [470, 34], [700, 26], [660, 62], [520, 84], [400, 100], [300, 104]], 'r1', 3) + flat([[960, 24], [1160, 40], [1240, 64], [1190, 86], [1040, 76], [930, 56]], 'r2', 3) + flat([[70, 118], [150, 132], [130, 158], [20, 164]], 'r3', 3) + flat([[1440, 128], [1540, 120], [1590, 146], [1480, 162]], 'r4', 3)} f={C.slateL} />
      <P d={dry(300, 82, 620, 58, 30, 'rs1', 0.4, 5) + dry(980, 48, 1200, 66, 26, 'rs2', 0.4, 5)} f="#8aa3a8" o={0.75} />
      <P d={flat([[420, 120], [560, 98], [620, 140], [560, 210], [440, 200]], 'r5', 4) + flat([[1050, 104], [1210, 110], [1260, 190], [1120, 210]], 'r6', 4) + flat([[180, 150], [300, 130], [330, 210], [200, 230]], 'r7', 4)} f={C.slateD} o={0.75} />
      <P d={rock.spots} f={C.washD} o={0.85} />
      <P d={rock.weed} f="#6f7440" />
      {/* a pool the tide has left, with the sky in it */}
      <g className={s.pool}>
        <P d={flat([[640, 150], [760, 134], [930, 138], [1010, 160], [960, 186], [780, 194], [660, 180]], 'pool', 3)} />
      </g>
      <P d={dry(700, 160, 920, 158, 14, 'plg', 0.4, 4)} f={C.wash} o={0.6} />
      <P d={flat([[884, 176], [892, 166], [900, 174], [912, 172], [904, 181], [910, 192], [898, 187], [888, 194], [889, 183], [878, 180]], 'star', 0.6)} f={C.red} />
      {/* the edge of the sea */}
      <g className={s.shore}>
        <P d={flat([[-20, 236], [200, 250], [420, 232], [640, 244], [860, 230], [1080, 246], [1300, 232], [1620, 240], [1620, 340], [-20, 340]], 'shore', 4)} />
      </g>
      <P d={dry(-20, 246, 520, 246, 9, 'fo1', 0.35, 3) + dry(480, 242, 1000, 240, 9, 'fo2', 0.35, 3) + dry(960, 246, 1620, 244, 9, 'fo3', 0.35, 3)} f={C.wash} o={0.9} />
      <P d={dry(120, 276, 700, 278, 12, 'fo4', 0.45, 4) + dry(820, 288, 1500, 286, 14, 'fo5', 0.45, 4)} className={s.foam} />
    </svg>
  )
}

const FACE = {
  shade: [dry(14, -60, 14, 860, 60, 'fa', 0.1, 4), dry(66, -60, 66, 860, 70, 'fb', 0.6, 4), dry(140, -60, 140, 860, 100, 'fc', 0.9, 4)].join(''),
  far: [dry(986, -60, 986, 860, 60, 'fd', 0.1, 4), dry(930, -60, 930, 860, 80, 'fe', 0.6, 4), dry(830, -60, 830, 860, 150, 'ff', 0.9, 4)].join(''),
  courses: [120, 260, 400, 540, 680].map((y, i) => dry(i % 2 ? 60 : 180, y, i % 2 ? 700 : 960, y + 4, 3, `fg${i}`, 0.5, 1.6)).join(''),
}

export function Foot({ m, onClimb, notes, first }) {
  const letters = [...m.name].length
  const lines = letters < 17 ? 2 : letters < 31 ? 3 : 4
  return (
    <div className={s.footing}>
      <div className={s.face_} aria-hidden="true">
        <svg className={s.fill} viewBox="0 0 1000 800" preserveAspectRatio="none">
          <rect width="1000" height="800" fill={C.wash} />
          <P d={FACE.shade} f={C.washD} o={0.8} />
          <P d={FACE.far} f="#cfc8b6" o={0.8} />
          <P d={FACE.courses} f={C.washDD} o={0.55} />
        </svg>
      </div>
      <Rocks />
      <div className={s.front} data-full={letters > 30 || m.slate.length > 100 ? '' : undefined} data-bare={m.slate ? undefined : ''}>
        <div className={s.door}>
          <Door />
        </div>
        <Bracket />
        <div className={s.plate}>
          <i /><i /><i /><i />
          <h1 dir="auto" style={{ '--fit': `${fit(m.name, { w: 86, lines, max: 18, min: 6 })}cqi`, '--most': [0.135, 0.09, 0.062][lines - 2] }}>
            {m.name}
          </h1>
          {m.label && <p dir="auto">{m.label}</p>}
          {m.where && <p dir="auto" className={s.where}>{m.where}</p>}
        </div>
        {m.slate && (
          <div className={s.slate}>
            <svg viewBox="0 0 200 40" aria-hidden="true" preserveAspectRatio="none">
              <path d="M20 40L100 3L180 40" fill="none" stroke={C.tanDD} strokeWidth="2.500" vectorEffect="non-scaling-stroke" />
              <circle cx="100" cy="4" r="3" fill={C.slateD} />
            </svg>
            <blockquote dir="auto">
              {m.slate}
            </blockquote>
          </div>
        )}
        <div className={s.sign}>
          <a href={`#${first}`} onClick={onClimb}>
            Climb the stair
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3L21 13H15.500V21H8.500V13H3Z" fill="currentColor" />
            </svg>
          </a>
          {notes && (
            <p>
              <span className={s.forKeys}>or press the up arrow</span>
              <span className={s.forTouch}>or swipe up</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
