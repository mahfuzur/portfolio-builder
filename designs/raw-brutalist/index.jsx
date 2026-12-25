import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { buildRows, direction, KINDS, textBytes } from './rows'
import s from './raw-brutalist.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { link: '--link', visited: '--visited', mark: '--mark', header: '--header' }

// 12345 -> "12,345", the same on the server and in every browser
const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',')

// A long address breaks after its slashes and dots before it breaks inside a word.
const breakable = (address) =>
  (address.match(/[^/.]*[/.]*/g) || []).filter(Boolean).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

// The rows an address names: "#3,7", "#all" or "#none". Null when it names nothing.
function readAddress(hash, openable) {
  const name = hash.replace(/^#/, '').replace(/%2c/gi, ',')
  if (name === 'all') return openable
  if (name === 'none') return []
  if (!/^\d+(,\d+)*$/.test(name)) return null
  const asked = name.split(',').map(Number)
  const found = openable.filter((n) => asked.includes(n))
  return found.length ? found : null
}

function writeAddress(open, openable, mark, push) {
  const name = !open.length ? 'none' : open.length > 1 && open.length === openable.length ? 'all' : open.join(',')
  const { pathname, search } = window.location
  const was = window.history.state || {}
  const state = { ...was, mark }
  if (was.as) state.as = `${was.as.split('#')[0]}#${name}`
  window.history[push ? 'pushState' : 'replaceState'](state, '', `${pathname}${search}#${name}`)
}

export default function RawBrutalist({ resume, settings }) {
  const { sentence, rows } = useMemo(() => buildRows(resume, settings), [resume, settings])
  const openable = useMemo(() => rows.filter((r) => r.opens).map((r) => r.n), [rows])
  const arrival = useMemo(() => {
    const want = settings?.open
    if (want === 'all') return openable
    const first = KINDS.includes(want) && rows.find((r) => r.kind === want && r.opens)
    return first ? [first.n] : []
  }, [rows, openable, settings])

  const [open, setOpen] = useState(arrival)
  const [seen, setSeen] = useState([]) // rows that were opened: their links turn purple
  const [mark, setMark] = useState(null) // the row, and the word in it, that a link led to
  const [jump, setJump] = useState(null)
  const [live, setLive] = useState(false)
  const [weight, setWeight] = useState(0)
  const table = useRef(null)
  const router = useRouter()

  const see = (list) => setSeen((was) => [...new Set([...was, ...list])])

  // The address says which rows are open: on arrival, when it is edited, and on Back and Forward.
  useEffect(() => {
    const asked = readAddress(window.location.hash, openable)
    if (asked) {
      setOpen(asked)
      see(asked)
      if (asked.length && asked.length < openable.length) setJump({ n: asked[0], arriving: true })
    } else {
      // rows opened by hand before the scripts were ready stay open
      const byHand = [...table.current?.querySelectorAll('details[open]') || []].map((d) => Number(d.closest('tr').id))
      setOpen(openable.filter((n) => byHand.includes(n)))
    }
    setLive(true)
    const onHash = () => {
      const now = readAddress(window.location.hash, openable) || arrival
      setOpen(now)
      see(now)
      setMark(window.history.state?.mark || null)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [openable, arrival])

  // On Back within this page the browser puts the scroll position back; without this the router would go to the top.
  useEffect(() => {
    const here = window.location.pathname
    router.beforePopState(() => window.location.pathname !== here)
    return () => router.beforePopState(() => true)
  }, [router])

  // Go to a row the way a browser goes to an anchor: at once.
  useEffect(() => {
    const row = jump && document.getElementById(String(jump.n))
    if (!row) return
    const box = row.getBoundingClientRect()
    if (jump.arriving && box.top >= 0 && box.bottom <= window.innerHeight) return
    window.scrollTo({ top: window.scrollY + box.top, behavior: 'instant' })
    if (!jump.arriving) (row.querySelector('summary') || row).focus({ preventScroll: true })
  }, [jump])

  // Everything the browser had to unpack to show this page.
  useEffect(() => {
    const weigh = () => {
      const page = performance.getEntriesByType('navigation')[0]
      if (!page?.decodedBodySize) return
      const parts = performance.getEntriesByType('resource').filter((e) => /\.(js|css)(\?|$)/.test(e.name))
      setWeight(parts.reduce((sum, e) => sum + e.decodedBodySize, page.decodedBodySize))
    }
    if (document.readyState === 'complete') return weigh()
    window.addEventListener('load', weigh)
    return () => window.removeEventListener('load', weigh)
  }, [])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = '#ffffff'
    return () => {
      document.body.style.background = was
    }
  }, [])

  const show = (list) => {
    setOpen(list)
    see([...open, ...list])
    writeAddress(list, openable, null, false)
  }

  const toggle = (e, row) => {
    if (e.target.closest('a')) return
    // selecting a line of text is not a click on the row
    if (!e.target.closest('summary') && String(window.getSelection())) return
    e.preventDefault()
    if (mark?.n === row.n) setMark(null)
    show(openable.filter((n) => (n === row.n ? !open.includes(n) : open.includes(n))))
  }

  const follow = (e, { n, word }) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault()
    const list = openable.filter((x) => x === n || open.includes(x))
    const marked = { n, word }
    setOpen(list)
    see([...open, n])
    setMark(marked)
    writeAddress(list, openable, marked, true)
    setJump({ n })
  }

  const all = (e, list) => {
    e.preventDefault()
    setMark(null)
    show(list)
  }

  const link = (l, i) => (
    <Fragment key={i}>
      <span className={s.bracket}>
        [
        <a href={`#${l.n}`} className={seen.includes(l.n) ? s.seen : undefined} onClick={(e) => follow(e, l)}>
          <bdi>{l.label}</bdi>
        </a>
        ]
      </span>{' '}
    </Fragment>
  )

  const style = {}
  for (const [key, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[key])) style[name] = settings.colors[key]

  const hasWhere = rows.some((r) => r.where)
  const hasWhen = rows.some((r) => r.when)
  const columns = 3 + hasWhere + hasWhen

  return (
    <main id="all" className={s.page} style={style} dir={direction(resume)} data-live={live ? '' : undefined}>
      <h1 dir="auto">{resume.basics.name}</h1>
      {sentence && <p dir="auto">{sentence}</p>}
      <hr />
      {openable.length > 0 && (
        <p className={s.all}>
          <a href="#all" onClick={(e) => all(e, openable)}>
            open all
          </a>{' '}
          <a href="#none" onClick={(e) => all(e, [])}>
            close all
          </a>
        </p>
      )}
      {rows.length > 0 && (
        <table ref={table} className={s.table}>
          <caption>
            Everything, in {rows.length} {rows.length === 1 ? 'row' : 'rows'}
          </caption>
          <thead>
            <tr>
              <th scope="col" className={s.no}>
                <bdi>No.</bdi>
              </th>
              <th scope="col" className={s.kind}>
                Kind
              </th>
              <th scope="col">Title</th>
              {hasWhere && (
                <th scope="col" className={s.where}>
                  <span>Where</span>
                </th>
              )}
              {hasWhen && (
                <th scope="col" className={s.when}>
                  When
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isOpen = r.opens && open.includes(r.n)
              const name = (
                <>
                  <span className={s.title}>
                    <bdi>{r.href ? breakable(r.title) : r.title}</bdi>
                  </span>
                  {r.where && (
                    <span className={s.fold}>
                      <bdi>{r.where}</bdi>
                    </span>
                  )}
                </>
              )
              const about = `n${r.n} k${r.n}`
              return [
                <tr
                  key={r.n}
                  id={r.n}
                  className={s.row}
                  data-open={isOpen ? '' : undefined}
                  data-mark={mark?.n === r.n ? '' : undefined}
                  tabIndex={r.opens ? undefined : -1}
                  onClick={r.opens ? (e) => toggle(e, r) : undefined}
                >
                  <td id={`n${r.n}`} className={s.no}>
                    {r.n}
                  </td>
                  <td id={`k${r.n}`} className={s.kind}>
                    {r.kind}
                  </td>
                  <th scope="row">
                    {r.opens ? (
                      <details open={isOpen}>
                        <summary aria-describedby={about} aria-controls={`d${r.n}`} className={seen.includes(r.n) ? s.seen : undefined}>
                          {name}
                        </summary>
                      </details>
                    ) : r.href ? (
                      <a href={r.href} aria-describedby={about}>
                        {name}
                      </a>
                    ) : (
                      <div>{name}</div>
                    )}
                  </th>
                  {hasWhere && (
                    <td className={s.where}>
                      <span>
                        <bdi>{r.where}</bdi>
                      </span>
                    </td>
                  )}
                  {hasWhen && (
                    <td className={s.when}>
                      <bdi>{r.when}</bdi>
                    </td>
                  )}
                </tr>,
                r.opens && (
                  <tr key={`d${r.n}`} id={`d${r.n}`} className={s.detail} data-open={isOpen ? '' : undefined}>
                    <td colSpan={columns}>
                      <Detail row={r} word={mark?.n === r.n ? mark.word : null} link={link} />
                    </td>
                  </tr>
                ),
              ]
            })}
          </tbody>
        </table>
      )}
      {rows.length > 0 && <hr />}
      <p>
        <bdi>
          This page has not been dressed. No images, no fonts to download, no animation. Its text is {count(textBytes(resume.basics.name, sentence, rows))} bytes.
          {weight > 0 && ` With the markup, styles and scripts that carry it, the page is ${count(weight)} bytes.`}
        </bdi>
      </p>
    </main>
  )
}

