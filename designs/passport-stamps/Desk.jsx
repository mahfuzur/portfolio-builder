// The things on the desk round the booklet: a pen, an ink pad and a hand stamp.
import s from './passport.module.css'

export function InkPad() {
  return (
    <svg className={s.padArt} viewBox="0 0 150 128" aria-hidden="true">
      <defs>
        <linearGradient id="ps-tin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6f7a74" />
          <stop offset="0.5" stopColor="#4c5650" />
          <stop offset="1" stopColor="#39423d" />
        </linearGradient>
        <pattern id="ps-felt" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M0 0H5M0 2.5H5" stroke="#000" strokeOpacity=".16" strokeWidth=".9" />
          <path d="M0 0V5" stroke="#fff" strokeOpacity=".1" strokeWidth=".7" />
        </pattern>
      </defs>
      {/* the lid, folded back */}
      <rect x="6" y="3" width="138" height="42" rx="6" fill="url(#ps-tin)" />
      <rect x="13" y="9" width="124" height="31" rx="3" fill="#2d3531" />
      <path d="M13 12a3 3 0 0 1 3-3h118" fill="none" stroke="#fff" strokeOpacity=".18" />
      <rect x="34" y="42" width="16" height="7" rx="2" fill="#8f9a93" />
      <rect x="100" y="42" width="16" height="7" rx="2" fill="#8f9a93" />
      {/* the tray and its felt */}
      <rect x="4" y="47" width="142" height="78" rx="7" fill="url(#ps-tin)" />
      <rect x="4.7" y="47.7" width="140.6" height="76.6" rx="6.4" fill="none" stroke="#fff" strokeOpacity=".22" />
      <rect x="13" y="56" width="124" height="60" rx="3" fill="#1b1f1d" />
      <rect x="16" y="58" width="118" height="56" rx="3" className={s.felt} />
      <rect x="16" y="58" width="118" height="56" rx="3" fill="url(#ps-felt)" />
      <ellipse cx="72" cy="84" rx="38" ry="17" fill="#000" opacity=".16" />
      <path d="M22 63h52" stroke="#fff" strokeOpacity=".3" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function HandStamp({ className }) {
  return (
    <svg className={className} viewBox="0 0 96 138" aria-hidden="true">
      <defs>
        <linearGradient id="ps-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5d3018" />
          <stop offset="0.28" stopColor="#b06c3a" />
          <stop offset="0.42" stopColor="#d99b63" />
          <stop offset="0.62" stopColor="#97552a" />
          <stop offset="1" stopColor="#4a2412" />
        </linearGradient>
        <linearGradient id="ps-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7c5f22" />
          <stop offset="0.35" stopColor="#f0d88f" />
          <stop offset="0.6" stopColor="#b8923f" />
          <stop offset="1" stopColor="#6b5019" />
        </linearGradient>
      </defs>
      <path d="M48 2C64 2 71 13 69 26 67 39 58 45 57 58c-1 12 2 20 5 28H34c3-8 6-16 5-28C38 45 29 39 27 26 25 13 32 2 48 2Z" fill="url(#ps-wood)" />
      <path d="M38 9c-6 6-6 15-2 22" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
      <rect x="31" y="85" width="34" height="9" rx="2" fill="url(#ps-brass)" />
      <path d="M12 96a4 4 0 0 1 4-4h64a4 4 0 0 1 4 4l4 26H8Z" fill="url(#ps-wood)" />
      <path d="M16 94h64" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" />
      <rect x="7" y="121" width="82" height="7" rx="1.5" fill="#2b2320" />
      <rect x="9" y="128" width="78" height="6" rx="1.5" className={s.felt} />
    </svg>
  )
}

export function Pen() {
  return (
    <svg className={s.penArt} viewBox="0 0 34 420" aria-hidden="true">
      <defs>
        <linearGradient id="ps-barrel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0d1a16" />
          <stop offset="0.3" stopColor="#47705f" />
          <stop offset="0.42" stopColor="#7fa595" />
          <stop offset="0.6" stopColor="#254a3e" />
          <stop offset="1" stopColor="#0b1512" />
        </linearGradient>
        <linearGradient id="ps-gilt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#755a20" />
          <stop offset="0.35" stopColor="#f4dfa0" />
          <stop offset="0.7" stopColor="#b18c3c" />
          <stop offset="1" stopColor="#5f4717" />
        </linearGradient>
      </defs>
      <path d="M8 14C8 5 12 2 17 2s9 3 9 12l2 196H6Z" fill="url(#ps-barrel)" />
      <rect x="5.4" y="204" width="23.2" height="8" fill="url(#ps-gilt)" />
      <rect x="5.4" y="215" width="23.2" height="3" fill="url(#ps-gilt)" />
      <path d="M6 218h22l-2 122c0 4-3 6-9 6s-9-2-9-6Z" fill="url(#ps-barrel)" />
      <rect x="9.6" y="340" width="14.8" height="6" rx="1.5" fill="url(#ps-gilt)" />
      <path d="M10 346h14c0 20-3 36-7 58-4-22-7-38-7-58Z" fill="url(#ps-gilt)" />
      <path d="M17 366v36" stroke="#4e3a10" strokeWidth="1" />
      <circle cx="17" cy="365" r="1.8" fill="#4e3a10" />
      <path d="M14 24v104" stroke="url(#ps-gilt)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
