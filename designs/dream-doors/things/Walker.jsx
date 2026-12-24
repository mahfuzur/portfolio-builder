import css from '../dream.module.css'

export function Walker() {
  return (
    <svg viewBox="0 0 40 80" className={css.fill}>
      <g data-leg="" style={{ transformOrigin: '20px 48px' }}>
        <path d="M16.500 46H21L20.500 74L24.500 77H16.500Z" fill="#141336" />
      </g>
      <g data-leg="" style={{ transformOrigin: '20px 48px' }}>
        <path d="M19 46H24L23 74L27 77H19Z" fill="#232250" />
      </g>
      <path d="M13.500 24C16 20 24 20 26.500 24L29.500 58C24 61 16 61 10.500 58Z" fill="url(#dd-coat)" />
      <circle cx="20" cy="12.500" r="7.400" fill="#2a2857" />
      <path d="M13.500 20.500C17 24 23 24 26.500 20.500L27 25C22 28 18 28 13 25Z" fill="var(--red)" />
      <path data-scarf="" d="M14 23C7 23 4 28 -5 26C-1 29 -2 31 -4 33C4 33 9 30 15 27Z" fill="var(--red)" />
    </svg>
  )
}