function Detail({ row, word, link }) {
  const skills = row.links.filter((l) => l.skill)
  const others = row.links.filter((l) => !l.skill)
  return (
    <>
      {row.dates && (
        <p className={s.dates}>
          <bdi>{row.dates}</bdi>
        </p>
      )}
      {row.paras.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {row.points.length > 0 && (
        <ul dir="auto">
          {row.points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      {row.list.length > 0 && (
        <p>
          {row.listName && <bdi>{row.listName}: </bdi>}
          {row.list.map((k, i) => (
            <span key={i}>
              {i > 0 && ', '}
              <bdi>{k === word ? <mark>{k}</mark> : k}</bdi>
            </span>
          ))}
        </p>
      )}
      {row.tags.length > 0 && (
        <p className={s.links}>
          <bdi>Keywords:</bdi>{' '}
          {row.tags.map((t, i) =>
            t.n ? (
              link(t, i)
            ) : (
              <span key={i}>
                <bdi>{t.label}</bdi>
                {row.tags[i + 1] && !row.tags[i + 1].n ? ', ' : ' '}
              </span>
            )
          )}
        </p>
      )}
      {skills.length > 0 && <p className={s.links}><bdi>Also under skills:</bdi> {skills.map(link)}</p>}
      {others.length > 0 && (
        <p className={s.links}>
          <bdi>{row.kind === 'skills' ? 'Named in:' : 'See also:'}</bdi>{' '}
          {others.map((l, i) => link({ ...l, label: `${l.n} ${l.label}` }, i))}
        </p>
      )}
      {row.address && (
        <p className={s.links}>
          <a href={row.address}>
            <bdi>{breakable(row.address)}</bdi>
          </a>
        </p>
      )}
    </>
  )
}
