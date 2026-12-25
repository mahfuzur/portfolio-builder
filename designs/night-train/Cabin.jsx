// The compartment: what lies on the table, and what the glass gives back of the reading light.
import s from './night-train.module.css'

export const Tea = () => (
  <svg className={s.tea} viewBox="0 0 120 150" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="nt-tumbler">
        <path d="M27 18h66l-6 116q-1 6-8 6H41q-7 0-8-6z" />
      </clipPath>
      <linearGradient id="nt-brew" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7a3512" />
        <stop offset="0.35" stopColor="#c56a22" />
        <stop offset="0.7" stopColor="#a34d17" />
        <stop offset="1" stopColor="#6b2d10" />
      </linearGradient>
      <linearGradient id="nt-metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5d4a35" />
        <stop offset="0.28" stopColor="#d9b98a" />
        <stop offset="0.5" stopColor="#8a6b46" />
        <stop offset="0.82" stopColor="#b8925f" />
        <stop offset="1" stopColor="#4a3826" />
      </linearGradient>
    </defs>
    <ellipse cx="62" cy="143" rx="52" ry="6" fill="#0a0605" opacity=".5" />
    <path d="M91 70c30-8 34 44-3 44" fill="none" stroke="url(#nt-metal)" strokeWidth="6" />
    <g clipPath="url(#nt-tumbler)">
      <path d="M20 10h80v140H20z" fill="#dfe6f5" opacity=".12" />
      <g className={s.level}>
        <path d="M-20 44h160v130H-20z" fill="url(#nt-brew)" />
        <path d="M-20 44h160v3.4H-20z" fill="#eaa765" />
      </g>
    </g>
    <path d="M80 4L66 92" stroke="#c9c3b8" strokeWidth="3" strokeLinecap="round" opacity=".85" />
    <path d="M27 18h66l-6 116q-1 6-8 6H41q-7 0-8-6z" fill="none" stroke="#e9eefb" strokeOpacity=".45" strokeWidth="1.6" />
    <path d="M34 26l3 44" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
    {/* the holder, pierced with a row of plain rings */}
    <path fillRule="evenodd" d="M29.6 72h60.8l-3.4 63q-.6 6-8 6H41q-7.4 0-8-6zM42 98a7 7 0 1 0 .01 0zM60 98a7 7 0 1 0 .01 0zM78 98a7 7 0 1 0 .01 0z" fill="url(#nt-metal)" />
    <path d="M29 72h62v4H29zM32 126h56v3H32z" fill="#e6cda3" opacity=".7" />
  </svg>
)

// The lamp over the berth, faint in the pane.
export const Reflection = () => (
  <svg className={s.reflection} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="nt-back">
        <stop offset="0" stopColor="var(--lamp)" stopOpacity=".5" />
        <stop offset="1" stopColor="var(--lamp)" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="100" cy="96" r="96" fill="url(#nt-back)" />
    <path d="M78 62h44l18 42H60z" fill="var(--lamp)" opacity=".5" />
    <path d="M98 40h4v22h-4zM98 104h4v30q0 10 10 10h40v-4h-38q-8 0-8-8v-28z" fill="var(--lamp)" opacity=".3" />
  </svg>
)

export function Ticket({ ticket, live }) {
  const alone = !ticket.line && !ticket.label && !ticket.place && ticket.name.length < 20
  const size = alone ? 'alone' : ticket.name.length > 26 ? 'long' : ticket.name.length > 17 ? 'mid' : undefined
  return (
    <header className={s.ticket} data-ticket="">
      <div className={s.paper}>
        <p className={s.stub} aria-hidden="true">
          <span>Night train</span> <span>Sleeper</span>
        </p>
        <div className={s.made}>
          <h1 data-size={size}>{ticket.name}</h1>
          {(ticket.label || ticket.place) && (
            <p className={s.fare}>
              {ticket.label && <span>{ticket.label}</span>}
              {ticket.place && <span>{ticket.place}</span>}
            </p>
          )}
          {ticket.line && <p className={s.route}>{ticket.line}</p>}
        </div>
      </div>
      {live && <i className={s.punch} aria-hidden="true" />}
    </header>
  )
}
