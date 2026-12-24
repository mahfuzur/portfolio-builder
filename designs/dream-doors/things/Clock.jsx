import css from '../dream.module.css'

export function Clock() {
  return (
    <svg viewBox="-100 -100 200 200" className={css.fill}>
      <circle r="150" fill="url(#dd-glow)" />
      <circle r="95" fill="url(#dd-face)" stroke="url(#dd-rim)" strokeWidth="6" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} y1={i % 5 ? -84 : -86} y2={i % 5 ? -80 : i % 15 ? -72 : -66} stroke="#17163a" strokeWidth={i % 5 ? 0.9 : i % 15 ? 2 : 4} transform={`rotate(${i * 6})`} />
      ))}
      <g data-hour="" transform="rotate(300)">
        <path d="M-1.6 14L-4.5 -30C-9 -36 -8 -42 0 -52C8 -42 9 -36 4.5 -30L1.6 14Z" fill="#17163a" />
      </g>
      <g data-min="" transform="rotate(48)">
        <path d="M-1.4 18L-3 -56C-6 -61 -4 -66 0 -80C4 -66 6 -61 3 -56L1.4 18Z" fill="#17163a" />
      </g>
      <g data-sec="" transform="rotate(200)">
        <path d="M-1 24H1L0.6 -82H-0.6Z" fill="var(--red)" />
        <circle cy="24" r="4.5" fill="var(--red)" />
      </g>
      <circle r="4.5" fill="var(--red)" />
    </svg>
  )
}

const turn = (a, b) => ((((b - a) % 360) + 540) % 360) - 180

// The hands trail after the pointer; left alone they drift back to the visitor's own time.
export function runClock(box) {
  const hands = ['hour', 'min', 'sec'].map((n) => box.querySelector(`[data-${n}]`))
  const a = [300, 48, 200]
  let face = { x: 0, y: 0 }
  return {
    resize() {
      face = { x: box.offsetLeft + box.offsetWidth / 2, y: box.offsetTop + box.offsetHeight / 2 }
    },
    tick({ X, Y, idle, dt, still, touch }) {
      const now = new Date()
      const mi = now.getMinutes(), se = now.getSeconds() + now.getMilliseconds() / 1000
      const follow = !still && idle < (touch ? 1.4 : 2.2) && X > -1e3
      const p = (Math.atan2(Y - face.y, X - face.x) * 180) / Math.PI + 90
      const goal = follow ? [p - 40, p, p + 18] : [now.getHours() * 30 + mi / 2, mi * 6 + se / 10, se * 6]
      const rate = follow ? [1.1, 2.6, 4.5] : [1.6, 1.6, 4]
      a.forEach((v, i) => {
        a[i] = still ? goal[i] : v + turn(v, goal[i]) * (1 - Math.exp(-rate[i] * dt))
        hands[i].setAttribute('transform', `rotate(${a[i].toFixed(2)})`)
      })
    },
  }
}
