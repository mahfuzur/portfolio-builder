import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { Entry, Infobox, Marked, Ref } from './parts'
import { isRtl, KINDS, lookUp, makeVolume, neighbours, pageFor, words } from './volume'
import s from './encyclopedia.module.css'

const EIGHT = 8 // results shown at a time
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'oxblood', 'tan', 'tint', 'marker']
const NARROW = '(max-width: 1099px)'
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// what changes when there are no scripts: every entry in full, no field, the index in view
const PRINTED = [
  `.${s.lookup},.${s.facts},.${s.guides}{display:none!important}`,
  `.${s.volume} .${s.index},.${s.volume} .${s.more},.${s.volume} .${s.see}{display:block!important}`,
  `.${s.volume} .${s.entry}{display:block!important;padding:0;text-indent:0;break-inside:auto;margin:26px 0 14px;scroll-margin-top:12px}`,
  `.${s.volume} .${s.entry} .${s.head}{display:block;margin-bottom:6px}`,
  `.${s.volume} .${s.entry}:not(.${s.open}) .${s.head}{font-size:24px;line-height:1.1}`,
  `.${s.volume} .${s.head}::after{content:none!important}`,
  `.${s.volume} .${s.entry} .${s.lead}{display:block;padding-bottom:8px}`,
  `.${s.volume} .${s.entry} .${s.inEntry}{display:block;columns:1;column-span:none;margin:0 0 10px;padding:4px 12px}`,
  `@media(max-width:1099px){.${s.volume}{padding-top:0!important}}`,
].join('')

const kindName = Object.fromEntries(KINDS.map(([k, one]) => [k, one.toLowerCase()]))

const Row = ({ entry, looked }) => (
  <>
    <span className={s.rowHead} dir="auto">
      <Marked text={entry.main} looked={looked} />
      {entry.nth && <sup>{entry.nth}</sup>}
    </span>
    <span className={s.kind}>{kindName[entry.kind]}</span>
  </>
)

