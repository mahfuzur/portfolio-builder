// Small marker strokes. Each is one or two open lines, drawn once by hand.
const Stroke = ({ box, d, className, width = 3.2, stretch }) => (
  <svg className={className} viewBox={box} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" preserveAspectRatio={stretch ? 'none' : undefined}>
    {d.map((x, i) => (
      <path key={i} d={x} vectorEffect={stretch ? 'non-scaling-stroke' : undefined} />
    ))}
  </svg>
)

const LINES = ['M2 7C28 3 62 9 98 4', 'M2 5C30 8 58 2 97 6M12 10C36 7 60 10 82 8', 'M3 4C24 7 70 2 98 6']
export const Underline = ({ seed = 0, className }) => <Stroke stretch box="0 0 100 12" d={[LINES[seed % LINES.length]]} className={className} width={2.6} />
export const Star = ({ className }) => <Stroke box="0 0 40 40" d={['M20 4C22 12 24 20 30 35C23 29 14 23 4 16C15 17 26 16 37 13C28 20 18 27 9 35C13 25 17 15 20 4Z']} className={className} />
export const Arrow = ({ className, style, flip }) => (
  <svg className={className} style={{ ...style, transform: flip ? 'scaleX(-1)' : undefined }} viewBox="0 0 52 30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 22C12 7 28 4 45 15" />
    <path d="M35 17C39 17 43 16 46 15C45 11 44 8 43 5" />
  </svg>
)
export const Ring = ({ className }) => <Stroke stretch box="0 0 100 40" d={['M54 3C22 1 3 10 3 21C3 34 30 38 54 37C82 36 98 29 97 18C96 7 72 3 44 6']} className={className} width={2.8} />
export const Point = ({ className }) => <Stroke box="0 0 28 16" d={['M2 8C10 7 17 9 25 8', 'M18 2C21 4 23 6 26 8C23 10 20 12 18 14']} className={className} width={2.8} />
