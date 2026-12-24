import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Atkinson_Hyperlegible_Next, Covered_By_Your_Grace, Nanum_Pen_Script, Noto_Naskh_Arabic, Noto_Sans, Noto_Sans_Hebrew } from 'next/font/google'
import { Leads } from './Sketch'
import { DoodleLayer, Tray, createDoodles, useDrawing } from './Doodle'
import { KINDS } from './pages'
import { bind, script } from './model'
import { bootScript, useBook } from './useBook'
import s from './sketchbook.module.css'

const hand = Covered_By_Your_Grace({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--hand' })
const note = Nanum_Pen_Script({ subsets: ['latin'], weight: '400', variable: '--note' })
const plain = Atkinson_Hyperlegible_Next({ subsets: ['latin', 'latin-ext'], weight: 'variable', variable: '--plain' })
// for writing neither hand can do. Fetched only when a page uses the script.
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari', 'vietnamese'], weight: 'variable', variable: '--noto', preload: false })
const arabic = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--noto-arabic', preload: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--noto-hebrew', preload: false })
const FONTS = [hand, note, plain, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['blue', 'red', 'yellow', 'mat']

// Two facing pages. In the book each is one side of a leaf; on a phone the two together
// are one sheet of a pad, drawing above and writing below.
const Spread = memo(function Spread({ spread, i, store, shape, pad, rtl }) {
  return (
    <section className={s.spread} style={{ '--row': i + 1 }} aria-label={spread.title}>
      <div className={s.binder} data-binder>
        <div className={s.sheet}>
          <span className={s.rings} aria-hidden="true" />
          {['L', 'R'].map((side) => {
            const page = spread[side]
            const Body = KINDS[page.kind]
            return (
              <div key={side} className={s.hold} data-hold data-side={side} data-i={i} style={{ '--z': side === 'R' ? 100 - i * 2 : i * 2 }} data-first={i === 0 || undefined} data-blank={page.kind === 'blank' || undefined}>
                <article className={s.page} data-page={page.id} data-side={side} data-kind={page.kind}>
                  <span className={s.holes} aria-hidden="true" />
                  <div className={s.content} data-roomy={page.roomy}>
                    <div className={s.fit} data-fit={['title', 'flow', 'plan'].includes(page.kind) || undefined}>
                      <Body page={page} rtl={rtl} pad={pad} />
                    </div>
                    {page.over && (
                      <span className={s.over} aria-hidden="true">
                        over
                      </span>
                    )}
                  </div>
                  <DoodleLayer store={store} id={`${shape}:${page.id}`} />
                  <i className={s.shade} data-shade aria-hidden="true" />
                </article>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
})

function Corner({ side, api, go, spread }) {
  const held = useRef(false)
  const drop = () => {
    if (held.current) api.current.drop?.()
    held.current = false
  }
  return (
    <button
      type="button"
      className={s.corner}
      data-side={side > 0 ? 'R' : 'L'}
      aria-label={side > 0 ? 'Next page' : 'Previous page'}
      onPointerEnter={(e) => e.pointerType !== 'touch' && api.current.peek?.(side, true)}
      onPointerLeave={() => !held.current && api.current.peek?.(side, false)}
      onPointerDown={(e) => {
        if (e.button || !api.current.grab?.(side, e)) return
        held.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => held.current && api.current.pull(e)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onClick={(e) => (e.detail === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) && go(spread + side)}
    />
  )
}

const never = () => () => {}

export default function Sketchbook({ resume, settings }) {
  const root = useRef(null)
  const nav = useRef(null)
  const { spreads, rtl } = useMemo(() => bind(resume, settings), [resume, settings])
  const [store] = useState(createDoodles)
  const [tool, setTool] = useState(null)
  const [open, setOpen] = useState(false)
  // only in the built HTML: it has to run before React does
  const boot = useSyncExternalStore(never, () => false, () => true)
  const { track, flap, shadow, api, mode, pad, spread, go } = useBook(root, spreads.length, rtl)
  // a page has another shape in each layout, so each keeps its own doodles
  const shape = pad ? 'pad' : mode
  useDrawing(root, store, tool, shape)

  const colours = useMemo(() => Object.fromEntries(COLOURS.filter((k) => HEX.test(settings?.colors?.[k])).map((k) => [`--${k}`, settings.colors[k]])), [settings])
  // Set by hand rather than through React, which must leave the scale on this element alone.
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--mat')
    return () => {
      document.body.style.background = before
    }
  }, [colours])

  // on the pad the tabs are a strip that scrolls, across on a phone and down on a tablet: keep the current one in sight
  useEffect(() => {
    const el = nav.current?.children[spread]
    if (mode === 'stack' && el) nav.current.scrollTo({ left: el.offsetLeft - nav.current.clientWidth / 2 + el.offsetWidth / 2, top: el.offsetTop - nav.current.clientHeight / 2 + el.offsetHeight / 2 })
  }, [spread, mode])

  const openPages = useMemo(() => {
    const now = spreads[Math.min(spread, spreads.length - 1)]
    const names = mode === 'stack' ? ['the drawing', 'the writing'] : rtl ? ['the right page', 'the left page'] : ['the left page', 'the right page']
    return ['L', 'R'].map((side, i) => [`${shape}:${now[side].id}`, names[i]])
  }, [spreads, spread, mode, shape, rtl])

  // tabs share the height of the page; the ones with only a number need less
  const tabs = useMemo(() => {
    const weight = (t) => (t.tab.length < 3 ? 1 : 1.55)
    const total = spreads.reduce((n, t) => n + weight(t), 0)
    const unit = Math.min(66, 772 / total)
    let y = 14
    return spreads.map((t) => {
      const h = unit * weight(t)
      const at = { ...t, y, h }
      y += h
      return at
    })
  }, [spreads])

  const last = spreads.length - 1
  return (
    <div ref={root} className={`${s.root} ${FONTS}`} style={colours} dir={rtl ? 'rtl' : 'ltr'} data-rtl={rtl || undefined} data-tool={tool || undefined} suppressHydrationWarning>
      {boot && <script dangerouslySetInnerHTML={{ __html: bootScript }} />}
      <Leads />
      <main ref={track} className={s.track} style={{ '--turns': last }}>
        <div className={s.stage}>
          <div className={s.book} data-book>
            <span className={s.edges} data-side="L" style={{ '--n': spread }} aria-hidden="true" />
            <span className={s.edges} data-side="R" style={{ '--n': last - spread }} aria-hidden="true" />
            {last > 0 && (
              <nav ref={nav} className={s.tabs} aria-label="Pages">
                {tabs.map((t, i) => (
                  <button key={t.id} type="button" style={{ '--y': `${t.y.toFixed(1)}px`, '--h': `${t.h.toFixed(1)}px` }} data-short={t.tab.length < 3 || undefined} data-turned={i <= spread || undefined} aria-current={i === spread ? 'page' : undefined} aria-label={t.title} title={t.title} onClick={() => go(i)}>
                    <span data-script={script(t.tab) || undefined}>{t.tab}</span>
                  </button>
                ))}
              </nav>
            )}
            {spreads.map((sp, i) => (
              <Spread key={sp.id} spread={sp} i={i} store={store} shape={shape} pad={pad} rtl={rtl} />
            ))}
            <span ref={shadow} className={s.cast} aria-hidden="true">
              <i />
            </span>
            <span className={s.wire} data-wire aria-hidden="true" />
            {spread > 0 && <Corner side={-1} api={api} go={go} spread={spread} />}
            {spread < last && <Corner side={1} api={api} go={go} spread={spread} />}
          </div>
        </div>
      </main>
      <div ref={flap} className={s.flap} aria-hidden="true">
        <div>
          <i className={s.shade} data-shade />
        </div>
      </div>
      <Tray tool={tool} setTool={setTool} store={store} open={open} setOpen={setOpen} pages={openPages} touch={mode === 'stack'} pad={pad} />
    </div>
  )
}
