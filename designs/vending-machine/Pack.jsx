import { PAINT } from './model'
import s from './pack.module.css'

const STRIPES = [
  <path key="0" d="M-10 72L72 -10H104L-10 104Z" />,
  <path key="1" d="M12 -5H34V105H12Z" />,
  <path key="2" d="M-5 24H105V46H-5Z" />,
  <path key="3" d="M-5 58C22 58 26 22 52 22S82 40 105 28V54C82 66 78 48 52 48S26 84 -5 84Z" />,
]
const OUTLINE = {
  can: 'M12 3H88Q98 3 98 13V87Q98 97 88 97H12Q2 97 2 87V13Q2 3 12 3Z',
  box: 'M3 1H97Q99 1 99 3V97Q99 99 97 99H3Q1 99 1 97V3Q1 1 3 1Z',
  multi: 'M3 14H97Q99 14 99 16V97Q99 99 97 99H3Q1 99 1 97V16Q1 14 3 14Z',
  packet: 'M2 7L6 1L10 7L14 1L18 7L22 1L26 7L30 1L34 7L38 1L42 7L46 1L50 7L54 1L58 7L62 1L66 7L70 1L74 7L78 1L82 7L86 1L90 7L94 1L98 7Q95 28 97 50T98 93L94 99L90 93L86 99L82 93L78 99L74 93L70 99L66 93L62 99L58 93L54 99L50 93L46 99L42 93L38 99L34 93L30 99L26 93L22 99L18 93L14 99L10 93L6 99L2 93Q5 72 3 50T2 7Z',
  carton: 'M2 99V26L14 9V1H86V9L98 26V99Z',
}

function Art({ kind, stripe, id }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <clipPath id={id}>
        <path d={OUTLINE[kind]} />
      </clipPath>
      {kind === 'multi' && (
        // the tops of the cans inside
        <g className={s.tops}>
          {[4, 28, 52, 76].map((x) => (
            <path key={x} d={`M${x} 18V8Q${x} 3 ${x + 4} 3H${x + 16}Q${x + 20} 3 ${x + 20} 8V18Z`} />
          ))}
        </g>
      )}
      <g clipPath={`url(#${id})`}>
        <path d="M0 0H100V100H0Z" fill="var(--base)" />
        <g fill="var(--stripe)">{STRIPES[stripe]}</g>
        {kind === 'can' && (
          <>
            <path d="M0 0H100V9H0Z" className={s.metal} />
            <path d="M0 91H100V100H0Z" className={s.metal} />
            <path d="M0 9H100V12H0ZM0 88H100V91H0Z" className={s.dark} />
            <path d="M0 0H13V100H0ZM89 0H100V100H89Z" className={s.dark} />
            <path d="M19 12H26V88H19Z" className={s.shine} />
          </>
        )}
        {kind === 'box' && (
          <>
            <path d="M0 0H100V8H0Z" className={s.shine} />
            <path d="M0 8H100V9.4H0Z" className={s.dark} />
            <path d="M93 0H100V100H93Z" className={s.dark} />
          </>
        )}
        {kind === 'packet' && (
          <>
            <path d="M0 11H100V12.4H0ZM0 87.6H100V89H0Z" className={s.dark} />
            <path d="M0 0H100V11H0ZM0 89H100V100H0Z" className={s.shine} />
            <path d="M88 12Q80 50 90 88H100V12Z" className={s.dark} />
            <path d="M10 18Q16 44 10 76Q22 48 17 18Z" className={s.shine} />
          </>
        )}
        {kind === 'carton' && (
          <>
            <path d="M0 0H100V9H0Z" className={s.shine} />
            <path d="M0 26L14 9H86L100 26Z" className={s.dark} />
            <path d="M92 26H100V100H92Z" className={s.dark} />
          </>
        )}
        {kind === 'multi' && (
          <>
            <path d="M0 14H100V20H0Z" className={s.shine} />
            <path d="M94 14H100V100H94Z" className={s.dark} />
          </>
        )}
      </g>
    </svg>
  )
}

export const paintOf = (item) => {
  const [base, stripe, ink] = PAINT[item.paint]
  return { '--base': base, '--stripe': stripe, '--ink': ink }
}

// One pack. Its size comes from outside; everything on it scales with it.
export function Pack({ item, width, height, id, lid, bare }) {
  return (
    <span className={s.pack} data-kind={item.pack} data-bare={bare || undefined} style={{ ...paintOf(item), width, height }} aria-hidden="true">
      <span className={s.face}>
        <Art kind={item.pack} stripe={item.stripe} id={`vm-${id}`} />
        <span className={s.print}>
          <span className={s.initial}>{item.initial}</span>
          <span className={s.label}>
            <b dir="auto">{item.short}</b>
            {item.sub && <i dir="auto">{item.sub}</i>}
            {item.when && <em>{item.when}</em>}
          </span>
        </span>
      </span>
      {lid && (
        <span className={s.lid}>
          <span>{item.initial}</span>
        </span>
      )}
    </span>
  )
}

export function Token({ token, size }) {
  const [base, stripe, ink] = PAINT[token.paint]
  return (
    <span className={s.token} style={{ '--base': base, '--stripe': stripe, '--ink': ink, width: size, height: size, fontSize: size * 0.5 }} aria-hidden="true">
      <span>{token.initial}</span>
    </span>
  )
}
