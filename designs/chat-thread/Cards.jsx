// The attachments: a link preview, a contact card, a document, and three kinds of list.
import { initials } from './talk'
import s from './chat.module.css'

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' }
const NewTab = () => <span className={s.sr}> (opens in a new tab)</span>

function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// a bubble as a path: round corners, and a tight one on the speaker's side
function bubble(x, y, w, h, side) {
  const r = Math.min(h / 2, w / 2, 26)
  const k = 5
  const [bl, br] = side ? [r, k] : [k, r]
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r - br}a${br} ${br} 0 0 1 ${-br} ${br}h${-(w - bl - br)}a${bl} ${bl} 0 0 1 ${-bl} ${-bl}v${-(h - r - bl)}a${r} ${r} 0 0 1 ${r} ${-r}z`
}

// The band on a link preview: a few overlapping bubbles whose sizes come from the
// project's own words, so each keeps its own picture and no two look alike.
function Band({ name, tone }) {
  const h = hash(name)
  const n = (shift, min, max) => min + ((h >>> shift) % 64) * ((max - min) / 63)
  const a = n(0, 90, 170)
  const b = n(5, 70, 150)
  const c = n(11, 40, 96)
  return (
    <svg className={s.band} data-tone={tone % 3} viewBox="0 0 300 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path className={s.bandA} d={bubble(n(3, -20, 40), n(8, -26, 10), a, 62, 0)} />
      <path className={s.bandB} d={bubble(300 - b - n(13, -14, 46), n(17, 26, 44), b, 58, 1)} />
      <path className={s.bandC} d={bubble(n(20, 90, 190), n(23, 8, 40), c, 30, h & 1)} />
    </svg>
  )
}

function LinkCard({ name, text, url, meta, tags, tone }) {
  const inside = (
    <>
      <Band name={name + text} tone={tone} />
      <span className={s.linkBody}>
        <b dir="auto">{name}</b>
        {text && <span dir="auto">{text}</span>}
        {tags.length > 0 && (
          <span className={s.small} dir="auto">
            {tags.join(', ')}
          </span>
        )}
        {meta.length > 0 && (
          <span className={s.linkMeta}>
            {meta.map((x) => (
              <bdi key={x} dir="ltr">
                {x}
              </bdi>
            ))}
          </span>
        )}
      </span>
    </>
  )
  return url ? (
    <a className={`${s.card} ${s.linkCard}`} href={url} {...NEW_TAB}>
      {inside}
      <NewTab />
    </a>
  ) : (
    <div className={`${s.card} ${s.linkCard}`}>{inside}</div>
  )
}

const ContactCard = ({ name, label, where, rows }) => (
  <div className={s.card}>
    <div className={s.contactTop}>
      <span className={s.badge} aria-hidden="true">
        {initials(name)}
      </span>
      <span>
        <b dir="auto">{name}</b>
        {(label || where) && <span dir="auto">{label || where}</span>}
      </span>
    </div>
    <ul>
      {rows.map(([k, text, href], i) => (
        <li key={i}>
          <a className={s.row} href={href} {...(href.startsWith('mailto:') ? {} : NEW_TAB)}>
            <span className={s.small}>{k}</span>
            <span className={s.rowText} dir="auto">
              {text}
            </span>
            {!href.startsWith('mailto:') && <NewTab />}
          </a>
        </li>
      ))}
    </ul>
  </div>
)

const DocCard = ({ name }) => (
  <a className={`${s.card} ${s.docCard}`} href="#page">
    <svg viewBox="0 0 56 72" aria-hidden="true">
      <path className={s.docSheet} d="M4.5 1h33L55 18.5V67.5a3.5 3.5 0 0 1-3.5 3.5h-47A3.5 3.5 0 0 1 1 67.5v-63A3.5 3.5 0 0 1 4.5 1z" />
      <path className={s.docFold} d="M37.5 1v14a3.5 3.5 0 0 0 3.5 3.5h14z" />
      <path className={s.docName} d="M10 15h18" />
      <path className={s.docLines} d="M10 29h36M10 36h30M10 43h36M10 50h24M10 57h32" />
    </svg>
    <span>
      <b>Résumé</b>
      <span dir="auto">{name}</span>
      <span className={s.small}>Opens as one page</span>
    </span>
  </a>
)

const ListCard = ({ title, rows }) => (
  <div className={s.card}>
    <b className={s.cardTitle}>{title}</b>
    <ol className={s.compact}>
      {rows.map(([name, what, when], i) => (
        <li key={i}>
          <span>
            <b dir="auto">{name}</b>
            {what && <span dir="auto">{what}</span>}
          </span>
          {when && <bdi className={s.small} dir="ltr">{when}</bdi>}
        </li>
      ))}
    </ol>
  </div>
)

const SkillsCard = ({ title, areas }) => (
  <div className={s.card}>
    <b className={s.cardTitle}>{title}</b>
    <dl className={s.areas}>
      {areas.map((a, i) => (
        <div key={i}>
          <dt dir="auto">{a.name}</dt>
          {a.keywords.length > 0 && <dd dir="auto">{a.keywords.join(', ')}</dd>}
        </div>
      ))}
    </dl>
  </div>
)

const PointsCard = ({ title, items }) => (
  <div className={s.card}>
    <b className={s.cardTitle} dir="auto">
      {title}
    </b>
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  </div>
)

const KINDS = { link: LinkCard, contact: ContactCard, doc: DocCard, list: ListCard, skills: SkillsCard, points: PointsCard }

export default function Card({ m, tone = 0 }) {
  const Kind = KINDS[m.kind]
  return <Kind {...m} tone={tone} />
}
