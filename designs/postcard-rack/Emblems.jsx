// The stamps' small line emblems, the stamp itself, and the postmark. None belongs to a real postal service.
import { isRtl } from './lettering'
import { seedOf } from './scenes'

// each on a 24 by 24 square
const EMBLEMS = {
  boat: 'M12 3v13M12 4c5 3 7 7 7 11h-7M12 6c-4 3-6 6-6 9h6M3 17h18c-1 3-3 4-5 4H8c-2 0-4-1-5-4z',
  kettle: 'M7 20h10c2-4 1-9-2-11H9c-3 2-4 7-2 11zM10 9V7h4v2M8 9C7 2 17 2 16 9M17 13c3 0 4-3 5-4M9.500 13c-1 2-1 3 0 5',
  pencil: 'M4 20l1.500-5L16 4.500 19.500 8 9 18.500zM14 6.500l3.500 3.500M5.500 15L9 18.500M4 20l2-.6M12 21h9',
  leaf: 'M5 20C5 10 10 4 20 4c0 10-5 15-14 14M5 20l9-10M8.500 16.500V12M8.500 16.500H13M11.500 13V9M11.500 13H16',
  book: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14M5.500 8.500c1.500-.3 3-.2 4.200.4M5.500 12c1.500-.3 3-.2 4.200.4M14.300 8.900c1.200-.6 2.700-.7 4.200-.4M14.300 12.400c1.200-.6 2.700-.7 4.200-.4',
  lamp: 'M8 3h8l3 9H5zM12 12v7M8 21h8M10 19h4v2M16 12v4M9 6l-1 3',
  key: 'M8 4a4.500 4.500 0 1 0 .01 0zM8 7a1.500 1.500 0 1 0 .01 0zM11.200 11.700L20 20.500M17 17.500l2.500-2.500M14.500 15l2-2',
  wheel: 'M12 4a8 8 0 1 0 .01 0zM12 9.500a2.500 2.500 0 1 0 .01 0zM12 4v5.500M12 14.500V20M4 12h5.500M14.500 12H20M6.300 6.300l4 4M13.700 13.700l4 4M17.700 6.300l-4 4M10.300 13.700l-4 4',
  shell: 'M12 20C4 17 3 9 6 6c2-2 4-2 6-2s4 0 6 2c3 3 2 11-6 14zM12 20V5M12 20L8 6M12 20l4-14M12 20L4.500 10M12 20l7.500-10M9 21h6',
  bird: 'M3 12c3-1 4-5 8-5 3 0 4 2 4 4l5-1-4 4c-1 4-5 5-8 4l-5 2 2-4M12 7.500V7M9 12c2 2 4 2 6 1M10 18v3M13 18v3',
  hammer: 'M5 5h9c2 0 4 1 5 4l-4-1v2H5zM9 10v11h3V10M9 14h3M7 5V3h4v2',
  scissors: 'M6 16a2.500 2.500 0 1 0 .01 0zM18 16a2.500 2.500 0 1 0 .01 0zM7.200 16.300L16 3M16.800 16.300L8 3M12 10v.01',
  house: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6M15 6V4h2v3.500M8 12.500h1.500M14.500 12.500H16',
  compass: 'M12 3v3M12 6L6 20M12 6l6 14M8 15c2.500 2 5.500 2 8 0M12 4.500a1.500 1.500 0 1 0 .01 0zM5 21l1-1M19 21l-1-1',
  voices: 'M3 5h11v8H8l-3 3v-3H3zM16 9h5v7h-2v3l-3-3h-5v-1.500M6 8h5M6 10.500h3',
  chart: 'M4 4v16h16M7.500 17v-4M11 17V9.500M14.500 17v-6M18 17V6M7 9l4-4 3.500 3L19 3',
  screen: 'M3 5h18v11H3zM9 20h6M12 16v4M7 8.500l2.500 2L7 12.500M11.500 12.500H15',
  camera: 'M3 8h4l2-3h6l2 3h4v11H3zM12 9.500a4 4 0 1 0 .01 0zM12 11.500a2 2 0 1 0 .01 0zM18 10.500v.01',
  ladder: 'M8 3v18M16 3v18M8 6.500h8M8 10.500h8M8 14.500h8M8 18.500h8',
  star: 'M12 3l2.600 5.800 6.200.6-4.700 4.200 1.400 6.200L12 16.600l-5.500 3.200 1.400-6.200L3.200 9.400l6.200-.6zM12 7.500V16',
}
const KEYS = Object.keys(EMBLEMS)
const CALLED = [
  ['leaf', 'plant garden ecolog environment sustain nature green botan'],
  ['pencil', 'draw sketch design illustrat writ edit typograph brand copy'],
  ['compass', 'grading cad geometr plan architect survey map strateg research'],
  ['house', 'model build space interior housing estate home'],
  ['boat', 'water sea sail harbour marine deliver shipping'],
  ['voices', 'communit workshop people team hearing speak talk language negotiat interview present support facilitat sales'],
  ['hammer', 'site craft wood repair construct supervis metal hand tool'],
  ['screen', 'software web code develop program javascript python java react sql html css api cloud server linux mobile app front back'],
  ['chart', 'data analy statist financ budget account market report excel'],
  ['book', 'teach educat read literat histor law train learn curricul'],
  ['camera', 'photo film video camera'],
  ['kettle', 'cook bak kitchen coffee food tea pastry bread'],
  ['scissors', 'sew textil cut hair fashion paper'],
  ['wheel', 'engineer machine mechanic process operation devops automat drive logistic system'],
  ['key', 'secur manage lead admin direct'],
  ['star', 'play game music perform event'],
]
export function emblemFor(text, i = 0) {
  const t = ` ${String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `
  const hit = CALLED.find(([, words]) => words.split(' ').some((w) => t.includes(` ${w}`)))
  return hit ? hit[0] : KEYS[(seedOf(text) + i) % KEYS.length]
}
// no two neighbours alike when it can be helped
export function emblemsFor(list) {
  const used = new Set()
  return list.map((s, i) => {
    let e = emblemFor(s.text, i)
    if (used.has(e)) e = KEYS[(KEYS.indexOf(e) + 7 + i) % KEYS.length]
    for (let k = 0; used.has(e) && k < KEYS.length; k++) e = KEYS[(KEYS.indexOf(e) + 1) % KEYS.length]
    used.add(e)
    if (used.size === KEYS.length) used.clear()
    return e
  })
}

