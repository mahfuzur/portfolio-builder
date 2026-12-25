// Every drawing on the board. Each is printed from two plates: a colour plate (`.plate`, which
// sits a little off, as cheap printing does) and a navy line plate (`.key`) on top of it.
import s from './board.module.css'

const Two = ({ box, plate, children, className }) => (
  <svg viewBox={box} className={className} aria-hidden="true">
    <g className={s.plate}>{plate}</g>
    <g className={s.key}>{children}</g>
  </svg>
)

export const Kettle = (p) => (
  <Two
    box="0 0 220 200"
    {...p}
    plate={
      <>
        <path d="M44 172C22 104 56 74 104 74s82 30 60 98Z" fill="var(--coral)" />
        <path d="M160 116c26-2 20-34 44-38l4 16c-16 6-14 42-46 46Z" fill="var(--coral)" />
      </>
    }
  >
    <path d="M44 172C22 104 56 74 104 74s82 30 60 98Z" />
    <path d="M160 116c26-2 20-34 44-38l4 16c-16 6-14 42-46 46" />
    <path d="M36 172h136M72 78c8-10 56-10 64 0" />
    <circle cx="104" cy="62" r="8" />
    <path d="M58 88C42 14 166 14 150 88" strokeWidth="9" />
    <path d="M60 150c-6-20-2-36 8-46" strokeWidth="4" />
    <path d="M204 60c-8-10 8-16 0-28M186 54c-7-9 7-14 0-24" strokeWidth="4" />
  </Two>
)

export const Bicycle = (p) => (
  <Two
    box="0 0 280 190"
    {...p}
    plate={
      <>
        <circle cx="62" cy="126" r="49" fill="none" stroke="var(--teal)" strokeWidth="13" />
        <circle cx="218" cy="126" r="49" fill="none" stroke="var(--teal)" strokeWidth="13" />
        <path d="M200 40h52l-8 36h-38Z" fill="var(--teal)" />
      </>
    }
  >
    <circle cx="62" cy="126" r="49" />
    <circle cx="218" cy="126" r="49" />
    <path d="M62 126 108 66h84l-60 62ZM132 128 102 48M218 126 186 38" />
    <path d="M84 46h34M186 38c-2-12-14-14-22-10" strokeWidth="8" />
    <path d="M200 40h52l-8 36h-38ZM206 58h42M226 40v36" strokeWidth="4" />
    <circle cx="132" cy="128" r="11" />
    <path d="M132 128l12 22M136 152h18" strokeWidth="5" />
  </Two>
)

export const Lamp = (p) => (
  <Two
    box="0 0 200 220"
    {...p}
    plate={
      <>
        <path d="M112 86 196 190H70Z" fill="var(--mustard)" opacity=".5" />
        <path d="M84 26c36-14 66 12 60 48L82 92C66 66 66 40 84 26Z" fill="var(--mustard)" />
        <path d="M22 200c0-20 60-20 60 0Z" fill="var(--mustard)" />
      </>
    }
  >
    <path d="M84 26c36-14 66 12 60 48L82 92C66 66 66 40 84 26Z" />
    <path d="M102 86c2 16 24 12 24-6" />
    <path d="M22 200c0-20 60-20 60 0ZM10 200h180M52 184 28 118l48-54" />
    <circle cx="28" cy="118" r="7" />
  </Two>
)

export const Umbrella = (p) => (
  <Two
    box="0 0 220 220"
    {...p}
    plate={
      <path d="M14 116C20 56 60 28 110 28s90 28 96 88c-14-14-34-14-48 0-14-14-34-14-48 0-14-14-34-14-48 0-14-14-34-14-48 0Z" fill="var(--coral)" />
    }
  >
    <path d="M14 116C20 56 60 28 110 28s90 28 96 88c-14-14-34-14-48 0-14-14-34-14-48 0-14-14-34-14-48 0-14-14-34-14-48 0Z" />
    <path d="M62 116c0-44 20-76 48-88 28 12 48 44 48 88M110 28V14M110 106v78c0 24-34 24-34 2" />
    <path d="M30 150l-6 14M52 172l-6 14M176 148l-6 14M196 172l-6 14M150 180l-6 14" strokeWidth="4" />
  </Two>
)

