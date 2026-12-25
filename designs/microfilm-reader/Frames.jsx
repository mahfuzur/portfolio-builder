import { memo } from 'react'
import { plainUrl } from '../../lib/format'
import s from './frames.module.css'

// The documents on the film. Each kind of record has a form of its own; all of them are plain HTML,
// so the same markup is the page on the glass, the text a screen reader hears and the printed fallback.

const Ref = ({ to, go }) => (
  <button type="button" className={s.ref} onClick={() => go(to.reel, to.frame)} aria-label={`Go to reel ${to.label[0]}, ${to.title}`}>
    <span>{to.label}</span>
  </button>
)

const More = ({ f }) => (
  <>
    {f.part > 0 && <p className={s.more}>continued</p>}
  </>
)
const Next = ({ f }) => (f.parts > 1 && f.part < f.parts - 1 ? <p className={s.next}>continued on the next frame</p> : null)

const Link = ({ url, children }) => (
  <p className={s.link}>
    <a href={url}>{children || plainUrl(url)}</a>
  </p>
)

function Blocks({ blocks }) {
  return blocks.map((b, i) => (
    <div key={i} className={b.point ? s.point : s.block}>
      {b.head && <h4 className={s.blockHead}>{b.head}</h4>}
      <p dir="auto">{b.text}</p>
    </div>
  ))
}

