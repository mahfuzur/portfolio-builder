// Line drawings of what lies round the blotter. The same for everyone, and all decoration.
import s from './letterhead.module.css'

export const Clip = ({ className }) => (
  <svg className={className} viewBox="0 0 26 66" width="26" height="66" aria-hidden="true">
    <path d="M7 20v30a6.5 6.5 0 0 0 13 0V14a9 9 0 0 0-18 0v38" transform="translate(2 0)" fill="none" stroke="#1d130b" strokeOpacity=".45" strokeWidth="4.4" strokeLinecap="round" />
    <path d="M7 20v30a6.5 6.5 0 0 0 13 0V14a9 9 0 0 0-18 0v38" transform="translate(1.5 -.5)" fill="none" stroke="#c9c3b2" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
)

const Pen = ({ y, body, cap }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M34 0h150q9 0 9 8t-9 8H34L14 10.5V5.5z" fill={body} />
    <path d="M34 0v16M14 5.5L3 8l11 2.5" fill={cap} />
    <path d="M126 0v16M132 0v16" />
    <path d="M188 3h-46" strokeWidth="2.6" stroke={cap} />
  </g>
)

function PenTray() {
  return (
    <svg className={s.penTray} viewBox="-4 -4 268 96" width="268" height="96">
      <rect x="0" y="0" width="260" height="88" rx="14" fill="#432917" />
      <rect x="8" y="8" width="244" height="72" rx="9" fill="#2f1c0f" />
      <path d="M14 44h232" strokeOpacity=".7" />
      <g transform="translate(28 18)">
        <Pen y={0} body="#2f4a3c" cap="#c9a45c" />
      </g>
      {/* a pencil */}
      <g transform="translate(24 54)">
        <path d="M26 0h156v15H26L4 7.5z" fill="#d9b98a" />
        <path d="M26 0h150v15H26q4-3.7 0-7.5q4-3.7 0-7.5z" fill="#b3372e" />
        <path d="M26 7.5h150" strokeOpacity=".5" />
        <path d="M176 0h12v15h-12zM188 0h9q5 0 5 7.5t-5 7.5h-9z" fill="#c9a45c" />
        <path d="M10 5.5L4 7.5l6 2z" fill="#1d130b" />
      </g>
    </svg>
  )
}

function StampPad() {
  return (
    <svg className={s.stampPad} viewBox="-4 -4 172 128" width="172" height="128">
      <path d="M6 0h152q6 0 6 6v26H0V6q0-6 6-6z" fill="#8f8a7b" />
      <path d="M14 8h136v16H14z" fill="#a8a291" />
      <path d="M0 32h164v82q0 6-6 6H6q-6 0-6-6z" fill="#a8a291" />
      <rect x="12" y="42" width="140" height="66" rx="3" fill="var(--stamp)" />
      <path d="M20 52h40M20 60h22M106 98h38M122 90h22" stroke="#fff" strokeOpacity=".22" />
      <path d="M34 32v-6h14v6M116 32v-6h14v6" fill="#8f8a7b" />
    </svg>
  )
}

function RubberStamp() {
  return (
    <svg className={s.rubber} viewBox="-4 -4 128 72" width="128" height="72">
      <rect x="0" y="6" width="120" height="52" rx="4" fill="#8a5a33" />
      <path d="M8 16h104M8 26h22M90 26h22M8 38h20M92 38h20M8 48h104" strokeOpacity=".35" />
      <circle cx="60" cy="32" r="25" fill="#3a2314" />
      <circle cx="60" cy="32" r="17" fill="#4b2e1b" />
      <path d="M50 24a13 13 0 0 1 9-5" stroke="#f4ecd8" strokeOpacity=".55" strokeWidth="2.6" />
    </svg>
  )
}

export default function Tools() {
  return (
    <div className={s.tools} aria-hidden="true">
      <PenTray />
      <RubberStamp />
      <StampPad />
      <Clip className={`${s.loose} ${s.loose1}`} />
      <Clip className={`${s.loose} ${s.loose2}`} />
      <Clip className={`${s.loose} ${s.loose3}`} />
    </div>
  )
}
