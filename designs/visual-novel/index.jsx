import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import Backdrop from './Backdrop'
import Strip from './Strip'
import Transcript from './Transcript'
import { fonts } from './fonts'
import { luminance } from './gouache'
import { COLORS } from './places'
import { FEW, chapters, tell } from './story'
import s from './novel.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const AGAIN = { text: 'What else would you like to know?' }
const DISSOLVE = 300 // half of the 600 milliseconds between two places

/* ---------- where the conversation is ---------- */

const begin = (story) => ({ id: 'hello', part: 0, line: 0, list: false, page: 0, asked: [], log: [{ id: 'hello', lines: [story.scenes.hello.parts[0][0]] }] })

const spoken = (state, line) => {
  const last = state.log[state.log.length - 1]
  return [...state.log.slice(0, -1), { ...last, lines: [...last.lines, line] }]
}

function reduce(state, action) {
  const { story } = action
  const lines = story.scenes[state.id]?.parts[state.part] || []
  switch (action.type) {
    case 'next':
      if (state.line >= lines.length - 1) return state
      return { ...state, line: state.line + 1, log: spoken(state, lines[state.line + 1]) }
    case 'skip': {
      let next = state
      while (next.line < lines.length - 1) next = { ...next, line: next.line + 1, log: spoken(next, lines[next.line + 1]) }
      return next
    }
    case 'go': {
      const scene = story.scenes[action.id]
      const marks = [scene.id, scene.parent, /^(work|table)-/.test(scene.id) && (scene.id.startsWith('work') ? 'work' : 'made')].filter(Boolean)
      return { ...state, id: scene.id, part: 0, line: 0, list: false, page: 0, asked: [...new Set([...state.asked, ...marks])], log: [...state.log, { id: scene.id, lines: [scene.parts[0][0]] }] }
    }
    case 'on': // the same scene, eight lines later
      return { ...state, part: state.part + 1, line: 0, log: spoken(state, story.scenes[state.id].parts[state.part + 1][0]) }
    case 'list': // the main questions, or the next four of them
      return { ...state, list: true, page: action.page }
    case 'begin':
      return begin(story)
    default:
      return state
  }
}

// The questions on offer: { asks: [ids], nav: [{ text, act }] }
function offer(state, story) {
  const { scenes, root, contact } = story
  const scene = scenes[state.id]
  const left = root.filter((id) => !state.asked.includes(id))
  const done = !left.length
  const main = [...left, ...root.filter((id) => state.asked.includes(id))]
  const on = state.part < scene.parts.length - 1 ? [{ text: 'Go on, I am listening.', act: { type: 'on' } }] : []
  const nav = scene.nav.map(([text, id]) => ({ text, act: { type: 'go', id } }))
  const reach = contact.length && !done ? [{ text: 'How do I reach you?', act: { type: 'go', id: 'reach' } }] : []

  if (scene.menu === 'contact' && !state.list) {
    return { on, asks: [], links: contact, nav: [...(root.length ? [{ text: done ? 'Ask me again' : 'Another question', act: { type: 'list', page: 0 } }] : []), { text: 'Start over', act: { type: 'begin' } }] }
  }
  if (Array.isArray(scene.menu) && !state.list) {
    const others = scene.menu.filter((id) => id !== state.id)
    return { on, asks: others, nav: [...nav, { text: others.length || nav.length ? 'Something else' : 'Ask something else', act: { type: 'list', page: 0 } }] }
  }
  const last = Math.max(0, Math.ceil(main.length / FEW) - 1)
  const page = Math.min(state.page, last)
  const asks = main.slice(page * FEW, page * FEW + FEW)
  // when every question has been put there is one more
  if (done && page === 0) asks.push('end')
  return { on, asks, nav: [...(last ? [{ text: page < last ? 'Something else' : 'The first questions', act: { type: 'list', page: page < last ? page + 1 : 0 } }] : []), ...reach] }
}

/* ---------- parts of the page ---------- */

const Tick = () => (
  <svg className={s.tick} viewBox="0 0 20 16" aria-hidden="true">
    <path d="M2 8.6 L7.4 14 L18 2" />
  </svg>
)

const Said = ({ line }) => (
  <>
    <p className={s.line} dir="auto">
      {line.text}
      {line.link && (
        <>
          {' '}
          <a href={line.link.href} dir="ltr">
            {line.link.text}
          </a>
        </>
      )}
    </p>
    {line.rows && (
      <dl className={s.rows}>
        {line.rows.map(([name, text], i) => (
          <div key={i}>
            <dt dir="auto">{name}</dt>
            <dd dir="auto">{text}</dd>
          </div>
        ))}
      </dl>
    )}
  </>
)