export default function EncyclopediaEntry({ resume, settings }) {
  const volume = useMemo(() => makeVolume(resume, settings), [resume, settings])
  const { person, byId, index, grouped } = volume
  const [at, setAt] = useState(person.id)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1) // the row the arrow keys are on
  const [listing, setListing] = useState(false) // the list is open for choosing
  const [live, setLive] = useState(false)
  const rootRef = useRef(null)
  const fieldRef = useRef(null)
  const headRef = useRef(null)
  const lookupRef = useRef(null)
  const resultsRef = useRef(null)
  const indexRef = useRef(null)
  const turned = useRef(false)
  const uid = useId()

  const current = byId.get(at) || person
  const page = useMemo(() => pageFor(volume, current.id), [volume, current.id])
  const looked = useMemo(() => words(query), [query])
  const found = useMemo(() => lookUp(volume, query), [volume, query])
  const searching = looked.length > 0
  const showing = searching || listing
  // eight at a time while looking something up; an empty search lists everything
  const from = searching ? Math.floor(Math.max(active, 0) / EIGHT) * EIGHT : 0
  const rows = searching ? found.slice(from, from + EIGHT) : found

  const go = useCallback(
    (id, { keep = false } = {}) => {
      if (!byId.has(id)) return
      if (id !== at) window.history.pushState({ volume: true }, '', `#${encodeURIComponent(id)}`)
      turned.current = true
      if (!keep) setQuery('')
      setActive(-1)
      setListing(false)
      setAt(id)
      if (id === at) {
        turned.current = false
        window.scrollTo(0, 0)
        headRef.current?.focus({ preventScroll: true })
      }
    },
    [at, byId]
  )

  // the address names the entry, so the back button retraces the reading
  useBrowserLayout(() => {
    const read = () => {
      let id = window.location.hash.slice(1)
      try {
        id = decodeURIComponent(id)
      } catch {}
      setAt(byId.has(id) ? id : person.id)
      setQuery('')
      setActive(-1)
      setListing(false)
      window.scrollTo(0, 0)
    }
    if (window.location.hash) read()
    setLive(true)
    const before = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    window.addEventListener('popstate', read)
    window.addEventListener('hashchange', read)
    return () => {
      window.history.scrollRestoration = before
      window.removeEventListener('popstate', read)
      window.removeEventListener('hashchange', read)
    }
  }, [byId, person.id])

  // a new page is read from its headword
  useBrowserLayout(() => {
    if (!turned.current) return
    turned.current = false
    window.scrollTo(0, 0)
    headRef.current?.focus({ preventScroll: true })
  }, [at])

  useEffect(() => {
    if (!live) return
    const { name, label } = resume.basics
    const own = current.kind === 'post' ? [current.natural, current.r.position].filter(Boolean).join(', ') : current.natural
    document.title = current === person ? [name, label].filter(Boolean).join(' · ') : `${own} · ${name}`
  }, [current, person, resume, live])

  // keep the entry in view, and the row the arrow keys are on, inside their own scrolling lists
  useEffect(() => {
    const keep = (box, row) => {
      if (!box || !row || box.scrollHeight <= box.clientHeight) return
      const [b, r] = [box.getBoundingClientRect(), row.getBoundingClientRect()]
      if (r.top < b.top + 48) box.scrollTop -= b.top + 48 - r.top
      else if (r.bottom > b.bottom - 8) box.scrollTop += r.bottom - b.bottom + 8
    }
    keep(indexRef.current, indexRef.current?.querySelector('[aria-current]'))
    keep(resultsRef.current, resultsRef.current?.querySelector('[aria-selected="true"]'))
  }, [current, active, showing])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--desk')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      fieldRef.current?.focus()
      fieldRef.current?.select()
    }
    const onDown = (e) => !lookupRef.current?.contains(e.target) && setListing(false)
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [])

  // every cross-reference is a plain link; here it is followed without a jump down the page
  const onClick = (e) => {
    const a = e.target.closest?.('a[href^="#"]')
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    go(a.getAttribute('href').slice(1), { keep: a.getAttribute('role') === 'option' })
  }

  const onFieldKey = (e) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setListing(true)
      if (!found.length) return
      if (e.key === 'ArrowDown') setActive((n) => (n + 1) % found.length)
      else setActive((n) => (n <= 0 ? found.length - 1 : n - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const pick = found[active] || (searching && found[0])
      if (pick) go(pick.id, { keep: true })
    } else if (e.key === 'Escape') {
      if (query) setQuery('')
      else setListing(false)
      setActive(-1)
    }
  }
  const clear = () => {
    setQuery('')
    setActive(-1)
    setListing(false)
  }

  const optionId = (e) => `${uid}-${e.id}`
  const [below, above] = searching && !found.length ? neighbours(volume, query) : []
  const said = !searching
    ? ''
    : !found.length
      ? 'No entry found'
      : found.length > EIGHT
        ? `${from + 1} to ${from + rows.length} of ${found.length} entries`
        : `${found.length} ${found.length === 1 ? 'entry' : 'entries'}`

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const option = (e) => {
    const n = found.indexOf(e)
    return (
      <a key={e.id} id={optionId(e)} role="option" aria-selected={n === active} tabIndex={-1} href={`#${e.id}`} className={s.row} onPointerMove={() => n !== active && setActive(n)}>
        <Row entry={e} looked={looked} />
      </a>
    )
  }

  return (
    <div ref={rootRef} className={`${s.volume} ${fontVars}`} style={style} dir={isRtl(person.main) ? 'rtl' : 'ltr'} data-live={live} onClick={onClick}>
      <div className={s.rail}>
        <div ref={lookupRef} className={s.lookup} role="search">
          <div className={s.bar}>
            <label htmlFor={`${uid}-field`}>Look up</label>
            <div className={s.box}>
              <input
                id={`${uid}-field`}
                ref={fieldRef}
                type="text"
                role="combobox"
                aria-expanded={showing}
                aria-controls={`${uid}-list`}
                aria-autocomplete="list"
                aria-activedescendant={showing && found[active] ? optionId(found[active]) : undefined}
                placeholder="An entry or a word"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(words(e.target.value).length ? 0 : -1)
                  setListing(true)
                }}
                onFocus={() => window.matchMedia(NARROW).matches && setListing(true)}
                onKeyDown={onFieldKey}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
              />
              {query || listing ? (
                <button type="button" onClick={clear} aria-label={query ? 'Clear the search' : 'Close the list'}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </button>
              ) : (
                <kbd aria-hidden="true">/</kbd>
              )}
            </div>
          </div>

          {showing && (
            <div ref={resultsRef} className={s.results} data-listing={listing}>
              {searching && (
                <p className={s.said} aria-hidden="true">
                  {said}
                </p>
              )}
              <div id={`${uid}-list`} role="listbox" aria-label="Entries" className={s.rows}>
                {searching || !grouped
                  ? rows.map(option)
                  : KINDS.map(([k, one, many]) => {
                      const list = rows.filter((e) => e.kind === k)
                      return (
                        list.length > 0 && (
                          <div key={k} role="group" aria-label={many}>
                            <p className={s.group} aria-hidden="true">
                              {list.length > 1 ? many : one}
                            </p>
                            {list.map(option)}
                          </div>
                        )
                      )
                    })}
              </div>
              {searching && found.length > EIGHT && (
                <div className={s.turn}>
                  <button type="button" disabled={!from} onClick={() => setActive(from - EIGHT)}>
                    Previous eight
                  </button>
                  <button type="button" disabled={from + EIGHT >= found.length} onClick={() => setActive(from + EIGHT)}>
                    Next eight
                  </button>
                </div>
              )}
              {searching && !found.length && (
                <p className={s.none}>
                  {below && above ? 'It would stand between ' : below ? 'It would stand after ' : 'It would stand before '}
                  {below && <Ref to={below.id} text={below.main} nth={below.nth} looked={[]} />}
                  {below && above && ' and '}
                  {above && <Ref to={above.id} text={above.main} nth={above.nth} looked={[]} />}.
                </p>
              )}
            </div>
          )}
          <p className={s.sr} role="status">
            {said}
          </p>
        </div>

        <nav ref={indexRef} className={s.index} data-covered={showing} aria-label="Index of entries">
          <h2 className={s.railHead}>Index</h2>
          <ul>
            {index.map((e, i) => {
              const l = volume.letter(e)
              const opens = grouped ? !i || index[i - 1].kind !== e.kind : !i || volume.letter(index[i - 1]) !== l
              const [, one, many] = KINDS.find(([k]) => k === e.kind)
              return (
                <li key={e.id} className={opens && !grouped ? s.opens : undefined}>
                  {opens && grouped && <span className={s.group}>{index.filter((x) => x.kind === e.kind).length > 1 ? many : one}</span>}
                  {!grouped && (
                    <span className={s.initial} aria-hidden="true">
                      {opens && l !== '·' ? l : ''}
                    </span>
                  )}
                  <a href={`#${e.id}`} className={s.row} aria-current={e === current ? 'page' : undefined}>
                    <Row entry={e} looked={[]} />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <aside className={s.facts} aria-label="Facts">
          <Infobox entry={current} looked={looked} byId={byId} />
        </aside>
      </div>

      <main className={s.page}>
        {/* without scripts nothing can be looked up, so the whole volume is printed in order */}
        <noscript>
          <style>{PRINTED}</style>
        </noscript>
        <div className={s.guides}>
          <span dir="auto">{page.first.main}</span>
          <span className={s.folio}>{volume.items.indexOf(page.first) + 1}</span>
          <span dir="auto">{page.last.main}</span>
        </div>

        <div className={s.columns}>
          {volume.items.map((e) =>
            e.kind === 'see' ? (
              <p key={e.id} className={`${s.see} ${page.on.has(e.id) ? '' : s.away}`} dir="auto">
                <b className={s.main}>
                  <Marked text={e.main} looked={looked} />
                </b>
                , <i>see</i>{' '}
                {e.refs.map((r, i) => (
                  <span key={r.to}>
                    {i > 0 && ', '}
                    <Ref {...r} nth={byId.get(r.to)?.nth} looked={looked} />
                  </span>
                ))}
              </p>
            ) : (
              <Entry key={e.id} entry={e} open={e === current} on={page.on.has(e.id)} looked={looked} volume={volume} headRef={headRef} />
            )
          )}
          {page.ends && (
            <p className={s.end} dir="ltr">
              <i>End of the volume.</i> It holds {volume.tally.length > 1 ? `${volume.tally.slice(0, -1).join(', ')} and ${volume.tally[volume.tally.length - 1]}` : volume.tally[0]}.
            </p>
          )}
        </div>
      </main>

      {volume.thumbs.length > 1 && (
        <nav className={s.edge} aria-label="Thumb index">
          <div className={s.thumbs}>
            {volume.thumbs.map((t) => (
              <a key={t.a} href={`#${t.ids[0]}`} aria-current={t.ids.includes(current.id) ? 'true' : undefined} aria-label={`${t.a === t.b ? t.a : `${t.a} to ${t.b}`}: ${byId.get(t.ids[0]).main}`}>
                {t.a}
                {t.a !== t.b && <small>{t.b}</small>}
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
