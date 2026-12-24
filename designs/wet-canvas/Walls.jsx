import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { host } from '../../lib/format'
import InPaint from './InPaint'
import Painting from './Painting'
import { kites, smallWork, studies, tones, unfinished } from './paintings'
import s from './wet.module.css'

/* ---------- life outside work ---------- */
export function Outside({ P, text, interests }) {
  const n = interests.length ? Math.min(interests.length, 6) : 3
  const strokes = useMemo(() => kites(P, n), [P, n])
  return (
    <section id="outside" className={s.outside}>
      <div className={s.sky} style={{ '--k': n }}>
        <Painting strokes={strokes} clear className={s.kites} label={`${n === 1 ? 'A painted kite' : `${n} painted kites`} on a yellow wall.`} />
        {interests.length > 0 && (
          <ul className={s.interests}>
            {interests.map(([name, more], i) => (
              <li key={i}>
                {name}
                {more && <i> {more}</i>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={s.outsideText}>
        <h2>Outside work</h2>
        {text.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>
    </section>
  )
}

/* ---------- small works ---------- */
function Small({ P, work, piece }) {
  const strokes = useMemo(() => smallWork(P, piece), [P, piece])
  return (
    <li>
      <div className={s.piece}>
        <span className={s.frame} style={{ '--ratio': piece.ratio }}>
          <Painting strokes={strokes} long={900} className={s.fill} label={`${piece.label}, painted for ${work.name}.`} />
        </span>
      </div>
      <div className={s.label}>
        <h3>{work.name}</h3>
        {work.when && <p className={s.when}>{work.when}</p>}
        {work.description && <p className={s.body}>{work.description}</p>}
        {work.highlights.length > 0 && (
          <ul className={s.points}>
            {work.highlights.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
        {work.keywords.length > 0 && <p className={s.medium}>{work.keywords.join(', ')}</p>}
        {work.url && (
          <p>
            <a className={s.go} href={work.url} aria-label={`See ${work.name} at ${host(work.url)}`}>
              See it at {host(work.url)}
            </a>
          </p>
        )}
      </div>
    </li>
  )
}

export function Works({ P, hung, listed }) {
  const pieces = useMemo(() => studies(hung.map((w) => w.name)), [hung])
  return (
    <section id="work" className={s.works}>
      <h2>
        <InPaint c={P.VER} seed={3}>
          Small works
        </InPaint>
      </h2>
      <ul className={s.hang} data-count={Math.min(hung.length, 3)}>
        {hung.map((w, i) => (
          <Small key={i} P={P} work={w} piece={pieces[i]} />
        ))}
      </ul>
      {listed.length > 0 && (
        <div className={s.store}>
          <h3>In the store room</h3>
          <ul>
            {listed.map((w, i) => (
              <li key={i}>
                <b>{w.url ? <a href={w.url}>{w.name}</a> : w.name}</b>
                {w.when && <i> {w.when}</i>}
                {w.description && <p>{w.description}</p>}
                {w.highlights.map((t, k) => (
                  <p key={k}>{t}</p>
                ))}
                {w.keywords.length > 0 && (
                  <p>
                    <i>{w.keywords.join(', ')}</i>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/* ---------- the side project ---------- */
export function Side({ P, side }) {
  const strokes = useMemo(() => unfinished(P, side.name), [P, side.name])
  return (
    <section id="side" className={s.side}>
      <div className={s.unfinished}>
        <Painting strokes={strokes} clear className={s.fill} label="A long abstract picture that is only painted on one half. The rest is still pencil." />
      </div>
      <div className={s.sideText}>
        <div>
          <p className={s.when}>Still on the easel</p>
          <h2 data-long={side.name.length > 28 || undefined}>{side.url ? <a href={side.url}>{side.name}</a> : side.name}</h2>
        </div>
        {side.description && <p>{side.description}</p>}
      </div>
    </section>
  )
}

/* ---------- the pigment chart ---------- */
function Family({ P, skill, i }) {
  const names = skill.keywords.length ? skill.keywords : [skill.name]
  const n = names.length
  // one stroke for each swatch, wherever the row has put it
  const strokes = useCallback(
    ({ w, h, host: el }) => {
      const box = el.getBoundingClientRect()
      return [...el.parentElement.querySelectorAll('[data-swatch]')].map((q, k) => {
        const b = q.getBoundingClientRect()
        const y = (b.top - box.top + b.height / 2) / h
        const x0 = (b.left - box.left + b.height * 0.08) / w
        const x1 = (b.right - box.left - b.height * 0.24) / w
        const tilt = (k % 2 ? 1 : -1) * 0.035 * (b.height / h)
        return { p: [[x0, y + tilt], [(x0 + x1) / 2, y - tilt], [x1, y + tilt]], r: (b.height * 0.44) / h, c: tones(P, i, k, n), at: k * 0.16, d: 0.45, dry: 0.55, body: 1.1, seed: i * 1.7 + k * 2.3 }
      })
    },
    [P, i, n]
  )
  return (
    <div className={s.family}>
      <h3>{skill.name}</h3>
      <div className={s.row}>
        <Painting strokes={strokes} clear className={s.fill} />
        <ul>
          {names.map((t, k) => (
            <li key={k}>
              <span data-swatch="" className={s.swatch} />
              {skill.keywords.length > 0 && t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function Chart({ P, skills }) {
  return (
    <section id="skills" className={s.chart}>
      <h2>
        <InPaint c={P.PRU} seed={5}>
          On the palette
        </InPaint>
      </h2>
      <div>
        {skills.map((k, i) => (
          <Family key={i} P={P} skill={k} i={i} />
        ))}
      </div>
    </section>
  )
}

/* ---------- the last wall: whatever the visitor did to the canvas at the top ---------- */
export function LastWall({ canvasApi, name, where, links }) {
  const frame = useRef(null)
  const canvas = useRef(null)
  const [state, setState] = useState('bare') // bare, touched, or dry when nobody can paint here

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        const api = canvasApi.current
        if (!e.isIntersecting || !api?.copy) return
        api.copy(canvas.current)
        setState(api.dry ? 'dry' : api.touched ? 'touched' : 'bare')
      },
      { rootMargin: '200px 0px' }
    )
    io.observe(frame.current)
    return () => io.disconnect()
  }, [canvasApi])

  const keep = () =>
    canvas.current.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'untitled.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    })

  const mine = state === 'touched'
  return (
    <section id="contact" className={s.last}>
      <figure className={s.yours}>
        <div ref={frame} className={s.yoursFrame}>
          <canvas ref={canvas} width="1280" height="800" role="img" aria-label="A copy of the painting from the top of the page" />
        </div>
      </figure>
      <div className={s.lastText}>
        <h2>
          <bdi>{state === 'dry' ? 'The last piece.' : mine ? 'The last piece is yours.' : 'The last piece could be yours.'}</bdi>
        </h2>
        <div className={s.label}>
          <p className={s.body}>
            <i>Untitled</i>, {mine ? `by you and ${name}` : state === 'dry' ? name : 'unfinished'}
          </p>
          <p>
            <bdi>
              {state === 'dry'
                ? 'The canvas from the top of the page.'
                : mine
                  ? 'This is the canvas from the top of the page, with everything you did to it.'
                  : 'This is the canvas from the top of the page, and nobody has touched it yet.'}
            </bdi>
          </p>
          {links.length > 0 && (
            <dl className={s.links}>
              {links.map(([k, text, href], i) => (
                <div key={i}>
                  <dt>{k}</dt>
                  <dd>
                    <a href={href}>{text}</a>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className={s.keep}>
            {mine ? (
              <button type="button" onClick={keep}>
                Take it home
              </button>
            ) : (
              <a href="#top">Back to the {state === 'dry' ? 'first' : 'wet'} canvas</a>
            )}
          </p>
        </div>
      </div>
      <footer>
        <p>{[name, where].filter(Boolean).join(', ')}</p>
      </footer>
    </section>
  )
}
