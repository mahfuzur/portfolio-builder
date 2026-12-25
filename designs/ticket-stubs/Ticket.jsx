// One ticket: what is printed on its front, on its back, and on the stub.
import { Arrow, Band, Emblem, Poster, Rosette, Waves } from './art'
import { fit, oneLine } from './tickets'
import s from './ticket-stubs.module.css'

// A headline is sized twice: for a ticket lying down and for one standing up on a phone.
const Head = ({ as: As = 'h2', text, wide, tall }) => {
  const high = /[\u0590-\u0fff]/.test(text) // scripts with marks above and below the line need more room between lines
  const size = ([max, w, h]) => fit(text, high ? max * 0.8 : max, w, high ? h * 0.76 : h)
  return (
    <As className={s.head} data-tall={high || undefined} dir="auto" style={{ '--fw': size(wide), '--ft': size(tall) }}>
      {text}
    </As>
  )
}

const Fields = ({ list, className }) => {
  const full = list.filter(([, v]) => v)
  if (!full.length) return null
  return (
    <dl className={`${s.fields} ${className || ''}`}>
      {full.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd dir="auto">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const Bars = ({ text }) => (text ? <span className={s.bars}>{`*${text}*`}</span> : null)

// ---- fronts ----

function Admit({ t, w }) {
  const top = [t.role, t.from].filter(Boolean)
  // the name gets the height that the lines under it leave
  const long = t.sentence.length > 100
  const rows = (text, across) => (text ? Math.ceil((text.length + 6) / across) : 0)
  const wide = 206 - rows(top.join('  '), 54) * 16 - rows(t.sentence, long ? 54 : 46) * (long ? 20 : 24) - (t.sentence ? 10 : 0)
  const tall = 330 - top.reduce((n, x) => n + rows(x, 32) * 19, 0) - rows(t.sentence, long ? 31 : 25) * (long ? 24 : 29)
  return (
    <div className={s.admit}>
      <div className={s.frame}>
        <p className={s.admitOne}>
          <i />
          <span>{w.admit}</span>
          <i />
        </p>
        <Head as="h1" text={t.head} wide={[104, 404, Math.max(56, Math.min(124, wide))]} tall={[92, 280, Math.max(70, Math.min(230, tall))]} />
        {top.length > 0 && (
          <p className={s.role}>
            {top.map((x) => (
              <span key={x} dir="auto">
                {x}
              </span>
            ))}
          </p>
        )}
        {t.sentence && (
          <p className={s.sentence} data-long={long || undefined} dir="auto">
            {t.sentence}
          </p>
        )}
      </div>
    </div>
  )
}

function Boarding({ t, w }) {
  return (
    <div className={s.boarding}>
      <p className={s.top}>
        <Emblem n={t.nth} className={s.emblem} />
        <span>{t.label}</span>
        <b>
          {w.number} {t.no}
        </b>
      </p>
      <div className={s.route} data-origin={t.origin ? '' : undefined}>
        {t.origin && (
          <dl className={s.origin}>
            <dt>{w.from}</dt>
            <dd dir="auto">
              <strong>{t.origin.head}</strong>
              {t.origin.by && <span>{t.origin.by}</span>}
            </dd>
          </dl>
        )}
        {t.origin && <Arrow className={s.arrow} />}
        <div className={s.goal}>
          <p className={s.small}>{w.to}</p>
          <Head text={t.head} wide={t.origin ? [62, 236, 112] : [92, 410, 118]} tall={[66, 306, 124]} />
          {t.by && (
            <p className={s.by} dir="auto">
              {t.by}
            </p>
          )}
        </div>
      </div>
      <Fields list={t.fields} />
      <Waves n={t.nth} className={s.waves} />
    </div>
  )
}

function Concert({ t, w }) {
  return (
    <div className={s.concert}>
      <Poster n={t.nth} className={s.poster} />
      <p className={s.top}>
        <Emblem n={t.nth + 2} className={s.emblem} />
        <span>{t.label}</span>
        <b>
          {w.number} {t.no}
        </b>
      </p>
      <Head text={t.head} wide={[96, 408, 160]} tall={[104, 312, 250]} />
      <Fields list={[[w.date, t.years], ...t.fields]} />
    </div>
  )
}

const Skills = ({ t }) => (
  <div className={s.strip}>
    <h2 className={s.sr}>{t.head}</h2>
    <ul role="list">
      {t.rolls.map((r, i) => (
        <li key={i} data-color={r.i % 5}>
          {r.group && <span dir="auto">{r.group}</span>}
          <strong dir="auto" style={{ '--fw': fit(r.name, 22, 104, 44), '--ft': fit(r.name, 25, 146, 50) }}>
            {r.name}
          </strong>
          <i aria-hidden="true">{String(i + 1).padStart(3, '0')}</i>
        </li>
      ))}
    </ul>
  </div>
)

const Pass = ({ t, w }) => (
  <div className={s.pass}>
    <Rosette className={s.rosette} />
    <p className={s.top}>
      <Emblem n={t.nth + 3} className={s.emblem} />
      <span>{t.label}</span>
      <b>
        {w.number} {t.no}
      </b>
    </p>
    <Head text={t.head} wide={[70, 392, 118]} tall={[70, 290, 170]} />
    <Fields list={[[w.issuedBy, t.by], ...t.fields]} className={s.panel} />
  </div>
)

function Return({ t, w, link }) {
  return (
    <div className={s.return}>
      <div className={s.black}>
        <Head text={t.head} wide={[74, 260, 74]} tall={[80, 310, 80]} />
        <p>
          <span>{w.validAnyDay}</span>
          <span className={s.week} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <i key={d} />
            ))}
          </span>
        </p>
      </div>
      <div className={s.places} data-scroll>
        {t.from && <Fields list={[[w.from, t.from]]} />}
        <p className={s.small}>{w.to}</p>
        <ul role="list">
          {t.links.map((l, i) => (
            <li key={i}>
              <a href={l.url} {...link}>
                <span dir="auto">{l.name || w.website}</span>
                <strong dir="auto">{l.text}</strong>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const Bundle = ({ t }) => (
  <div className={s.bundle}>
    <h2 className={`${s.head} ${s.bundleHead}`} style={{ '--fw': 40, '--ft': 46 }}>
      {t.head}
    </h2>
    <ol role="list">
      {t.jobs.slice(0, 8).map((j, i) => (
        <li key={i}>
          <span dir="auto">{j.years}</span>
          <strong dir="auto">{[j.head, j.by].filter(Boolean).join(', ')}</strong>
        </li>
      ))}
      {t.jobs.length > 8 && <li>+ {t.jobs.length - 8}</li>}
    </ol>
    <Band className={s.band} />
  </div>
)

const FRONTS = { admit: Admit, boarding: Boarding, concert: Concert, skills: Skills, pass: Pass, return: Return, bundle: Bundle }

// ---- the back ----

function Back({ t, w, go, link }) {
  const { paras = [], points = [], links = [], labelled = [], groups = [], jobs = [], index = [], onward } = t.story
  const facts = [t.kind === 'boarding' || t.kind === 'pass' ? t.by : '', t.years].filter(Boolean)
  // a back with little on it is set larger
  const long = [...paras, ...points, ...labelled.map((x) => x[1]), ...groups.map((g) => g.names.join(', ')), ...jobs.map((j) => j.head + j.by + j.text), onward || ''].join(' ').length
  const k = long < 2 ? 1.9 : long < 130 ? 1.55 : long < 260 ? 1.22 : 1
  return (
    <div className={s.back}>
      <i className={s.magnet} />
      {k > 1.3 && <Emblem n={t.kind === 'boarding' ? t.nth : t.nth + 2} className={s.water} />}
      <div className={s.story} style={{ '--k': k }} data-scroll>
        <p className={s.backHead} dir="auto">
          <strong>{t.head}</strong>
          {facts.map((x) => (
            <span key={x} dir="auto">{x}</span>
          ))}
        </p>
        {paras.map((p, i) => (
          <p key={i} dir="auto">
            {p}
          </p>
        ))}
        {labelled.map(([k, v]) => (
          <p key={k} dir="auto">
            <b>{k}</b> {v}
          </p>
        ))}
        {points.length > 0 && (
          <ol role="list" className={s.clauses}>
            {points.map((p, i) => (
              <li key={i} dir="auto">
                {p}
              </li>
            ))}
          </ol>
        )}
        {groups.map((g, i) => (
          <p key={i} dir="auto" className={s.group} data-color={g.i % 5}>
            {g.name && <b>{g.name}</b>} {g.names.join(', ')}
          </p>
        ))}
        {jobs.map((j, i) => (
          <p key={i} dir="auto">
            <b>{[j.head, j.by].filter(Boolean).join(', ')}</b> {j.years} {j.text}
          </p>
        ))}
        {onward && (
          <p className={s.onward} dir="auto">
            <b>{w.onward}</b> {onward}
          </p>
        )}
        {links.map((l) => (
          <p key={l.url} className={s.link}>
            <a href={l.url} {...link}>
              {l.text}
            </a>
          </p>
        ))}
      </div>
      {index.length > 0 && go && (
        <nav className={s.index} aria-label={w.inThisPile}>
          <b>{w.inThisPile}</b>
          {index.map((x) => (
            <button key={x.to} type="button" onClick={() => go(x.to)} {...link}>
              {x.name}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

// ---- the stub ----

const Upright = ({ text }) => (
  <b className={s.upright} style={{ '--fw': oneLine(text, 60, 226), '--ft': oneLine(text, 50, 196) }}>
    {text}
  </b>
)

// Also drawn, smaller, in the row at the bottom of the table.
export function Stub({ t, w }) {
  const big = {
    admit: () => <Upright text={w.admit} />,
    boarding: () => (
      <b className={s.codes} style={{ '--fw': Math.min(...t.codes.filter(Boolean).map((c) => oneLine(c, 46, 82))) }}>
        {t.codes?.[0] && <span>{t.codes[0]}</span>}
        <span>{t.codes?.[1]}</span>
      </b>
    ),
    concert: () => t.years ? (
      <b className={s.year}>
        {t.years.split('–').map((y, i) => (
          <span key={i}>{y}</span>
        ))}
      </b>
    ) : (
      <Emblem n={t.nth + 2} className={s.bigEmblem} />
    ),
    skills: () => <b className={s.count}>{t.count}</b>,
    pass: () => (
      <b className={s.codes} style={{ '--fw': oneLine(t.codes?.[1] || '-', 46, 74) }}>
        <span>{t.codes?.[1]}</span>
      </b>
    ),
    return: () => <Upright text={w.return} />,
    bundle: () => <b className={s.count}>{t.count}</b>,
  }[t.kind]()
  const named = { boarding: t.by || t.head, concert: t.head, skills: t.label, pass: t.by || t.head, bundle: t.label }[t.kind]
  return (
    <div className={s.stubFace} data-kind={t.kind} data-variant={t.nth % 3}>
      <span className={s.stubNo}>
        {w.number} {t.no}
      </span>
      {big}
      {named && (
        <span className={s.stubName} dir="auto" style={{ '--fw': fit(named, 19, t.kind === 'boarding' ? 84 : t.kind === 'skills' ? 46 : 74, 64) }}>
          {named}
        </span>
      )}
      {t.kind !== 'concert' && t.years && <span className={s.stubYears}><bdi>{t.years}</bdi></span>}
      <Bars text={t.bars} />
    </div>
  )
}

export function Ticket({ t, w, top, turned, go }) {
  const Front = FRONTS[t.kind]
  // links on a ticket further down the pile are out of the Tab order until it is on top
  const link = (side) => (go && !(top && side) ? { tabIndex: -1 } : {})
  return (
    <div className={s.body}>
      <div className={`${s.face} ${s.front}`}>
        <div className={s.paper}>
          <Front t={t} w={w} link={link(!turned)} />
          <span className={s.wear} />
        </div>
      </div>
      <div className={`${s.face} ${s.reverse}`}>
        <div className={s.paper}>
          <Back t={t} w={w} go={go} link={link(turned)} />
          <span className={s.wear} />
        </div>
      </div>
    </div>
  )
}