export const Plant = (p) => (
  <Two
    box="0 0 180 220"
    {...p}
    plate={
      <>
        <path d="M46 142h88l-12 62H58Z" fill="var(--mustard)" />
        <path d="M90 140C86 96 60 84 24 86c4 32 30 50 66 54ZM90 130c2-46 30-66 68-66 0 38-26 62-68 66ZM88 92C66 74 66 42 88 14c22 28 22 60 0 78Z" fill="var(--teal)" />
      </>
    }
  >
    <path d="M46 142h88l-12 62H58ZM38 142h104" />
    <path d="M90 140C86 96 60 84 24 86c4 32 30 50 66 54ZM90 130c2-46 30-66 68-66 0 38-26 62-68 66ZM88 92C66 74 66 42 88 14c22 28 22 60 0 78ZM90 142V46" />
  </Two>
)

const STAR = 'M0-10 2.9-3.6 9.8-3 4.6 1.6 6.1 8.4 0 4.9-6.1 8.4-4.6 1.6-9.8-3-2.9-3.6Z'
export const starPath = STAR
export const Star = ({ className }) => (
  <svg viewBox="-11 -11 22 22" className={className} aria-hidden="true">
    <path d={STAR} fill="currentColor" />
  </svg>
)

// The three kinds of starred square, and the two ends.
const KIND = {
  study: <path d="M24 14C19 9 11 9 5 11v26c6-2 14-2 19 3 5-5 13-5 19-3V11c-6-2-14-2-19 3Zm0 0v26" />,
  job: <path d="M6 16h36v24H6ZM17 16v-6h14v6M6 26h36M21 26v5h6v-5" />,
  project: <path d="M24 5 42 15v19L24 44 6 34V15ZM6 15l18 10 18-10M24 25v19" />,
  start: <path d="M6 24h32M26 11l13 13-13 13" />,
  home: <path d="M5 24 24 7l19 17M11 20v21h26V20M20 41V29h8v12" />,
}
export const KindIcon = ({ kind, className }) => (
  <svg viewBox="0 0 48 48" className={`${s.line} ${className || ''}`} aria-hidden="true">
    {KIND[kind]}
  </svg>
)

// One tool for each area of skill, in turn. They mark areas apart and say nothing else.
const TOOLS = [
  <path key="0" d="M5 19 16 8l3 3L8 22l-4 1ZM14 10l3 3" />,
  <path key="1" d="M8 13 4 9l4-5 3 3M9 9l12 11-3 3L7 12M17 4a5 5 0 0 0 5 6l-4 3-5-5Z" />,
  <path key="2" d="M12 4a9 9 0 1 0 0 18c3 0 1-4 4-4h3c5-7-1-14-7-14ZM8 10h.1M13 8h.1M7 15h.1" />,
  <path key="3" d="M3 16 16 3l7 7L10 23ZM8 11l3 3M12 7l3 3M5 15l2 2" />,
  <path key="4" d="M8 9a5 5 0 1 0 0 8 5 5 0 0 0 0-8Zm4 4h11v4M18 13v3" />,
  <path key="5" d="M7 3v10a6 6 0 0 0 12 0V3h-4v10a2 2 0 0 1-4 0V3ZM7 7h4M15 7h4" />,
  <path key="6" d="M11 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6" />,
  <path key="7" d="M4 8h10V4h5v8h-5M9 8v14M6 22h6" />,
]
export const ToolIcon = ({ area, className }) => (
  <svg viewBox="0 0 26 26" className={`${s.line} ${className || ''}`} aria-hidden="true">
    {TOOLS[area % TOOLS.length]}
  </svg>
)

