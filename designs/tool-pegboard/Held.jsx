// Something held up to the light: the full text of a note, a docket, a ticket or a tag, on its own paper.
import { useEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import { Linked, Points } from './Clipboard'
import { Piece } from './Drawn'
import s from './held.module.css'

function About({ m }) {
  return (
    <>
      <h2>{m.name}</h2>
      {m.about.map((b, i) => (
        <section key={i} dir="auto">
          {b.title && <h3>{b.title}</h3>}
          {b.text.map((t, k) => (
            <p key={k}>{t}</p>
          ))}
        </section>
      ))}
    </>
  )
}

function Jobs({ m, at }) {
  const here = useRef(null)
  useEffect(() => {
    if (at > 0) here.current?.scrollIntoView({ block: 'start' })
  }, [at])
  return (
    <>
      <h2 className={s.stencil}>Experience</h2>
      <ol className={s.jobs}>
        {m.jobs.map((j, i) => (
          <li key={j.id} ref={i === at ? here : null}>
            <p className={s.when}>
              <bdi dir="ltr">{j.when}</bdi>
            </p>
            <h3 dir="auto">
              <Linked href={!j.where && j.url}>{j.title}</Linked>
            </h3>
            {j.where && (
              <p className={s.where} dir="auto">
                <Linked href={j.url}>{j.where}</Linked>
              </p>
            )}
            <div dir="auto">
              <Points body={j.body} />
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

function Ticket({ piece }) {
  return (
    <>
      <div className={s.head}>
        <div>
          <p className={s.when}>
            <bdi dir="ltr">{piece.aside || piece.when}</bdi>
          </p>
          <h2 dir="auto">{piece.title}</h2>
        </div>
        <Piece name={piece.shape} />
      </div>
      <div dir="auto">
        <Points body={piece.body} />
      </div>
      {piece.keywords.length > 0 && (
        <p className={s.filed} dir="auto">
          {piece.keywords.join(', ')}
        </p>
      )}
      {piece.url && (
        <p>
          <a className={s.link} href={piece.url}>
            {plainUrl(piece.url)}
          </a>
        </p>
      )}
    </>
  )
}

function Used({ skill, onGo }) {
  return (
    <>
      {skill.group && <p className={s.when}>{skill.group}</p>}
      <h2 dir="auto">{skill.name}</h2>
      <p className={s.lead}>Used at</p>
      <ul className={s.places}>
        {skill.places.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onGo(p)}>
              <b dir="auto">{p.name}</b>
              {p.when && <bdi dir="ltr">{p.when}</bdi>}
            </button>
            {p.quote && <p dir="auto">{p.quote}</p>}
            {p.filed && <p dir="auto">Filed under {p.filed}</p>}
          </li>
        ))}
      </ul>
    </>
  )
}

export default function Held({ m, what, onClose, onGo }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    el?.scrollTo(0, 0)
  }, [what])
  const { kind } = what
  const piece = kind === 'piece' && m.pieces.find((p) => p.id === what.id)
  return (
    <dialog
      ref={ref}
      className={s.held}
      data-kind={kind}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-label={kind === 'about' ? 'About' : kind === 'jobs' ? 'Experience' : piece ? piece.title : what.skill.name}
    >
      <div className={s.paper}>
        <button type="button" className={s.close} onClick={() => ref.current.close()}>
          Put it back
        </button>
        <div className={s.text} key={what.id || kind}>
          {kind === 'about' && <About m={m} />}
          {kind === 'jobs' && <Jobs m={m} at={what.at} />}
          {piece && <Ticket piece={piece} />}
          {kind === 'skill' && <Used skill={what.skill} onGo={onGo} />}
        </div>
      </div>
    </dialog>
  )
}
