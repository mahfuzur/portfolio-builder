// The small ornament stamped on the cover and printed on every title page: petals round a ring,
// as many as the letters of the name decide. Drawn in the current colour.
export default function Rosette({ petals, className }) {
  const at = (deg, r) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`
  }
  const step = 360 / petals
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4">
      {Array.from({ length: petals }, (_, i) => {
        const d = i * step
        return (
          <g key={i}>
            <path d={`M${at(d, 15)} Q${at(d - step * 0.62, 31)} ${at(d, 45)} Q${at(d + step * 0.62, 31)} ${at(d, 15)}Z`} />
            <path d={`M${at(d, 21)} L${at(d, 33)}`} />
            <circle cx={at(d + step / 2, 44).split(' ')[0]} cy={at(d + step / 2, 44).split(' ')[1]} r="1.9" fill="currentColor" stroke="none" />
          </g>
        )
      })}
      <circle cx="50" cy="50" r="10" />
      <circle cx="50" cy="50" r="3.4" fill="currentColor" stroke="none" />
    </svg>
  )
}
