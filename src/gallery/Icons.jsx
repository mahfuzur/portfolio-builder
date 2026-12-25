// The gallery's few small drawings. Each takes the colour of the text around it and says nothing to a screen reader.
const line = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const Mark = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true">
    <rect x="1" y="1" width="9" height="9" rx="2.5" />
    <rect x="12" y="1" width="9" height="9" rx="2.5" opacity="0.32" />
    <rect x="1" y="12" width="9" height="9" rx="2.5" opacity="0.32" />
    <rect x="12" y="12" width="9" height="9" rx="4.5" />
  </svg>
)

export const Sun = () => (
  <svg {...line}>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06" />
  </svg>
)

export const Moon = () => (
  <svg {...line}>
    <path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z" />
  </svg>
)

export const Monitor = () => (
  <svg {...line}>
    <rect x="1.75" y="2.5" width="12.5" height="8.5" rx="1.5" />
    <path d="M5.5 13.5h5M8 11v2.5" />
  </svg>
)

export const Search = () => (
  <svg {...line}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.2 10.2 3.3 3.3" />
  </svg>
)

// larger cards: four tiles
export const Tiles = () => (
  <svg {...line}>
    <rect x="2" y="2" width="5" height="5" rx="1" />
    <rect x="9" y="2" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </svg>
)

// smaller cards: nine tiles
export const Dots = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    {[2, 6.5, 11].flatMap((y) => [2, 6.5, 11].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="3" height="3" rx="0.8" />))}
  </svg>
)

export const Out = () => (
  <svg {...line} width="12" height="12" viewBox="0 0 12 12">
    <path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4" />
  </svg>
)
