// The twelve signs a shield can carry, drawn on a square of 100. Gold with a darker side, and lines in the field's colour.

const petals = (n, a, b, turn = 0) =>
  'M' +
  Array.from({ length: n * 2 }, (_, i) => {
    const t = (i * Math.PI) / n - Math.PI / 2 + turn
    const r = i % 2 ? b : a
    return `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`
  }).join('L') +
  'Z'
const facets = Array.from({ length: 8 }, (_, i) => {
  const t = (i * Math.PI) / 4 - Math.PI / 2
  const u = t + Math.PI / 8
  return `M50 50L${(50 + 45 * Math.cos(t)).toFixed(1)} ${(50 + 45 * Math.sin(t)).toFixed(1)}L${(50 + 19 * Math.cos(u)).toFixed(1)} ${(50 + 19 * Math.sin(u)).toFixed(1)}Z`
}).join('')
const spokes = Array.from({ length: 8 }, (_, i) => {
  const t = (i * Math.PI) / 4
  return `M${(50 + 8 * Math.cos(t)).toFixed(1)} ${(50 + 8 * Math.sin(t)).toFixed(1)}L${(50 + 36 * Math.cos(t)).toFixed(1)} ${(50 + 36 * Math.sin(t)).toFixed(1)}`
}).join('')

