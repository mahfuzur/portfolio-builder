import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Band, { Inks } from './Band'
import { fonts } from './fonts'
import { shift } from './ink'
import { makeModel, palette, sealText } from './model'
import { TitlePanel, WRITTEN } from './Passages'
import { farewell, grove, mountainRoad, spring, study, village } from './scenes'
import Seal, { Cut } from './Seal'
import { unroll } from './scroll'
import s from './handscroll.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Several scenes side by side, for the still bands
const row = (scenes) => {
  let x = 0
  const patches = scenes.flatMap((scene) => {
    const from = x
    x += scene.w
    return scene.patches.map((p) => shift(p, from))
  })
  return { patches, w: x }
}

export default function Handscroll({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  const colours = useMemo(() => palette(settings?.colors), [settings])
  const { title, parts, upright, lang } = model
  const seed = title.name
  // every scene is worked out once, on the build machine and again in the browser, from the same seed
  const scenes = useMemo(() => {
    const kept = {}
    const keep = (key, make) => (kept[key] = kept[key] || make())
    return {
      spring: () => keep('spring', () => spring(seed)),
      road: () => keep('road', () => mountainRoad(seed, parts.find((p) => p.kind === 'experience').jobs)),
      village: (i) => keep(`village${i}`, () => village(seed, i, i === parts.find((p) => p.kind === 'projects').works.length - 1)),
      grove: (i) => keep(`grove${i}`, () => grove(seed, i)),
      study: () => keep('study', () => study(seed)),
      farewell: () => keep('farewell', () => farewell(seed)),
    }
  }, [seed, parts])

  const root = useRef(null)
  const api = useRef(null)
  const kept = useRef({ painted: new Set(), part: -1, opened: false }) // outlives a change of writing direction
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(-1)
  const [down, setDown] = useState(settings?.writing === 'down' || settings?.writing !== 'across')
  const standing = upright && down
  const rtl = model.rtl || standing

  useLayout(() => {
    setLive(true)
    // on paper the plain document is what is wanted
    const before = () => flushSync(() => setLive(false))
    const after = () => setLive(true)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colours.table
    return () => {
      document.body.style.background = before
    }
  }, [colours])

  useLayout(() => {
    if (!live) return
    api.current = unroll(root.current, { scenes, seed, colours: colours.brush, rtl, standing, opening: settings?.opening !== false, kept: kept.current, onPart: setAt })
    return () => api.current.stop()
  }, [live, scenes, seed, colours, rtl, standing, settings])

  const go = useCallback((e, i) => {
    if (!api.current || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault()
    window.history.replaceState(window.history.state, '', i < 0 ? window.location.pathname + window.location.search : e.currentTarget.hash)
    api.current.go(i)
  }, [])

  const bands = {
    about: () => scenes.spring(),
    experience: () => scenes.road(),
    projects: (p) => row(p.works.slice(0, 3).map((_, i) => scenes.village(i))),
    skills: (p) => row(p.columns.slice(0, 3).map((_, i) => scenes.grove(i))),
    education: () => scenes.study(),
    contact: () => scenes.farewell(),
  }

  return (
    <div ref={root} className={`${fonts} ${s.root}`} style={colours.css} data-live={live || undefined} data-standing={(live && standing) || undefined} dir={model.rtl ? 'rtl' : undefined}>
      <div className={s.table}>
        <p className={s.hint} aria-hidden="true" data-hint="">
          <span className={s.withMouse}>Drag the paper, turn the wheel, or use the arrow keys</span>
          <span className={s.withFinger}>Draw the paper along with a finger</span>
        </p>
        {live && upright && (
          <button type="button" className={s.turn} onClick={() => setDown(!down)}>
            {down ? 'Set the writing across' : 'Set the writing upright'}
          </button>
        )}

        <div className={s.scroll} data-scroll="">
          <main className={s.window} data-window="" dir={live ? (rtl ? 'rtl' : 'ltr') : undefined} tabIndex={live ? 0 : undefined} aria-label={live ? 'The scroll' : undefined}>
            <div className={s.paper} data-paper="" lang={lang}>
              <div className={s.end} aria-hidden="true" />
              <TitlePanel title={title} />
              {!live && <Inks />}
              {parts.map((p) => {
                const Part = WRITTEN[p.kind]
                return (
                  <section key={p.kind} id={p.kind} className={s.part} data-part={p.kind} aria-labelledby={`${p.kind}-title`}>
                    {!live && <Band scene={bands[p.kind](p)} />}
                    <Part {...p} units={p.kind === 'experience' ? scenes.road().w : undefined} trees={[62, 54, 66]} />
                  </section>
                )
              })}
              <div className={s.tail} aria-hidden="true" />
              <div className={s.end} aria-hidden="true" />
              {live && <div className={s.painting} data-painting="" aria-hidden="true" />}
            </div>
          </main>
          <div className={s.roller} data-roller="near" aria-hidden="true">
            <i />
          </div>
          <div className={s.roller} data-roller="far" aria-hidden="true">
            <i />
          </div>
        </div>

        {parts.length > 0 && (
          <nav className={s.nav} style={{ '--n': parts.length + 1 }} aria-label="Passages" dir={live && rtl ? 'rtl' : undefined}>
            <ol>
              <li>
                <a href="#top" onClick={(e) => go(e, -1)} aria-current={at < 0 ? 'location' : undefined} data-pressed="">
                  <Seal seed="title" className={s.mark}>
                    <b>{sealText(title.name)[0]}</b>
                  </Seal>
                  <span>Title</span>
                </a>
              </li>
              {parts.map((p, i) => (
                <li key={p.kind}>
                  <a href={`#${p.kind}`} onClick={(e) => go(e, i)} aria-current={i === at ? 'location' : undefined} data-mark={i}>
                    <Seal seed={p.kind} className={s.mark}>
                      <Cut kind={p.kind} />
                    </Seal>
                    <span>{p.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
    </div>
  )
}
