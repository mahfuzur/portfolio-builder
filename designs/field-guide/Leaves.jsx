// The spreads: each has a left page and a right page. On a tablet and a phone they are one page,
// the left above the right.
import { Fragment, memo, useEffect, useMemo, useState } from 'react'
import { Art, Icon, Mini } from './Art'
import { Plate, useInked } from './Plate'
import { grow, growFeathers } from './specimens'
import { glasses, sprig } from './specimens/keeper'
import { inWords, lasted, share } from './model'
import s from './guide.module.css'

const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const an = (t) => (/^[aeiou]/i.test(t) ? `an ${t}` : `a ${t}`)

function useThumb(plate, seed) {
  return useMemo(() => (plate.type === 'feathers' ? { ...growFeathers(plate.items.slice(0, 1), { seed }).cells[0] } : grow(plate.kind, plate.words, { seed, small: true })), [plate, seed])
}
function Thumb({ id, plate, seed }) {
  return <Mini id={id} art={useThumb(plate, seed)} />
}

// ---- running text ----
function Blocks({ list }) {
  return list.map((b, i) => {
    if (b.kind === 'head')
      return (
        <h4 key={i} className={s.sub}>
          {b.text}
        </h4>
      )
    if (b.kind === 'point')
      return (
        <p key={i} className={s.point} dir="auto">
          {b.text}
        </p>
      )
    return (
      <p key={i} dir="auto">
        {b.text}
      </p>
    )
  })
}

// ---- the frontispiece ----
// the largest size at which the name fits its label: 236 wide, 190 tall
function lettering(name) {
  const w = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af]/.test(c) ? 1 : /[A-ZÀ-ÞМШЩЖ]/.test(c) ? 0.66 : /[iljft.,'-]/.test(c) ? 0.3 : 0.5), 0)
  const pieces = name.split(/(?<=[\s-])/u)
  for (let size = 62; size > 17; size -= 1) {
    let rows = 1
    let x = 0
    let ok = true
    for (const p of pieces) {
      const q = w(p.trim()) * size
      if (q > 236) ok = false
      if (x + q > 236) {
        rows++
        x = 0
      }
      x += w(p) * size
    }
    if (ok && rows * size <= 190) return size
  }
  return 18
}

