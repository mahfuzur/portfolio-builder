// The two things on the plan that are neither beds nor plants: the watering can and the gate.
import { memo } from 'react'

// The can from straight above. The middle of its rose is at 0 0, so that is where it points.
export const Can = memo(function Can({ className }) {
  const holes = Array.from({ length: 13 }, (_, i) => {
    const r = i ? (i < 5 ? 3 : 6.4) : 0
    const a = i < 5 ? (i * Math.PI) / 2 : ((i - 5) * Math.PI) / 4
    return `M${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}l.1 .1`
  }).join('')
  return (
    <svg className={className} viewBox="-13 -13 115 115" aria-hidden="true" focusable="false">
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* spout, body, water, and the strap you carry it by */}
        <path d="M7 -1C24 14 34 22 50 32L32 50C22 34 14 24 -1 7Z" fill="#e8a52f" stroke="#6b4a16" strokeWidth="1.7" />
        <path d="M10 6C22 18 30 25 40 33" stroke="#ffdc93" strokeWidth="2.2" fill="none" />
        <circle cx="62" cy="62" r="36" fill="#f0b23e" stroke="#6b4a16" strokeWidth="1.9" />
        <path d="M29 72a35 35 0 0 0 35 23M34 80a33 33 0 0 0 22 14M90 82a34 34 0 0 1 -16 13M95 70a34 34 0 0 1 -6 13M40 37a33 33 0 0 1 12 -7" stroke="#b97a1c" strokeWidth="1.9" fill="none" opacity=".8" />
        <circle cx="62" cy="62" r="28.5" fill="#e2a036" stroke="#6b4a16" strokeWidth="1.3" />
        <path d="M41.9 82.1A28.5 28.5 0 0 1 82.1 41.9Z" fill="#4b7580" stroke="#6b4a16" strokeWidth="1.5" />
        <path d="M41 70q1 -20 22 -30M49 66q3 -10 12 -15" stroke="#c4dedd" strokeWidth="1.8" fill="none" />
        <path d="M37 37L88 88" stroke="#6b4a16" strokeWidth="13" />
        <path d="M37 37L88 88" stroke="#f7c765" strokeWidth="9.6" />
        <path d="M40 37.5L87 84.5" stroke="#fff0c9" strokeWidth="1.6" />
        <circle r="10.6" fill="#f7c765" stroke="#6b4a16" strokeWidth="1.7" />
        <path d={holes} stroke="#6b4a16" strokeWidth="1.9" />
      </g>
    </svg>
  )
})

// The gate as a plan draws it: two posts, the leaf standing open and the arc it swings through.
export const Gate = memo(function Gate({ className }) {
  return (
    <svg className={className} viewBox="0 0 96 74" aria-hidden="true" focusable="false">
      <rect x="6" y="0" width="84" height="26" fill="var(--paper)" />
      <path d="M84 13A68 68 0 0 1 30 71" fill="none" stroke="var(--deep)" strokeWidth="1.3" strokeDasharray="4 4" />
      <g stroke="#6d4c2f" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M13.5 18L18.5 17L34 69L29 71Z" fill="#d3a86c" />
        <path d="M17 24l5 -1.6M20 35l5 -1.6M23.5 46l5 -1.6M26.5 57l5 -1.6" fill="none" />
        <rect x="7" y="4" width="16" height="16" rx="1" fill="#c99b5d" />
        <rect x="74" y="4" width="16" height="16" rx="1" fill="#c99b5d" />
        <path d="M11 8l8 8M19 8l-8 8M78 8l8 8M86 8l-8 8" fill="none" strokeWidth="1" />
      </g>
    </svg>
  )
})
