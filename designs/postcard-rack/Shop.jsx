// What stands around the rack: the shop's painted wall, its awning, a pinwheel bucket, and the sea past the corner.
import { memo } from 'react'
import s from './rack.module.css'

function Pinwheel({ x, y, r, a, b, lean }) {
  return (
    <g>
      <path d={`M${x} ${y}L${x + lean} 236`} stroke="#b97f4c" strokeWidth="4" strokeLinecap="round" />
      {[0, 90, 180, 270].map((d) => (
        <g key={d} transform={`translate(${x} ${y}) rotate(${d + lean})`}>
          <path d={`M0 0V${-r}L${r * 0.72} ${-r * 0.72}z`} fill={d % 180 ? b : a} />
          <path d={`M0 0L${r * 0.72} ${-r * 0.72}L${r * 0.5} ${-r * 0.14}z`} fill="#2d3436" opacity=".22" />
        </g>
      ))}
      <circle cx={x} cy={y} r="4.500" fill="#fbf7ec" stroke="#2d3436" strokeWidth="1.500" />
    </g>
  )
}

function Shop() {
  return (
    <div className={s.shop} aria-hidden="true">
      <div className={s.boards} />
      <svg className={s.view} viewBox="0 0 320 900" preserveAspectRatio="xMinYMax slice">
        <rect width="320" height="900" fill="#bfe0df" />
        <rect y="330" width="320" height="230" fill="#dcece0" />
        <circle cx="196" cy="372" r="42" fill="var(--sun)" />
        <path d="M60 210q26 -34 60 -16q18 -34 58 -14q40 -8 46 30z" fill="#fbf7ec" />
        <path d="M150 268q18 -22 42 -10q24 -18 44 10z" fill="#fbf7ec" opacity=".8" />
        <path d="M0 548C70 516 130 520 190 534C240 544 290 540 320 530V600H0z" fill="#8fb8a6" />
        <rect y="556" width="320" height="250" fill="var(--sea)" />
        <rect y="556" width="320" height="10" fill="#23627f" />
        {[580, 594, 608, 622, 636].map((y, i) => (
          <rect key={y} x={164 + i * 6} y={y} width={64 - i * 12} height="4" rx="2" fill="var(--sun)" opacity=".85" />
        ))}
        {[[60, 612, 44], [250, 640, 40], [110, 668, 60], [210, 700, 50], [70, 726, 36], [150, 640, 26]].map(([x, y, w]) => (
          <rect key={x + y} x={x} y={y} width={w} height="4" rx="2" fill="#fbf7ec" opacity=".45" />
        ))}
        <g transform="translate(104 640)">
          <path d="M6 -118C38 -84 52 -48 54 -14H6z" fill="#fbf7ec" />
          <path d="M-4 -104C-24 -68 -36 -40 -38 -14H-4z" fill="var(--red)" />
          <path d="M-2 -122h4V0h-4z" fill="#2d3436" />
          <path d="M-52 0H62C56 20 44 26 32 26H-28C-42 24 -48 14 -52 0z" fill="#2d3436" />
          <rect x="-46" y="34" width="96" height="4" rx="2" fill="#2d3436" opacity=".35" />
        </g>
        <path d="M218 470q10 -12 20 0q10 -12 20 0M250 440q7 -8 14 0q7 -8 14 0" fill="none" stroke="#2d3436" strokeWidth="3" strokeLinecap="round" />
        {/* the railing along the front */}
        <rect y="792" width="320" height="108" fill="#d8c9a4" />
        <g fill="#fbf7ec">
          <rect y="716" width="320" height="8" rx="3" />
          <rect y="752" width="320" height="5" />
          {[22, 92, 162, 232, 302].map((x) => (
            <g key={x}>
              <rect x={x} y="708" width="9" height="88" />
              <circle cx={x + 4.500} cy="705" r="8" />
            </g>
          ))}
        </g>
      </svg>
      <div className={s.corner} />
      <div className={s.awning}>
        <i />
      </div>
      <div className={s.pavement} />
      <svg className={s.bucket} viewBox="0 0 240 330">
        <Pinwheel x={62} y={96} r={46} a="var(--red)" b="#fbf7ec" lean={34} />
        <Pinwheel x={178} y={78} r={48} a="var(--sun)" b="var(--sea)" lean={-36} />
        <Pinwheel x={122} y={138} r={42} a="var(--sea)" b="#fbf7ec" lean={0} />
        <ellipse cx="124" cy="318" rx="78" ry="9" fill="#2d3436" opacity=".22" />
        <path d="M58 216H182L168 316H72z" fill="var(--red)" />
        <path d="M58 216H182L179 238H61z" fill="#2d3436" opacity=".16" />
        <path d="M66 262H174L171 284H69z" fill="#fbf7ec" />
        <ellipse cx="120" cy="216" rx="62" ry="9" fill="#2d3436" />
        <path d="M58 218C50 262 190 262 182 218" fill="none" stroke="#2d3436" strokeWidth="3.500" />
      </svg>
    </div>
  )
}
export default memo(Shop)
