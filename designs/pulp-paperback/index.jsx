import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import Book from './Book'
import { Block, BookContext } from './Blocks'
import { BackCover, Brush, Cover } from './Cover'
import { fontVars } from './fonts'
import { bind } from './model'
import { FABRIC, moquette } from './moquette'
import blocks from './blocks.module.css'
import s from './pulp.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['page', 'ink', 'red', 'yellow', 'teal', 'crease']
const PLAIN = { inBook: false, focus: null, go: null }
const never = () => () => {}

export default function PulpPaperback({ resume, settings }) {
  const book = useMemo(() => bind(resume, settings), [resume, settings])
  // the built page is one long column under its cover; the book takes over once the browser can bind it
  const bound = useSyncExternalStore(never, () => true, () => false)
  const [live, setLive] = useState(false)
  const [large, setLarge] = useState(settings?.largePrint === true)
  const [focus, setFocus] = useState(null)
  const doc = useRef(null)
  const api = useRef(null)
  const sizeKey = `${book.storeKey}:large`

  const colours = useMemo(() => Object.fromEntries(COLOURS.filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]])), [settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = FABRIC
    return () => {
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    try {
      const kept = localStorage.getItem(sizeKey)
      if (kept) setLarge(kept === '1')
    } catch {
      // nothing kept: the setting stands
    }
  }, [sizeKey])
  const onLarge = (on) => {
    setLarge(on)
    try {
      localStorage.setItem(sizeKey, on ? '1' : '0')
    } catch {
      // it lasts as long as the page is open
    }
  }

  const onReady = useCallback(() => setLive(true), [])

  // an address ending in #chapter-2 opens the book there
  useEffect(() => {
    if (!live) return
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (id) api.current?.showSection(id, { still: true })
      window.scrollTo(0, 0)
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [live])

  const context = useMemo(
    () =>
      live
        ? {
            inBook: false,
            focus: null,
            go: (id, e) => {
              e.preventDefault()
              api.current?.showSection(id)
              doc.current?.querySelector(`#${CSS.escape(id)}`)?.focus({ preventScroll: true })
            },
          }
        : PLAIN,
    [live]
  )

  return (
    <div className={`${s.root} ${fontVars}`} style={{ ...colours, '--moquette': moquette }} dir={book.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-large={large || undefined}>
      <Brush />
      {bound && <Book book={book} large={large} onLarge={onLarge} focus={focus} api={api} onReady={onReady} />}

      {/* the whole text in reading order. Under the open book it stays for screen readers and the keyboard. */}
      <BookContext.Provider value={context}>
        <main
          ref={doc}
          className={s.doc}
          onFocus={(e) => {
            const key = e.target.dataset?.twin
            if (!live || !key) return
            setFocus(key)
            api.current?.showTwin(key)
          }}
          onBlur={() => setFocus(null)}
        >
          <header className={s.front}>
            <div className={s.closed}>
              <Cover book={book} doc />
            </div>
          </header>
          {book.sections.map((x) => (
            <article key={x.id} id={x.id} tabIndex={-1} className={`${s.section} ${blocks.text}`}>
              {x.blocks.map((b) => (
                <Block key={b.key} b={b} doc />
              ))}
            </article>
          ))}
          <footer className={s.end}>
            <div className={s.closed}>
              <BackCover book={book} doc />
            </div>
          </footer>
        </main>
      </BookContext.Provider>
    </div>
  )
}