export function Emblem({ name, stroke = 'currentColor', width = 1.3, ...rest }) {
  return <path d={EMBLEMS[name] || EMBLEMS.boat} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" {...rest} />
}

// The stamp in the corner of a card: an emblem on fine engraved lines, with torn edges.
export function Stamp({ emblem, ink, className }) {
  return (
    <svg className={className} viewBox="0 0 84 100" aria-hidden="true">
      <rect x="4" y="4" width="76" height="92" fill="#fffdf6" />
      <rect x="4" y="4" width="76" height="92" fill="none" stroke="var(--back)" strokeWidth="6.500" strokeDasharray="0 9.330" strokeLinecap="round" />
      <rect x="13" y="13" width="58" height="74" fill={ink} />
      <rect x="13" y="13" width="58" height="74" fill="url(#pr-engrave)" />
      <ellipse cx="42" cy="46" rx="23" ry="26" fill="#fffdf6" />
      <ellipse cx="42" cy="46" rx="20.500" ry="23.500" fill="none" stroke={ink} strokeWidth=".8" />
      <g transform="translate(24 28) scale(1.5)" color={ink}>
        <Emblem name={emblem} width={1.25} />
      </g>
      <text x="42" y="83" textAnchor="middle" fill="#fffdf6" fontSize="7.500" letterSpacing="1.600" fontWeight="700" style={{ fontFamily: 'var(--print)' }}>
        CARD
      </text>
    </svg>
  )
}

// Two rings with the place around them, the dates inside, and the waves that cancel the stamp.
export function Postmark({ id, name, lines, className }) {
  const chars = [...name.toUpperCase()]
  const text = chars.length > 34 ? chars.slice(0, 33).join('').trimEnd() + '…' : chars.join('')
  const size = Math.min(8.500, 196 / Math.max(10, [...text].length * 0.92))
  return (
    <svg className={className} viewBox="0 0 200 92" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.700">
        <circle cx="46" cy="46" r="42.500" />
        <circle cx="46" cy="46" r="27.500" strokeWidth="1.200" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${[91, 95, 96, 95, 91][i]} ${22 + i * 12}q9 -8 18 0t18 0t18 0t18 0t18 0`} strokeLinecap="round" />
        ))}
      </g>
      <defs>
        <path id={`${id}-ring`} d="M46 78.500A32.500 32.500 0 1 1 46.100 78.500" />
      </defs>
      <g fill="currentColor" style={{ fontFamily: 'var(--print)' }} fontWeight="700" textAnchor="middle">
        <text fontSize={size} letterSpacing={isRtl(text) ? 0 : 0.7}>
          <textPath href={`#${id}-ring`} startOffset="50%">
            {text}
          </textPath>
        </text>
        {lines.map((l, i) => (
          <text key={i} x="46" y={46 + 3.500 + (i - (lines.length - 1) / 2) * 11.500} fontSize={Math.min(lines.length > 1 ? 9 : 12, 50 / ([...l].length * 0.6))}>
            {l.toUpperCase()}
          </text>
        ))}
        {!lines.length && (
          <g transform="translate(34 34)">
            <Emblem name="star" width={1.4} />
          </g>
        )}
      </g>
    </svg>
  )
}
