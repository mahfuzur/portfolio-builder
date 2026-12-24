import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import Thing from './Desk'
import { fontVars } from './fonts'
import { glyphs } from './glyphs'
import { longDate, makeJournal } from './journal'
import { hireTypist } from './typist'
import s from './journal.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'faded', 'ribbon', 'stains', 'desk']
const TYPING = ['entries', 'first', 'off']
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Text twice over: once whole, for screen readers, and once letter by letter, for the eye.
function Typed({ text, seed, over }) {
  const html = useMemo(() => ({ __html: glyphs(text, seed, over) }), [text, seed, over])
  return (
    <>
      <span className={s.read}>{text}</span>
      <span aria-hidden="true" dangerouslySetInnerHTML={html} />
    </>
  )
}
// marks on the paper that say nothing: rows of asterisks and hyphens
const Row = ({ text, seed }) => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: glyphs(text, seed) }} />

function Run({ run, seed }) {
  const cls = run.red ? s.red : undefined
  if (run.del)
    return (
      <del className={cls}>
        <Typed text={run.t} seed={seed} over="x" />
      </del>
    )
  if (run.href)
    return (
      <a href={run.href} className={cls}>
        <Typed text={run.t} seed={seed} over="_" />
      </a>
    )
  return (
    <span className={cls}>
      <Typed text={run.t} seed={seed} />
    </span>
  )
}

function Paras({ paras, seed, note }) {
  // a note too long for the margin goes under its paragraph instead
  const long = note && note.length > 16
  return paras.map((p, i) => (
    <div key={i} className={s.para}>
      <p className={p.carried ? s.carried : undefined} dir={p.mixed ? 'auto' : undefined}>
        {p.runs.map((r, n) => (
          <Run key={n} run={r} seed={`${seed}.${i}.${n}`} />
        ))}
      </p>
      {i === 0 && note && <p className={`${s.note} ${long ? s.noteLong : ''}`}>{note}</p>}
    </div>
  ))
}

const Continued = ({ part, id }) => (
  <p className={s.folio}>
    <Typed text={`-${part}-`} seed={id} />
  </p>
)

function Skills({ block }) {
  const flat = block.skills.every((k) => !k.keywords.length)
  return (
    <>
      {block.part > 1 ? (
        <Continued part={block.part} id={block.id} />
      ) : (
        <h2 className={s.heading}>
          <Typed text="without looking it up" seed="skills" over="_" />
        </h2>
      )}
      {flat && block.skills.length > 0 ? (
        <ul className={s.pairs}>
          {block.skills.map((k, i) => (
            <li key={i}>
              <Typed text={k.name} seed={`skill${i}`} />
            </li>
          ))}
        </ul>
      ) : (
        <dl className={s.tabs}>
          {block.skills.map((k, i) => (
            <div key={i}>
              <dt>
                <Typed text={k.name} seed={`skill${i}`} />
              </dt>
              {k.keywords.map((w, n) => (
                <dd key={n}>
                  <Typed text={w} seed={`skill${i}.${n}`} />
                </dd>
              ))}
            </div>
          ))}
        </dl>
      )}
      <Paras paras={block.paras} seed="how" />
    </>
  )
}

const Sign = ({ text }) => (
  <p className={s.sign}>
    <Typed text={text} seed="sign" />
  </p>
)