function Card({ f, go }) {
  return (
    <div className={s.card}>
      <p className={s.cardName} dir="auto" data-head="" data-long={f.name.length > 26 || undefined}>
        {f.name}
      </p>
      {(f.label || f.where) && (
        <div className={s.cardSub}>
          {f.label && <p dir="auto">{f.label}</p>}
          {f.where && <p dir="auto">{f.where}</p>}
        </div>
      )}
      {f.line && (
        <p className={s.cardLine} dir="auto">
          {f.line}
        </p>
      )}
      {f.also.length > 0 && (
        <div className={s.also}>
          <p>See also</p>
          <ul>
            {f.also.map((r) => (
              <li key={r.reel}>
                <button type="button" onClick={() => go(r.reel, 0)} aria-label={`Thread reel ${r.label}, ${r.title}`}>
                  <span>
                    {r.label}. {r.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <i className={s.hole} aria-hidden="true" />
    </div>
  )
}

function Statement({ f }) {
  return (
    <div className={s.typed}>
      <h3 className={s.typedHead} data-head="">
        {f.title}
      </h3>
      <More f={f} />
      <Blocks blocks={f.blocks} />
      <Next f={f} />
      {f.parts > 1 && (
        <p className={s.folio} aria-hidden="true">
          - {f.part + 1} -
        </p>
      )}
    </div>
  )
}

const Field = ({ label, children, wide, head }) =>
  children ? (
    <div className={s.field} data-wide={wide || undefined}>
      <dt>{label}</dt>
      <dd dir="auto" data-head={head ? '' : undefined}>
        {children}
      </dd>
    </div>
  ) : null

function Record({ f }) {
  return (
    <div className={s.record}>
      <div className={s.recordTop}>
        <h3>
          Personnel record
          <span className={s.sr}>: {f.name}</span>
        </h3>
        <p>
          Card {f.no} of {f.of}
        </p>
      </div>
      <dl className={s.fields}>
        <Field label="Employer" wide head>
          {f.name}
        </Field>
        <Field label="Position" wide={!f.from && !f.to}>
          {f.position}
        </Field>
        <Field label="From">{f.from}</Field>
        <Field label="To">{f.to}</Field>
      </dl>
      {(f.blocks.length > 0 || f.url) && (
        <div className={s.duties}>
          <p className={s.dutiesHead}>{f.part ? 'Duties, continued' : f.blocks.length ? 'Duties' : 'Address'}</p>
          <Blocks blocks={f.blocks} />
          {f.url && !f.part && <Link url={f.url} />}
          <Next f={f} />
        </div>
      )}
      <i className={s.blank} aria-hidden="true" data-ruled="" />
    </div>
  )
}

// The edge a pair of scissors leaves: the same for the same name
function edge(seed) {
  let h = 7
  for (const c of seed) h = (h * 31 + c.codePointAt(0)) % 9973
  const r = () => {
    h = (h * 137 + 71) % 9973
    return h / 9973
  }
  const p = []
  const n = 7
  for (let i = 0; i < n; i++) p.push([(i / n) * 100, r() * 1.1])
  for (let i = 0; i < n; i++) p.push([100 - r() * 0.8, (i / n) * 100])
  for (let i = 0; i < n; i++) p.push([100 - (i / n) * 100, 100 - r() * 1.3])
  for (let i = 0; i < n; i++) p.push([r() * 0.8, 100 - (i / n) * 100])
  return `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
}

function Clipping({ f }) {
  return (
    <div className={s.clip} data-short={(f.parts === 1 && f.name.length < 25 && f.blocks.map((b) => b.text).join(' ').length < 90) || undefined}>
      <svg className={s.scissor} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={edge(f.name + f.part)} />
      </svg>
      {(f.kicker.length > 0 || f.when) && (
        <p className={s.kicker}>
          <span dir="auto">{f.kicker.join(', ')}</span>
          <span dir="ltr">{f.when}</span>
        </p>
      )}
      <h3 className={s.headline} dir="auto" data-head="" data-long={f.name.length > 40 || undefined}>
        {f.name}
      </h3>
      <More f={f} />
      {f.blocks.length > 0 && (
        <div className={s.columns} data-n={Math.min(3, f.blocks.length)}>
          {f.blocks.map((b, i) => (
            <p key={i} dir="auto">
              {b.text}
            </p>
          ))}
        </div>
      )}
      <Next f={f} />
      {f.url && !f.part && <Link url={f.url} />}
    </div>
  )
}

function Index({ f, go }) {
  return (
    <div className={s.index}>
      <h3 className={s.indexHead} data-head="">
        {f.title}
      </h3>
      <More f={f} />
      <div className={s.groups} data-n={Math.min(3, f.groups.length)}>
        {f.groups.map((g, i) => (
          <section key={i} className={s.group}>
            <h4 dir="auto">
              {g.name}
              {g.again && <i>, continued</i>}
              {g.refs.map((r) => (
                <Ref key={r.label} to={r} go={go} />
              ))}
            </h4>
            {g.items.length > 0 && (
              <ul>
                {g.items.map((x, k) => (
                  <li key={k} data-refs={x.refs.length || undefined}>
                    <span dir="auto">{x.name}</span>
                    {x.refs.length > 0 && <i className={s.dots} aria-hidden="true" />}
                    {x.refs.map((r) => (
                      <Ref key={r.label} to={r} go={go} />
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {f.groups.some((g) => g.items.some((x) => x.refs.length) || g.refs.length) && <p className={s.key} dir="ltr">B1 is reel B, frame 1: a record that names the skill.</p>}
      <Next f={f} />
    </div>
  )
}

// Fine wavy lines, the way certificates are bordered so that they are hard to copy
const wave = (turns, phase, h) => {
  const p = []
  for (let i = 0; i <= turns * 12; i++) p.push(`${((i / (turns * 12)) * 100).toFixed(2)} ${(5 + Math.sin((i / 12) * Math.PI * 2 + phase) * h).toFixed(2)}`)
  return `M${p.join('L')}`
}
const WAVES = [0, 1.05, 2.1, 3.15, 4.2, 5.25].map((p) => wave(26, p, 3.6))
const Lace = ({ className }) => (
  <svg className={className} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
    {WAVES.map((d, i) => (
      <path key={i} d={d} />
    ))}
  </svg>
)

function Certificate({ f }) {
  return (
    <div className={s.cert}>
      <Lace className={s.lace} />
      <h3 className={s.certName} dir="auto" data-head="" data-long={f.name.length > 34 || undefined}>
        {f.name}
      </h3>
      {(f.study || f.area) && (
        <div className={s.course}>
          {f.study && <p className={s.study}>{f.study}</p>}
          {f.area && (
            <p className={s.area} dir="auto">
              {f.area}
            </p>
          )}
        </div>
      )}
      {f.when && (
        <div className={s.stamp} data-tilt="-7">
          {f.from && f.to && f.from !== f.to ? (
            <p>
              {f.from}
              <span> to </span>
              {f.to}
            </p>
          ) : (
            <p>{f.when}</p>
          )}
        </div>
      )}
      {f.url && <Link url={f.url} />}
      <Lace className={s.lace} />
    </div>
  )
}

function Slip({ f }) {
  return (
    <div className={s.slip}>
      <h3 className={s.slipHead}>Please return to</h3>
      <div className={s.address}>
        <p className={s.slipName} dir="auto" data-head="" data-long={f.name.length > 30 || undefined}>
          {f.name}
        </p>
        {f.where && <p dir="auto">{f.where}</p>}
      </div>
      <ul className={s.links} data-many={f.links.length > 4 || undefined}>
        {f.links.map((l, i) => (
          <li key={i}>
            <a href={l.url}>
              <span className={s.what}>{l.what}</span>
              <span className={s.where}>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

const SHOWN = 9
function Rest({ f, openList }) {
  return (
    <div className={s.index}>
      <h3 className={s.indexHead} data-head="">
        {f.title}
      </h3>
      <ul className={s.names}>
        {f.names.slice(0, SHOWN).map((n) => (
          <li key={n.item}>
            <span dir="auto">{n.title}</span>
            <i dir="ltr">{n.when}</i>
          </li>
        ))}
      </ul>
      <button type="button" className={s.openList} onClick={() => openList(f)}>
        {f.names.length > SHOWN ? `Open the list, all ${f.names.length}` : 'Open the list'}
      </button>
      <div className={s.printed}>
        <RestList f={f} />
      </div>
    </div>
  )
}

// Everything that did not fit on the reel, in full
export function RestList({ f }) {
  return f.over.map((x) => {
    const sub = [x.position || x.study || (x.kicker || []).join(', '), x.area, x.when || [x.from, x.to].filter(Boolean).join(' – ')].filter(Boolean)
    return (
      <section key={x.key} className={s.entry}>
        <h4 dir="auto">
          {x.title}
          {x.part > 0 && ', continued'}
        </h4>
        {sub.length > 0 && !x.part && <p className={s.entrySub}>{sub.join(' · ')}</p>}
        {(x.blocks || []).map((b, i) => (
          <p key={i} dir="auto">
            {b.head ? `${b.head}. ` : ''}
            {b.text}
          </p>
        ))}
        {(x.groups || []).map((g, i) => (
          <p key={i}>{[g.name, g.items.map((k) => k.name).join(', ')].filter(Boolean).join(': ')}</p>
        ))}
        {x.url && !x.part && <Link url={x.url} />}
      </section>
    )
  })
}

const KINDS = { card: Card, statement: Statement, record: Record, clipping: Clipping, index: Index, certificate: Certificate, slip: Slip, rest: Rest }

const Frame = memo(function Frame({ f, letter, n, total, cur, live, go, openList }) {
  const Kind = KINDS[f.kind]
  return (
    <article className={s.frame} data-frame="" data-kind={f.kind} data-cur={cur || undefined} data-noto={f.noto || undefined} inert={live && !cur} tabIndex={-1} aria-label={`Reel ${letter}, frame ${n} of ${total}`}>
      <div className={s.page} data-page="">
        <Kind f={f} go={go} openList={openList} />
      </div>
      <p className={s.number} aria-hidden="true">
        {letter} {String(n).padStart(2, '0')}
      </p>
    </article>
  )
})

const Reel = memo(function Reel({ reel, cur, live, last, go, openList }) {
  const total = reel.frames.length
  return (
    <section className={s.reel} data-reel={reel.id} data-on={cur >= 0 || undefined} data-last={last || undefined}>
      <h2 className={s.reelTitle}>{reel.title}</h2>
      {reel.frames.map((f, i) => (
        <Frame key={f.key} f={f} letter={reel.letter} n={i + 1} total={total} cur={i === cur} live={live} go={go} openList={openList} />
      ))}
    </section>
  )
})

export default function Frames({ reels, at, live, go, openList }) {
  return reels.map((r, i) => <Reel key={r.id} reel={r} cur={i === at.reel ? at.frame : -1} live={live} last={i === reels.length - 1} go={go} openList={openList} />)
}
