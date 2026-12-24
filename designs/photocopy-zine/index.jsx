import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { About, Back, Contact, Cover, Job, Loose, Reviews, School, Skills, jobLayout } from './boards'
import { Arrow, Page, Paper, cx } from './Cut'
import { fontVars } from './fonts'
import { booklet } from './model'
import { ransom } from './paper'
import { useTable } from './useTable'
import s from './zine.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '--paper', toner: '--toner', halo: '--halo', flyer: '--flyer', tape: '--tape' }
const BOARDS = { about: About, job: Job, back: Back, reviews: Reviews, skills: Skills, school: School, loose: Loose, contact: Contact }

// The name in ransom letters. Readers of the page's text get an ordinary heading;
// the letters are for the eye, and each can be picked up by itself.
function Name({ name, seed, under }) {
  const r = useMemo(() => ransom(name, `${seed}/name`), [name, seed])
  const wide = r.total < 14 ? 1 : 2
  const size = {
    '--wide': r.fit(wide),
    '--mid': r.fit(r.total < 9 ? 1 : r.total > 28 ? 3 : 2),
    '--slim': r.fit(r.total < 8 ? 1 : r.total > 28 ? 4 : r.total > 20 ? 3 : 2),
  }
  return (
    <div className={s.nameplate}>
      <h1 className={s.sr}>{name}</h1>
      {under && <p className={s.nameUnder} dir="auto">{under.text}</p>}
      <div className={s.name} dir={r.rtl ? 'rtl' : 'ltr'} data-cut="" data-keys="" tabIndex={0} role="group" aria-label="The name, in cut-out letters" data-below={under?.text} style={size}>
        {r.words.map((word, w) => (
          <span key={w} className={s.unit} aria-hidden="true">
            {word.map((l, i) => (
              <span key={i} className={s.letterSlot} style={{ '--k': l.size, '--drop': `${l.drop}em` }}>
                <span className={cx(s.pencil, s[l.face])}>{l.text}</span>
                <span className={s.cut} data-cut="" style={{ '--r': `${l.tilt}deg`, zIndex: undefined }}>
                  <Paper as="span" kind="letter" seed={l.seed} look={w === r.words.length - 1 && i === 1 ? 'pink' : l.look} className={cx(s.letter, s[l.face])}>
                    {l.text}
                  </Paper>
                </span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}

const Booklet = memo(function Booklet({ book, seed }) {
  const { cover, pages } = book
  const last = pages.length + 1
  const foot = (n) => (
    <footer className={s.foot} data-side={n % 2 ? 'right' : 'left'}>
      <span className={s.folio}>
        <span className={s.sr}>Page </span>
        {n}
      </span>
      {(n < last || n > 1) && (
        <a className={s.turn} href={`#page-${n < last ? n + 1 : 1}`} draggable={false}>
          <span>{n < last ? 'turn over' : 'back to cover'}</span>
          <Arrow kind="turn" seed={`turn-${n}`} />
        </a>
      )}
    </footer>
  )
  return (
    <main>
      <Page.Provider value={{ seed, page: 1 }}>
        <section id="page-1" className={cx(s.board, s.cover)} tabIndex={-1} aria-label="Cover" data-board="">
          <div className={s.paste}>
            <Name name={cover.name} seed={seed} under={cover.under.name} />
            <Cover cover={cover} />
          </div>
          {foot(1)}
        </section>
      </Page.Provider>
      {pages.map((p) => {
        const Board = BOARDS[p.type]
        return (
          <Page.Provider key={p.n} value={{ seed, page: p.n }}>
            <section id={`page-${p.n}`} className={cx(s.board, s[p.type], p.type === 'job' && s[jobLayout(p)], p.type === 'job' && !p.job.years && s.undated, p.type === 'job' && !p.job.text.length && !p.job.points.length && s.quiet)} tabIndex={-1} aria-label={`Page ${p.n}, ${p.title}`} data-board="">
              <div className={s.paste}>
                <Board page={p} />
              </div>
              {foot(p.n)}
            </section>
          </Page.Provider>
        )
      })}
    </main>
  )
})

export default function PhotocopyZine({ resume, settings }) {
  const book = useMemo(() => booklet(resume, settings), [resume, settings])
  const seed = `${settings?.shuffle ?? ''}/${resume.basics.name}`
  const rootRef = useRef(null)
  const tidyRef = useRef(null)
  const [moved, setMoved] = useState(0)
  const [said, setSaid] = useState('')
  const say = useCallback((t) => setSaid(t), [])
  const onMoved = useCallback((n) => setMoved(n), [])
  useTable(rootRef, { onMoved, say, tidyRef })

  const colors = {}
  for (const [k, v] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) colors[v] = settings.colors[k]
  const paper = colors['--paper']

  // the page behind the booklet takes the colour of its paper
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [paper])

  // marker lines shiver only on the page in view
  useEffect(() => {
    const seen = new IntersectionObserver((list) => list.forEach((e) => e.target.toggleAttribute('data-live', e.isIntersecting)))
    rootRef.current.querySelectorAll('[data-board]').forEach((b) => seen.observe(b))
    return () => seen.disconnect()
  }, [book])

  return (
    <div ref={rootRef} className={cx(s.zine, fontVars)} style={colors}>
      <Booklet book={book} seed={seed} />
      <span className={s.specks} aria-hidden="true" />
      <div className={s.scan} aria-hidden="true">
        <span className={s.blank} />
        <span className={s.bar} />
      </div>
      <p className={s.sr} aria-live="polite">{said}</p>
      {moved > 0 && (
        <button type="button" className={s.tidy} onClick={() => tidyRef.current?.()}>
          tidy up <span>({moved})</span>
        </button>
      )}
    </div>
  )
}
