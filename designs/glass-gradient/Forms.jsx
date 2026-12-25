import s from './glass.module.css'

// The large rounded forms that hang behind the glass, a little out of focus.
// Each is its own small drawing, blurred once and then only moved, which is cheap.
const Soft = ({ id, by }) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation={by} />
  </filter>
)

export default function Forms() {
  return (
    <div className={s.forms} aria-hidden="true">
      <svg className={`${s.form} ${s.ring}`} viewBox="0 0 700 700">
        <defs>
          <Soft id="gg-soft-ring" by="7" />
          <linearGradient id="gg-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--lilac-light)" />
            <stop offset=".5" stopColor="var(--lilac)" />
            <stop offset="1" stopColor="var(--lilac-deep)" />
          </linearGradient>
          <radialGradient id="gg-ring-round" cx=".5" cy=".5" r=".5">
            <stop offset=".56" stopColor="var(--lilac-deep)" stopOpacity=".75" />
            <stop offset=".72" stopColor="#fff" stopOpacity=".55" />
            <stop offset=".84" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="var(--lilac-deep)" stopOpacity=".7" />
          </radialGradient>
        </defs>
        <g filter="url(#gg-soft-ring)" fill="none" strokeWidth="130">
          <circle cx="350" cy="350" r="235" stroke="url(#gg-ring)" />
          <path d="M350 50a300 300 0 1 0 .1 0Zm0 130a170 170 0 1 1-.1 0Z" fill="url(#gg-ring-round)" stroke="none" />
        </g>
      </svg>
      <svg className={`${s.form} ${s.pill}`} viewBox="0 0 800 380">
        <defs>
          <Soft id="gg-soft-pill" by="9" />
          <linearGradient id="gg-pill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-light)" />
            <stop offset=".45" stopColor="var(--sky)" />
            <stop offset="1" stopColor="var(--sky-deep)" />
          </linearGradient>
          <radialGradient id="gg-pill-end" cx=".2" cy=".28" r=".42">
            <stop offset="0" stopColor="#fff" stopOpacity=".85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g filter="url(#gg-soft-pill)">
          <rect x="50" y="60" width="700" height="260" rx="130" fill="url(#gg-pill)" />
          <rect x="50" y="60" width="700" height="260" rx="130" fill="url(#gg-pill-end)" />
        </g>
      </svg>
      <svg className={`${s.form} ${s.sphere}`} viewBox="0 0 600 600">
        <defs>
          <Soft id="gg-soft-sphere" by="6" />
          <radialGradient id="gg-sphere" cx=".36" cy=".3" r=".75">
            <stop offset="0" stopColor="var(--peach-light)" />
            <stop offset=".4" stopColor="var(--peach)" />
            <stop offset=".85" stopColor="var(--peach-deep)" />
            <stop offset="1" stopColor="var(--peach)" />
          </radialGradient>
        </defs>
        <circle cx="300" cy="300" r="255" fill="url(#gg-sphere)" filter="url(#gg-soft-sphere)" />
      </svg>
      <svg className={`${s.form} ${s.bead}`} viewBox="0 0 300 300">
        <defs>
          <Soft id="gg-soft-bead" by="9" />
          <radialGradient id="gg-bead" cx=".36" cy=".3" r=".75">
            <stop offset="0" stopColor="var(--lilac-light)" />
            <stop offset=".45" stopColor="var(--lilac)" />
            <stop offset="1" stopColor="var(--lilac-deep)" />
          </radialGradient>
        </defs>
        <circle cx="150" cy="150" r="110" fill="url(#gg-bead)" filter="url(#gg-soft-bead)" />
      </svg>
    </div>
  )
}
