import s from './glass.module.css'

// The one icon in the design: an open eye, or a closed lid with three lashes.
export default function Eye() {
  return (
    <svg className={s.eye} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g className={s.eyeOpen}>
        <path d="M2.5 12C5 7.6 8.3 5.5 12 5.5s7 2.1 9.5 6.5c-2.5 4.4-5.8 6.5-9.5 6.5S5 16.4 2.5 12Z" />
        <circle cx="12" cy="12" r="3.1" />
      </g>
      <path className={s.eyeShut} d="M3 10.5c2.4 3.4 5.4 5 9 5s6.6-1.6 9-5M12 15.5v3.3M6.4 14.1l-1.7 2.7M17.6 14.1l1.7 2.7" />
    </svg>
  )
}