function Front({ leaf, seed, go, live }) {
  const art = useMemo(() => sprig(leaf.name, seed), [leaf.name, seed])
  const words = leaf.name.split(/\s+/)
  const under = [leaf.label || leaf.lead, leaf.where].filter(Boolean)
  return (
    <>
      <div className={s.page} data-side="plate">
        <div className={s.frontis}>
          <div className={s.art}>
            <Art id="front" arts={[art]} slow />
          </div>
          <div className={s.title}>
            <p className={s.pre}>A field guide to the work of</p>
            <h1 style={{ fontSize: `calc(${lettering(leaf.name)} * var(--u))` }} dir="auto">
              {words.map((w, i) => (
                <Fragment key={i}>
                  <span style={{ '--i': i }}>{w}</span>{' '}
                </Fragment>
              ))}
            </h1>
            {under.length > 0 && (
              <div className={s.under}>
                {under.map((t, i) => (
                  <p key={i} dir="auto" data-long={t.length > 48 ? '' : undefined}>
                    {t}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={s.page} data-side="notes">
        <p className={s.hand} dir="auto" data-long={leaf.quote.length > 130 ? '' : undefined}>
          {leaf.quote || 'Every drawing in this book was grown from the words beside it.'}
        </p>
        {leaf.contents.length > 0 && (
          <nav className={s.contents} aria-label="Contents">
            <h2>In this guide</h2>
            <ul>
              {leaf.contents.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} onClick={live ? (e) => go(e, c.id, 'tab') : undefined}>
                    <Icon id={c.id} />
                    <em>{c.tab}</em>
                    <i aria-hidden="true" />
                    <bdi>{c.note}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </>
  )
}

// ---- how to use it ----
function Key({ leaf, seed }) {
  const { kinds } = leaf
  const rows = [
    kinds.leaf && ['leaf', 'A leaf or a spray', leaf.scaled ? 'A job. The longer the stay, the larger it grew.' : 'A job.'],
    kinds.shell && ['shell', 'A shell or a seed-head', 'A project.'],
    kinds.feather && ['feather', 'A feather', 'A skill. One family shares its colours.'],
    kinds.seed && ['seed', 'A seed or a seedling', 'Where it started: a course or a school.'],
  ].filter(Boolean)
  return (
    <div className={s.key}>
      <h4 className={s.sub}>Key to symbols</h4>
      <dl>
        {rows.map(([k, name, what]) => (
          <div key={k}>
            <dt>
              <span className={s.symbol}>
                <Thumb id={`key-${k}`} plate={k === 'feather' ? { type: 'feathers', items: [kinds.feather] } : kinds[k]} seed={seed} />
              </span>
              {name}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
        {leaf.numbered && (
          <div>
            <dt>
              <span className={s.symbol}>
                <b className={s.badge}>1</b>
              </span>
              A numbered line
            </dt>
            <dd>A field mark. Choose it to ink that part darker.</dd>
          </div>
        )}
        {leaf.scaled && (
          <div>
            <dt>
              <span className={s.symbol}>
                <b className={s.rule} />
              </span>
              A measured rule
            </dt>
            <dd>Time, to the scale of its own plate.</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

function How({ leaf, seed }) {
  const key = <Key leaf={leaf} seed={seed} />
  return (
    <>
      <div className={s.page} data-side="text">
        <h3 className={s.name} data-heading tabIndex={-1}>
          {leaf.title}
        </h3>
        <p>
          No specimen in this book is a real species. Each one was grown from the words beside it, so the same words always give the same drawing. Turn to a section by its thumb tab{leaf.numbered ? ', then follow a numbered line from the plate to the notes' : ''}.
        </p>
        {leaf.about && key}
      </div>
      <div className={s.page} data-side="text">
        {leaf.about ? (
          <>
            <h3 className={s.name}>The keeper of this guide</h3>
            <Blocks list={leaf.about} />
          </>
        ) : (
          key
        )}
      </div>
    </>
  )
}

// ---- a plate and its notes ----
function useMarks() {
  const [pin, setPin] = useState(0)
  const [over, setOver] = useState(0)
  return { active: over || pin, pin, pick: (n) => setPin((p) => (p === n ? 0 : n)), point: setOver, clear: () => { setPin(0); setOver(0) } }
}

const PlateLeaf = memo(function PlateLeaf({ leaf, seed, go, now, open, live }) {
  const span = lasted(leaf, now)
  const size = Math.round(share(span) * 100) / 100
  const art = useMemo(() => grow(leaf.kind, leaf.words, { seed, share: size }), [leaf, seed, size])
  const m = useMarks()
  const labels = useMemo(() => [leaf.where && !leaf.aside && leaf.kind !== 'shell' ? leaf.where : '', leaf.when].filter(Boolean), [leaf])
  const { clear } = m
  useEffect(() => {
    if (!open) clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const n = Math.min(leaf.marks.length, art.parts.length)
  return (
    <>
      <div className={s.page} data-side="plate">
        <Plate
          id={leaf.key}
          art={art}
          marks={n}
          say={`An ink drawing of ${an(art.name)}, standing for ${leaf.title}.`}
          span={span}
          labels={labels}
          pencil={leaf.current ? 'still growing' : ''}
          active={m.active}
          onPick={m.pick}
          onPoint={m.point}
        />
      </div>
      <div className={s.page} data-side="notes" data-plain={leaf.marks.length ? undefined : ''}>
        <header>
          <p className={s.kind}>{leaf.aside ? `${capital(art.name)}, found on the side` : capital(art.name)}</p>
          <h3 className={s.name} data-heading tabIndex={-1} dir="auto" data-long={leaf.title.length > 60 ? '' : undefined}>
            {leaf.title}
          </h3>
        </header>
        <div className={s.body}>
          <Blocks list={leaf.text} />
          {(leaf.where || leaf.when || leaf.seen) && (
            <dl className={s.where}>
              {(leaf.where || leaf.when) && (
                <div>
                  <dt>{leaf.where ? 'Where found' : 'When found'}</dt>
                  <dd>
                    {leaf.where && (leaf.url ? <a href={leaf.url}><bdi>{leaf.where}</bdi></a> : <bdi>{leaf.where}</bdi>)}
                    {leaf.where && leaf.when && ', '}
                    <bdi className={s.when}>{leaf.when}</bdi>
                    {span && leaf.kind === 'leaf' && (
                      <>
                        {' '}
                        <bdi className={s.span}>({inWords(span)}{leaf.current ? ' so far' : ''})</bdi>
                      </>
                    )}
                  </dd>
                </div>
              )}
              {leaf.seen && (
                <div>
                  <dt>Found among</dt>
                  <dd dir="auto">{leaf.seen}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
        {leaf.marks.length > 0 && (
          <div className={s.marks}>
            <h4 className={s.sub}>Field marks</h4>
            <ol>
              {leaf.marks.map((t, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={m.pin === i + 1}
                    data-lit={m.active === i + 1 ? '' : undefined}
                    onClick={() => m.pick(i + 1)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && m.point(i + 1)}
                    onPointerLeave={() => m.point(0)}
                    onFocus={(e) => e.target.matches(':focus-visible') && m.point(i + 1)}
                    onBlur={() => m.point(0)}
                  >
                    <b className={s.badge}>{i + 1}</b>
                    <span dir="auto">
                      <span className={s.note}>{t}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
        {leaf.more && <p className={s.over}>These notes go on over the page.</p>}
        {leaf.near && (
          <div className={s.near}>
            <h4 className={s.sub}>{leaf.near.say}</h4>
            <ul>
              {leaf.near.plates.map((p) => (
                <li key={p.key}>
                  <a href={`#${p.key}`} onClick={(e) => go(e, p.key, 'heading')}>
                    <b className={s.frame}>{open && live && <Thumb id={`${leaf.key}-near-${p.key}`} plate={p} seed={seed} />}</b>
                    <span dir="auto">
                      {p.title}
                      {p.kind === 'leaf' && p.where && <small>{p.where}</small>}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  )
})

// ---- notes that ran on ----
function More({ leaf }) {
  return (
    <>
      <div className={s.page} data-side="text">
        <p className={s.kind}>Notes, continued</p>
        <h3 className={s.name} data-heading tabIndex={-1} dir="auto" data-small="">
          {leaf.title}
        </h3>
        <Blocks list={leaf.left} />
      </div>
      <div className={s.page} data-side="text" data-blank={leaf.right ? undefined : ''}>
        {leaf.right && <Blocks list={leaf.right} />}
      </div>
    </>
  )
}

// ---- feathers ----
const Feathers = memo(function Feathers({ leaf, seed, open }) {
  const { cells } = useMemo(() => growFeathers(leaf.items, { seed }), [leaf, seed])
  const m = useMarks()
  const { clear } = m
  useEffect(() => {
    if (!open) clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const el = useInked(m.active ? `f${m.active - 1}` : null)
  const hold = (n) => ({
    onClick: () => m.pick(n),
    onPointerEnter: (e) => e.pointerType === 'mouse' && m.point(n),
    onPointerLeave: () => m.point(0),
  })
  return (
    <>
      <div className={s.page} data-side="plate">
        <div className={s.plate} ref={el}>
          <div className={s.art} role="img" aria-label={`Ink drawings of ${leaf.items.length} feather${leaf.items.length > 1 ? 's' : ''}, standing for ${leaf.items.map((i) => i.word).join(', ')}.`} dir="ltr">
            <Art id={leaf.key} arts={cells} />
          </div>
          {cells.map((c, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={s.feather}
              data-lit={m.active === i + 1 ? '' : undefined}
              style={{ left: `${((c.x - c.w / 2) / 460) * 100}%`, top: `${(c.y / 640) * 100}%`, width: `${(c.w / 460) * 100}%`, '--i': i }}
              dir="auto"
              {...hold(i + 1)}
            >
              <b>{i + 1}</b> <span>{leaf.items[i].word}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={s.page} data-side="notes" data-plain="">
        <header>
          <p className={s.kind}>{leaf.items.length === 1 ? 'One feather' : `${leaf.items.length} feathers`}</p>
          <h3 className={s.name} data-heading tabIndex={-1} dir="auto" data-long={leaf.title.length > 60 ? '' : undefined}>
            {leaf.title}
          </h3>
        </header>
        <div className={s.body}>
          <p>Each feather is one skill.{leaf.groups.some((g) => g.name && g.items.length > 1) ? ' Feathers of one family share their shape and colours, and each has its own markings.' : ''}</p>
        </div>
        <div className={s.families}>
          {leaf.groups.map((g, k) => (
            <div key={k}>
              {g.name && (leaf.groups.length > 1 || g.name !== leaf.title) && (
                <h4 className={s.sub} dir="auto">
                  {g.name}
                </h4>
              )}
              <ol>
                {g.items.map(([i, word]) => (
                  <li key={i} value={i + 1}>
                    <button
                      type="button"
                      aria-pressed={m.pin === i + 1}
                      data-lit={m.active === i + 1 ? '' : undefined}
                      onFocus={(e) => e.target.matches(':focus-visible') && m.point(i + 1)}
                      onBlur={() => m.point(0)}
                      {...hold(i + 1)}
                    >
                      <b className={s.badge}>{i + 1}</b>
                      <span dir="auto">
                        <em className={s.note}>{word}</em>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </>
  )
})

// ---- a checklist, for a section with many plates ----
function List({ leaf, seed, go, seen, section, open, live }) {
  const { plates } = leaf
  const cols = plates.length > 20 ? 5 : plates.length > 9 ? 4 : 3
  return (
    <>
      <div className={s.page} data-side="gather">
        <ul className={s.gather} style={{ '--cols': cols }} aria-hidden="true">
          {plates.map((p) => (
            <li key={p.key}>
              <a href={`#${p.key}`} tabIndex={-1} onClick={(e) => go(e, p.key, 'heading')}>
                <b className={s.frame}>{open && live && <Thumb id={`list-${p.key}`} plate={p} seed={seed} />}</b>
                <span>{p.nth}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className={s.page} data-side="notes" data-plain="">
        <header>
          <p className={s.kind}>{plates.length} plates</p>
          <h3 className={s.name} data-heading tabIndex={-1}>
            Checklist of {section.toLowerCase()}
          </h3>
        </header>
        <ol className={s.check} data-many={plates.length > 16 ? '' : undefined}>
          {plates.map((p) => (
            <li key={p.key}>
              <a href={`#${p.key}`} onClick={(e) => go(e, p.key, 'heading')}>
                <i data-ticked={seen.has(p.key) ? '' : undefined} aria-label={seen.has(p.key) ? 'Seen' : undefined} role={seen.has(p.key) ? 'img' : undefined} />
                <span dir="auto">
                  <em>{p.title}</em>
                  {p.where && p.kind !== 'shell' && <small>{p.where}</small>}
                </span>
                {p.when && <bdi className={s.years}>{p.when}</bdi>}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}

// ---- sightings ----
const STORE = 'field-guide-sighting'
function Sightings({ leaf, seed, open }) {
  const art = useMemo(() => glasses(seed), [seed])
  const m = useMarks()
  const [note, setNote] = useState('')
  const count = Math.min(MOST, leaf.contacts.length, art.parts.length)
  const { clear } = m
  useEffect(() => {
    if (!open) clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    try {
      setNote(localStorage.getItem(STORE) || '')
    } catch {
      // private windows and some frames keep nothing
    }
  }, [])
  const write = (e) => {
    setNote(e.target.value)
    try {
      localStorage.setItem(STORE, e.target.value)
    } catch {
      // nothing to do: the page still holds the words
    }
  }
  return (
    <>
      <div className={s.page} data-side="plate">
        <Plate id="sightings" art={art} marks={count} say="An ink drawing of a pair of field glasses." active={m.active} onPick={m.pick} onPoint={m.point} />
      </div>
      <div className={s.page} data-side="notes" data-contact="">
        <header>
          <p className={s.kind}>{capital(art.name)}</p>
          <h3 className={s.name} data-heading tabIndex={-1}>
            Reporting a sighting
          </h3>
        </header>
        <div className={s.body}>
          <p>If you have seen work that belongs in this guide, note where and when, and send word.</p>
          <ol className={s.ways}>
            {leaf.contacts.map((c, i) => (
              <li key={i} data-lit={m.active === i + 1 && i < count ? '' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && m.point(i + 1)} onPointerLeave={() => m.point(0)}>
                <a href={c.url} onFocus={() => m.point(i + 1)} onBlur={() => m.point(0)}>
                  <b className={s.badge}>{i + 1}</b>
                  <span>{c.say}</span>
                  <em className={s.note}>
                    <bdi>{c.text}</bdi>
                  </em>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className={s.jotter}>
          <label htmlFor="fg-note" className={s.sub}>
            Notes
          </label>
          <textarea id="fg-note" value={note} onChange={write} placeholder="Seen on…" dir="auto" />
          <p>
            {leaf.email && (
              <a className={s.post} href={`mailto:${leaf.email}?subject=${encodeURIComponent('A sighting')}${note.trim() ? `&body=${encodeURIComponent(note)}` : ''}`}>
                Send this page
              </a>
            )}
            <small>{leaf.email ? 'Opens your own mail. Until then your notes stay in this browser.' : 'Your notes stay in this browser.'}</small>
          </p>
        </div>
      </div>
    </>
  )
}
const MOST = 5

const KIND = { front: Front, how: How, plate: PlateLeaf, more: More, feathers: Feathers, list: List, sightings: Sightings }
export function Leaf(props) {
  const Kind = KIND[props.leaf.type]
  return <Kind {...props} />
}