// gold: filled in gold; dim: the shaded side; cut: strokes in the colour of the field; rod: thick strokes in gold
const DRAWN = {
  star: { gold: petals(8, 45, 19), dim: facets },
  tree: {
    rod: ['M50 94C48 78 52 70 50 48M50 72C44 62 36 60 30 52M50 66C57 58 63 56 70 48', 6],
    gold: 'M50 5C61 5 67 12 67 19C79 18 88 27 86 38C95 45 90 61 77 60C72 68 58 68 52 61C46 69 31 69 26 60C12 62 6 47 14 38C11 27 21 17 33 19C34 11 40 5 50 5ZM32 95C38 86 44 88 50 88C56 88 62 86 68 95Z',
    cut: 'M30 32q5-7 11-3M46 18q6-5 10 0M58 30q7-6 12 0M22 47q6-6 11 0M42 42q7-6 13 0M66 46q6-5 11 0M52 54q5-4 9 0M34 55q4-4 8 0',
  },
  key: {
    gold: 'M50 4A10 10 0 0 1 59.500 11A12 12 0 0 1 67 31A12 12 0 0 1 55 42V94H45V42A12 12 0 0 1 33 31A12 12 0 0 1 40.500 11A10 10 0 0 1 50 4ZM55 62H72V69H66V74H72V90H55V83H64V78H55Z',
    hole: 'M50 12a5 5 0 1 0 .1 0ZM42 23a5.500 5.500 0 1 0 .1 0ZM58 23a5.500 5.500 0 1 0 .1 0Z',
    cut: 'M45 47H55M45 52H55',
  },
  wave: {
    gold: 'M4 27Q15 10 27 24T50 24T73 24T96 21V35Q85 47 73 36T50 36T27 36T4 41ZM4 53Q15 36 27 50T50 50T73 50T96 47V61Q85 73 73 62T50 62T27 62T4 67ZM4 79Q15 62 27 76T50 76T73 76T96 73V87Q85 99 73 88T50 88T27 88T4 93Z',
    cut: 'M9 29q8-7 15 0M32 29q8-6 14 1M55 29q8-6 14 1M78 29q7-5 13-1M9 55q8-7 15 0M32 55q8-6 14 1M55 55q8-6 14 1M78 55q7-5 13-1M9 81q8-7 15 0M32 81q8-6 14 1M55 81q8-6 14 1M78 81q7-5 13-1',
  },
  book: {
    gold: 'M50 24C38 14 20 13 6 18V80C20 75 38 77 50 87C62 77 80 75 94 80V18C80 13 62 14 50 24Z',
    dim: 'M50 24C62 14 80 13 94 18V80C80 75 62 77 50 87Z',
    cut: 'M50 26V85M15 30C24 28 34 30 42 35M15 42C24 40 34 42 42 47M15 54C24 52 34 54 42 59M15 66C24 64 34 66 42 71M85 30C76 28 66 30 58 35M85 42C76 40 66 42 58 47M85 54C76 52 66 54 58 59M85 66C76 64 66 66 58 71',
  },
  sheaf: {
    rod: ['M50 52V14M46 54C44 40 38 30 32 22M54 54C56 40 62 30 68 22M42 56C38 46 28 38 18 35M58 56C62 46 72 38 82 35', 3.4],
    gold: 'M34 94C44 80 44 68 40 54H60C56 68 56 80 66 94ZM50 3C56 10 56 18 50 25C44 18 44 10 50 3ZM27 11C35 14 38 21 36 29C28 27 25 19 27 11ZM73 11C65 14 62 21 64 29C72 27 75 19 73 11ZM9 29C17 28 23 33 25 41C16 43 10 37 9 29ZM91 29C83 28 77 33 75 41C84 43 90 37 91 29ZM39 58h22v9h-22z',
    cut: 'M39 60H61M39 66H61M50 72V93M44 74L39 92M56 74L61 92M50 8V21M30 15l4 10M70 15l-4 10M14 32l8 6M86 32l-8 6',
  },
  tower: {
    gold: 'M24 94V44H18V20H28V28H36V20H45V28H55V20H64V28H72V20H82V44H76V94Z',
    dim: 'M58 44H76V94H58Z',
    cut: 'M18 44H82M30 56h9M46 52h9M62 58h9M28 70h8M64 72h8M30 84h7M64 86h7',
    hole: 'M42 94V72Q42 62 50 62Q58 62 58 72V94ZM47 33h6v8h-6z',
  },
  quill: {
    rod: ['M14 95C22 80 34 62 50 45', 4],
    gold: 'M93 4C84 5 74 8 66 13L64 19L58 18C50 25 44 32 40 40L43 46L36 47C33 55 31 63 31 72C40 71 48 68 55 63L54 56L61 59C68 53 74 46 78 39L74 34L82 32C88 23 92 14 93 4Z',
    dim: 'M93 4C92 14 88 23 82 32L74 34L78 39C74 46 68 53 61 59L54 56L55 63C48 68 40 71 31 72C48 46 66 24 93 4Z',
    cut: 'M32 71C46 47 64 26 88 9M42 56L41 48M51 44L51 32M61 33L62 22M50 49L61 47M60 38L73 34M70 28L83 24',
  },
  hammer: {
    gold: 'M44 36H56V92Q50 98 44 92ZM16 12H70Q84 12 90 26V36H16Z',
    dim: 'M50 36H56V92Q53 95 50 95ZM16 26H90V36H16Z',
    cut: 'M28 12V36M64 12V36M44 50H56M44 78H56M44 84H56',
  },
  lantern: {
    rod: ['M50 4a7 7 0 1 0 .1 0M30 38V80M70 38V80', 4],
    gold: 'M50 16L74 34V40H26V34ZM24 80H76V90H24ZM50 44C60 56 62 62 58 70C55 76 45 76 42 70C38 62 44 56 50 44Z',
    dim: 'M50 16L74 34V40H50ZM50 80H76V90H50Z',
    cut: 'M50 58C54 64 54 68 50 71C46 68 46 64 50 58',
  },
  wheel: { rod: [spokes, 5.4], ring: true, gold: 'M50 40a10 10 0 1 0 .1 0Z', cut: 'M50 46a4 4 0 1 0 .1 0Z' },
  mountain: {
    gold: 'M2 88L34 30L50 58L64 38L98 88ZM74 6a10 10 0 1 0 .1 0Z',
    dim: 'M34 30L50 58L42 66L54 88H66L52 62L64 38L98 88H34L42 60Z',
    cut: 'M24 48L30 44L34 50L40 43L43 46M55 51L60 49L64 53L70 47M12 82H40M60 82H88',
  },
}

export default function Charge({ sign, x = 0, y = 0, size = 100 }) {
  const c = DRAWN[sign]
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {c.ring && (
        <>
          <circle cx="50" cy="50" r="40" stroke="var(--gold)" strokeWidth="10" />
          <circle cx="50" cy="50" r="40" stroke="var(--cut)" strokeWidth="1.6" strokeDasharray="1 14.7" />
          <circle cx="50" cy="50" r="40" stroke="var(--pale)" strokeWidth="1.4" opacity=".7" />
        </>
      )}
      {c.rod && <path d={c.rod[0]} stroke="var(--gold)" strokeWidth={c.rod[1]} />}
      <path d={c.gold} fill="var(--gold)" />
      {c.dim && <path d={c.dim} fill="var(--dim)" opacity=".62" />}
      {c.hole && <path d={c.hole} fill="var(--cut)" />}
      {c.cut && <path d={c.cut} stroke="var(--cut)" strokeWidth="2.2" />}
      <path d={c.gold} stroke="var(--pale)" strokeWidth="1.3" />
    </svg>
  )
}