// A panel over the scene: the log, or the contents. The browser keeps the focus in it and gives it back.
function Panel({ title, onClose, children, foot }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className={s.panel} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose() }}>
      <div className={s.sheet}>
        <Strip w={640} h={680} seed={31} rag={8} wave={2} hair={8} />
        <header>
          <h2>{title}</h2>
          <button type="button" className={s.close} onClick={onClose}>
            Close
          </button>
        </header>
        <div className={s.scroll} tabIndex={0} role="group" aria-label={title}>
          {children}
        </div>
        {foot && <footer>{foot}</footer>}
      </div>
    </dialog>
  )
}

/* ---------- the page ---------- */

export default function VisualNovel({ resume, settings }) {
  const story = useMemo(() => tell(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(own[k] || '') ? own[k] : v]))
  }, [settings])

  const [state, send] = useReducer(reduce, story, begin)
  const [live, setLive] = useState(false) // false in the plain HTML, where the transcript is
  const [text, setText] = useState(false) // reading it all as text
  const [opening, setOpening] = useState(false)
  const [veil, setVeil] = useState(false)
  const [picked, setPicked] = useState(null)
  const [panel, setPanel] = useState(null)
  const [hot, setHot] = useState(null)
  const box = useRef(null)
  const ask = useRef(null)
  const next = useRef(null)
  const touched = useRef(false)
  const timers = useRef([])
  const logEnd = useRef(null)

  const scene = story.scenes[state.id] || story.scenes.hello
  const lines = scene.parts[state.part] || scene.parts[0]
  const line = state.list ? AGAIN : lines[Math.min(state.line, lines.length - 1)]
  const more = state.line < lines.length - 1
  const { on, asks, links, nav } = useMemo(() => offer(state, story), [state, story])
  const act = useCallback((action) => send({ ...action, story }), [story])

  useLayout(() => {
    act({ type: 'begin' })
    setLive(true)
    if (settings?.opening !== false && !still()) setOpening(true)
  }, [act, settings])

  useEffect(() => {
    if (!opening) return
    const t = setTimeout(() => setOpening(false), 3000)
    return () => clearTimeout(t)
  }, [opening])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // what shows behind the page when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.box
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  const advance = () => {
    touched.current = true
    if (opening) return setOpening(false)
    if (more && !picked) act({ type: 'next' })
  }

  // Puts a question. The answer is given in another place, reached through the colour of dusk.
  const choose = (action, key) => {
    if (picked) return
    touched.current = true
    setHot(null)
    if (action.type === 'list' || action.type === 'on') return act(action)
    if (still()) return act(action)
    setPicked(key)
    const later = (ms, f) => timers.current.push(setTimeout(f, ms))
    later(140, () => setVeil(true))
    later(150 + DISSOLVE, () => {
      act(action)
      setPicked(null)
      // the new place is painted while the dusk covers it
      requestAnimationFrame(() => requestAnimationFrame(() => setVeil(false)))
    })
  }

  // The focus follows the conversation: to "Next" while there is more to hear, else to the questions,
  // from where Tab reaches the first of them. Never before the visitor has done something.
  useEffect(() => {
    if (!live || !touched.current || panel || text) return
    const el = more ? next.current : ask.current
    if (el && !(more && document.activeElement === el)) el.focus({ preventScroll: true })
  }, [live, more, state.id, state.part, state.list, state.page, panel, text])

  useEffect(() => {
    if (!live) return
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || text) return
      const key = e.key.toLowerCase()
      if (panel) return key === panel[0] && setPanel(null)
      const onButton = e.target.closest?.('button, a')
      if (key === ' ' || key === 'enter') {
        if (e.repeat) return e.preventDefault()
        if (onButton) return
        e.preventDefault()
        advance()
      } else if (key === 'l' || key === 'c') {
        e.preventDefault()
        touched.current = true
        setOpening(false)
        setPanel(key === 'l' ? 'log' : 'contents')
      } else if (/^[1-9]$/.test(key) && !more && !opening) {
        const id = asks[Number(key) - 1]
        if (id) {
          e.preventDefault()
          choose({ type: 'go', id }, id)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (panel === 'log') logEnd.current?.scrollIntoView({ block: 'end' })
  }, [panel])

  const jump = (action) => {
    setPanel(null)
    setOpening(false)
    choose(action, 'jump')
  }

  const style = { '--dusk': colors.dusk, '--light': colors.light, '--box': colors.box, '--text': colors.text, '--coral': colors.coral, '--sage': colors.sage }
  const read = (c) => (Math.abs(luminance(c) - luminance(colors.box)) > Math.abs(luminance(c) - luminance(colors.text)) ? colors.box : colors.text)
  style['--on-light'] = read(colors.light)
  style['--on-coral'] = read(colors.coral)
  style['--on-text'] = colors.box
  // the two paints that also colour words in the box: too close to it, and the words take the text colour
  const clear = (c) => (Math.max(luminance(c), luminance(colors.box)) + 0.05) / (Math.min(luminance(c), luminance(colors.box)) + 0.05) >= 4.5
  style['--say-coral'] = clear(colors.coral) ? colors.coral : colors.text
  style['--say-light'] = clear(colors.light) ? colors.light : colors.text

  const ready = !more && !opening
  const onList = state.list || scene.menu === 'root'
  const rows = [
    ...on.map((x, i) => ({ key: `on${i}`, label: x.text, action: x.act })),
    ...asks.map((id, i) => ({ key: id, n: i + 1, label: story.scenes[id].q, action: { type: 'go', id }, asked: state.asked.includes(id) && id !== 'end', last: id === 'end' })),
  ]

  return (
    <div className={`${s.novel} ${fonts}`} style={style} dir={story.rtl ? 'rtl' : undefined} data-live={live || undefined} data-text={text || undefined} data-opening={opening || undefined}>
      <noscript>
        <style>{`[data-vn-text]{animation:none!important;visibility:visible!important}`}</style>
      </noscript>

      <Transcript story={story}>
        {text && (
          <div className={s.tools}>
            <button type="button" onClick={() => setText(false)}>
              Back to the story
            </button>
            <button type="button" onClick={() => window.print()}>
              Print
            </button>
          </div>
        )}
      </Transcript>

      {live && !text && (
        <div
          className={s.stage}
          onClick={(e) => {
            if (e.target.closest('a, button') || String(window.getSelection())) return
            advance()
          }}
        >
          <Backdrop
            scene={scene}
            colors={colors}
            mirror={story.rtl}
            box={box}
            opening={opening}
            tags={ready && scene.table && !state.list && !picked ? { hot } : null}
            onTag={(i) => choose({ type: 'go', id: scene.menu[i] }, scene.menu[i])}
          />
          <div className={s.veil} data-down={veil || undefined} aria-hidden="true" />

          <header className={s.top}>
            <p className={s.corner}>
              <Strip w={260} h={44} seed={3} rag={6} />
              {scene.corner.map((t, i) => (
                <span key={i} dir="auto">
                  {t}
                </span>
              ))}
            </p>
            <div className={s.buttons}>
              {['log', 'contents'].map((p, i) => (
                <button key={p} type="button" aria-haspopup="dialog" aria-keyshortcuts={p[0]} onClick={() => { touched.current = true; setOpening(false); setPanel(p) }}>
                  <Strip w={110} h={48} seed={5 + i} rag={6} />
                  <span>{p}</span>
                </button>
              ))}
            </div>
          </header>

          <main className={s.lower} data-picked={picked ? '' : undefined}>
            <section ref={box} className={s.box}>
              <Strip w={1200} h={240} seed={21} rag={13} wave={3} hair={7} />
              <h1 className={s.tag} data-long={story.name.length > 34 || undefined} dir="auto">
                <Strip w={280} h={52} seed={9} rag={9} />
                <span>{story.name}</span>
              </h1>
              <div className={s.words}>
                {scene.q && !state.list && (
                  <h2 className={s.put} dir="auto">
                    {scene.q}
                  </h2>
                )}
                <div aria-live="polite" aria-atomic="true">
                  <div key={`${state.id}-${state.part}-${state.line}-${state.list}-${state.log.length}`} className={s.said}>
                    <Said line={line} />
                  </div>
                </div>
              </div>
              <div className={s.foot}>
                {lines.length > 1 && !state.list && (
                  <span className={s.count}>
                    <span className={s.sr}>Line </span>
                    {state.line + 1}/{lines.length}
                  </span>
                )}
                {more && (
                  <>
                    {lines.length - state.line > 2 && (
                      <button type="button" className={s.skip} onClick={() => { touched.current = true; setOpening(false); act({ type: 'skip' }) }}>
                        Skip
                      </button>
                    )}
                    <button ref={next} type="button" className={s.next} onClick={advance}>
                      Next
                      <svg viewBox="0 0 22 22" aria-hidden="true">
                        <path d="M2 2h8v8H2zM12 2h8v8h-8zM2 12h8v8H2zM12 12h8v8h-8z" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </section>

            {ready && (
              <div key={`${state.id}-${state.part}-${state.list}-${state.page}`} ref={ask} className={s.ask} role="group" aria-label={links ? 'Ways to reach me' : 'Ask'} tabIndex={-1}>
                {(links || rows).length > 0 && (
                  <ol>
                    {links
                      ? links.map(([kind, t, href], i) => (
                          <li key={i} style={{ '--i': i }}>
                            <a className={s.question} href={href}>
                              <Strip seed={40 + i} />
                              <small dir="auto">{kind}</small>
                              <span dir="ltr">{t}</span>
                            </a>
                          </li>
                        ))
                      : rows.map((r, i) => (
                          <li key={r.key} style={{ '--i': i }}>
                            <button
                              type="button"
                              className={s.question}
                              data-picked={picked === r.key || undefined}
                              data-asked={r.asked || undefined}
                              data-last={r.last || undefined}
                              aria-keyshortcuts={r.n ? String(r.n) : undefined}
                              onClick={() => choose(r.action, r.key)}
                              onPointerEnter={() => scene.table && !onList && setHot(r.n - 1)}
                              onPointerLeave={() => setHot(null)}
                              onFocus={() => scene.table && !onList && setHot(r.n - 1)}
                              onBlur={() => setHot(null)}
                            >
                              <Strip seed={40 + i} />
                              <kbd aria-hidden="true">{r.n || ''}</kbd>
                              <span dir="auto">{r.label}</span>
                              {r.asked && (
                                <>
                                  <Tick />
                                  <span className={s.sr}>, asked before</span>
                                </>
                              )}
                            </button>
                          </li>
                        ))}
                  </ol>
                )}
                {nav.length > 0 && (
                  <div className={s.nav}>
                    {nav.map((n, i) => (
                      <button key={n.text} type="button" style={{ '--i': (links || rows).length + i }} data-picked={picked === n.text || undefined} onClick={() => choose(n.act, n.text)}>
                        <Strip w={220} seed={60 + i} />
                        <span dir="auto">{n.text}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      )}

      {panel === 'log' && (
        <Panel title="Log" onClose={() => setPanel(null)}>
          {state.log.map((entry, i) => (
            <section key={i} className={s.entry}>
              <p className={s.place} dir="auto">
                {story.scenes[entry.id].corner.join(' / ')}
              </p>
              {story.scenes[entry.id].q && <h3 dir="auto">{story.scenes[entry.id].q}</h3>}
              {entry.lines.map((l, k) => (
                <Said key={k} line={l} />
              ))}
            </section>
          ))}
          <div ref={logEnd} />
        </Panel>
      )}

      {panel === 'contents' && (
        <Panel
          title="Contents"
          onClose={() => setPanel(null)}
          foot={
            <>
              <button type="button" onClick={() => { setPanel(null); setText(true); window.scrollTo(0, 0) }}>
                Read it all as text
              </button>
              <button type="button" onClick={() => jump({ type: 'begin' })}>
                Start over
              </button>
            </>
          }
        >
          <ol className={s.contents}>
            {[...chapters(story), ...(story.contact.length ? [{ ...story.scenes.reach, more: [] }] : [])].map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => jump({ type: 'go', id: c.id })}>
                  <span dir="auto">{c.q}</span>
                  <small>{c.short && !c.more.length ? c.corner[1] : c.corner[0]}</small>
                  {state.asked.includes(c.id) && (
                    <>
                      <Tick />
                      <span className={s.sr}>, asked before</span>
                    </>
                  )}
                </button>
                {c.more.length > 0 && (
                  <ul>
                    {c.more.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => jump({ type: 'go', id: m.id })}>
                          <span dir="auto">{m.short[0]}</span>
                          <small>{m.short[1]}</small>
                          {state.asked.includes(m.id) && (
                            <>
                              <Tick />
                              <span className={s.sr}>, asked before</span>
                            </>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  )
}