// The turned wooden peg, painted navy with a bare wooden ring.
export const Peg = () => (
  <svg viewBox="0 0 100 150" aria-hidden="true">
    {/* a pale rim, so the navy peg shows on a navy square */}
    <g fill="var(--cream)" stroke="var(--cream)" strokeWidth="7" strokeLinejoin="round">
      <path d="M12 134c0-10 14-14 20-22 8-12 8-28 10-42h16c2 14 2 30 10 42 6 8 20 12 20 22 0 14-76 14-76 0ZM33 66c0-8 34-8 34 0s-34 14-34 0Z" />
      <circle cx="50" cy="36" r="27" />
    </g>
    <path d="M12 134c0-10 14-14 20-22 8-12 8-28 10-42h16c2 14 2 30 10 42 6 8 20 12 20 22 0 14-76 14-76 0Z" fill="#2b5164" />
    <path d="M12 134c0-10 14-14 20-22 8-12 8-28 10-42h6c-2 20-4 40-14 50-6 6-8 12-6 20-10-1-16-3-16-6Z" fill="#477286" />
    <path d="M60 70c2 16 2 30 8 42 6 8 20 12 20 22 0 7-18 10.600-38 10.600 22-4 22-14 14-26-8-10-10-30-10-48.600Z" fill="#173240" />
    <path d="M33 66c0-8 34-8 34 0s-34 8-34 0Z" fill="#d9a566" />
    <path d="M33 66c2 5 32 5 34 0v5c-2 6-32 6-34 0Z" fill="#a8763e" />
    <circle cx="50" cy="36" r="27" fill="#2b5164" />
    <path d="M50 63a27 27 0 0 0 20-45c4 20-8 36-34 41a27 27 0 0 0 14 4Z" fill="#173240" />
    <ellipse cx="40" cy="25" rx="9" ry="6" transform="rotate(-38 40 25)" fill="#8fb1bf" />
  </svg>
)

// A flat-woven rug under the board: bands of stepped diamonds, one small tile repeated.
export function rugTile(c) {
  const steps = (x, y, r, fill) =>
    Array.from({ length: r }, (_, i) => {
      const w = (r - Math.abs(i - (r - 1) / 2) * 2) * 12
      return w > 0 ? `<rect x="${x - w / 2}" y="${y + (i - r / 2) * 8}" width="${w}" height="8" fill="${fill}"/>` : ''
    }).join('')
  const row = (y, r, fill, shift = 0) => [0, 1, 2, 3].map((i) => steps(((i + shift) * 240) / 2 - 0, y, r, fill)).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="${c.rug}"/>
<g opacity=".5">${row(80, 9, c.teal)}</g><g opacity=".9">${row(80, 5, c.rug)}</g><g opacity=".5">${row(80, 3, c.mustard)}</g>
<g opacity=".22">${row(80, 5, c.teal, 0.5)}</g>
<g opacity=".34"><rect y="160" width="240" height="8" fill="${c.coral}"/><rect y="312" width="240" height="8" fill="${c.coral}"/></g>
<g opacity=".3"><rect y="176" width="240" height="4" fill="${c.mustard}"/><rect y="300" width="240" height="4" fill="${c.mustard}"/></g>
<g opacity=".42">${row(240, 7, c.coral, 0.5)}</g><g>${row(240, 3, c.rug, 0.5)}</g><g opacity=".3">${row(240, 3, c.teal)}</g>
<g stroke="#000" stroke-opacity=".17">${Array.from({ length: 40 }, (_, i) => `<path d="M0 ${i * 8 + 0.5}h240"/>`).join('')}</g>
<g stroke="#fff" stroke-opacity=".03" stroke-width="2">${Array.from({ length: 40 }, (_, i) => `<path d="M${i * 6 + 2} 0v320"/>`).join('')}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
