import s from './house-menu.module.css'

// The one light in the room: a stub of candle standing behind the head of the card.
export default function Candle({ className }) {
  return (
    <div className={className} aria-hidden="true">
      <span className={s.halo} />
      <svg viewBox="0 0 120 170" width="120" height="170">
        <defs>
          <linearGradient id="hm-wax" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#8d775a" />
            <stop offset=".28" stopColor="#d9c6a2" />
            <stop offset=".55" stopColor="#f1e3c4" />
            <stop offset="1" stopColor="#7d6749" />
          </linearGradient>
          <linearGradient id="hm-lit" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffcf86" stopOpacity=".95" />
            <stop offset=".5" stopColor="#ffb75f" stopOpacity=".25" />
            <stop offset="1" stopColor="#1c1714" stopOpacity=".55" />
          </linearGradient>
          <linearGradient id="hm-flame" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ff9d3c" stopOpacity=".75" />
            <stop offset=".35" stopColor="#ffc56b" />
            <stop offset=".75" stopColor="#ffe9b8" />
            <stop offset="1" stopColor="#8fa6c9" stopOpacity=".5" />
          </linearGradient>
        </defs>
        <path d="M41 97c0-4 8-7 19-7s19 3 19 7v80H41z" fill="url(#hm-wax)" />
        <path d="M41 97c0-4 8-7 19-7s19 3 19 7v80H41z" fill="url(#hm-lit)" />
        <ellipse cx="60" cy="97" rx="18.5" ry="6" fill="#ffe2ab" />
        <ellipse cx="60" cy="98" rx="12" ry="3.6" fill="#ffc777" />
        <path d="M46 99c-1 9 .5 17-1.5 24-1 4 5 4 5.5 0 .6-6-.4-14 1-22zM73 100c.6 5 0 9 1 13 .7 2.8 3.8 2.2 3.8-.6 0-5-.6-9-.3-14z" fill="#f6e6c3" opacity=".85" />
        <path d="M60 98c.6-5-.8-8 .6-13" stroke="#2a1a10" strokeWidth="2" strokeLinecap="round" fill="none" />
        <g className={s.flame}>
          <path className={s.tongue} d="M60 26c3 14 14 24 13.5 42C73 80 67 89 60 89s-13-9-13.5-21C46 50 57 40 60 26z" fill="url(#hm-flame)" />
          <path className={s.heart} d="M60 50c2 9 7.5 14 7.3 24C67 82 64 87 60 87s-7-5-7.3-13C52.5 64 58 59 60 50z" fill="#fff8e2" />
        </g>
      </svg>
    </div>
  )
}