function Contact({ block }) {
  return (
    <>
      <h2 className={s.heading}>
        <Typed text={block.title} seed="contact" over="_" />
      </h2>
      <dl className={s.address}>
        {block.contact.map(([k, text, href], i) => (
          <div key={i}>
            <dt>
              <Typed text={k} seed={`address${i}`} />
            </dt>
            <dd className={i ? undefined : s.red}>
              <a href={href}>
                <Typed text={text} seed={`link${i}`} over="_" />
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <Sign text={block.sign} />
    </>
  )
}

function Block({ block, notes, live }) {
  const { kind, id, part, paras, title, date } = block
  let inside
  if (kind === 'skills') inside = <Skills block={block} />
  else if (kind === 'contact') inside = <Contact block={block} />
  else
    inside = (
      <>
        {part > 1 && <Continued part={part} id={id} />}
        {part === 1 && kind === 'project' && (
          <div className={s.stars}>
            <Row text="* * * * * * * * *" seed={id} />
          </div>
        )}
        {part === 1 && kind !== 'about' && (
          <h2 className={s.date}>
            {date ? <Typed text={longDate(date)} seed={id} over="_" /> : <Row text="------------" seed={id} />}
            <span className={s.read}>{date ? `: ${title}` : title}</span>
          </h2>
        )}
        <Paras paras={paras} seed={id} note={part === 1 && notes ? block.note : ''} />
      </>
    )
  return (
    <section id={id} data-block={live ? '' : undefined} className={`${s.block} ${block.faded ? s.faded : ''}`} aria-label={kind === 'about' ? title : undefined}>
      {inside}
    </section>
  )
}

function Dates({ journal }) {
  const { dates, widest, paired } = journal
  return (
    <nav aria-label="Entries" className={`${s.dates} ${paired ? s.paired : ''}`} style={{ '--date': `${widest}ch` }}>
      <ol>
        {dates.map((d) => (
          <li key={d.id}>
            <a href={`#${d.id}`}>
              <span className={s.when}>{d.date ? <Typed text={d.date} seed={d.id} over="_" /> : <Row text={'-'.repeat(widest)} seed={d.id} />}</span>
              <span className={s.what}>
                <Typed text={d.title} seed={`${d.id}t`} />
                {d.mark && (
                  <span className={s.mark}>
                    <Typed text={d.mark} seed="mark" />
                    <svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M43 5C28 0 6 3 3 14s18 14 32 12 24-9 21-16S38 1 22 5" />
                    </svg>
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default function TypewriterJournal({ resume, settings }) {
  const root = useRef(null)
  const journal = useMemo(() => makeJournal(resume, settings), [resume, settings])
  const mode = TYPING.includes(settings?.typing) ? settings.typing : 'entries'
  const pace = Number.isFinite(settings?.pace) ? Math.min(60, Math.max(4, settings.pace)) : 14
  const notes = settings?.notes !== false

  useBrowserLayout(() => hireTypist(root.current, { pace, mode, entries: journal.count }), [journal, mode, pace])

  const desk = HEX.test(settings?.colors?.desk || '') ? settings.colors.desk : '#3b332b'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = desk
    return () => {
      document.body.style.background = before
    }
  }, [desk])

  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]

  return (
    <div ref={root} className={`${s.journal} ${fontVars}`} style={style} dir={journal.rtl ? 'rtl' : undefined} data-typing={mode === 'off' ? undefined : ''}>
      <main>
        {journal.sheets.map((sheet, i) => (
          <div key={i} className={`${s.sheet} ${sheet.letter ? s.letter : ''}`} style={{ '--n': i }}>
            <div className={s.paper} aria-hidden="true" />
            <div className={s.holes} aria-hidden="true" />
            <div className={s.text}>
              {i === 0 && (
                <header className={s.head}>
                  <h1 style={{ '--letters': [...journal.name].length }}>
                    <Typed text={journal.name} seed="name" />
                  </h1>
                  {journal.role.map((t, n) => (
                    <p key={n}>
                      <Typed text={t} seed={`role${n}`} />
                    </p>
                  ))}
                </header>
              )}
              {sheet.blocks.map((b, n) => (
                <div key={b.id} className={s.slot}>
                  <Block block={b} notes={notes} live={mode !== 'first' || (i === 0 && n === 0)} />
                </div>
              ))}
              {i === 0 && journal.dates.length > 0 && <Dates journal={journal} />}
              {sheet.sign && <Sign text={sheet.sign} />}
            </div>
            {i < 2 && <Thing n={i} />}
            {i > 1 && i === journal.sheets.length - 1 && <Thing n={2} />}
          </div>
        ))}
      </main>
      <span data-guide className={s.guide} aria-hidden="true" />
      <p className={s.hint} aria-hidden="true">
        <span className={s.keys}>any key finishes the entry</span>
        <span className={s.taps}>tap to finish the entry</span>
      </p>
    </div>
  )
}
