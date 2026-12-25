// The box lid: the finished picture small, which is also the map; handwritten notes; and, printed on
// its side, how to get in touch.
import { memo } from 'react'
import { ORDER, sectionOf } from './plan'
import { Band, Print, Strip } from './Print'
import s from './lid.module.css'

const NAMES = { starter: 'Start', about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', notes: 'Also' }

const Little = memo(function Little({ c, px, done }) {
  return c.parts.map((p, i) => (
    <div key={i} className={s.part} data-done={done || undefined} style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>
      {p.items ? (
        <>
          <Band part={p} />
          <Strip part={p} />
        </>
      ) : (
        <Print c={c} px={px} />
      )}
    </div>
  ))
})

function Picture({ plan, st, px, engine, width, height, after }) {
  const k = Math.min(width / plan.W, height / plan.H)
  const secs = ORDER.filter((x) => plan.all.some((c) => c.sec === x))
  return (
    <div className={s.picture} style={{ width: plan.W * k, height: plan.H * k }}>
      <div className={s.small} style={{ width: plan.W, height: plan.H, transform: `scale(${k})` }} aria-hidden="true">
        {plan.all.map((c) => (
          <Little key={c.id} c={c} px={px} done={st.done.has(c.id)} />
        ))}
      </div>
      <nav aria-label="Parts of the picture" className={s.regions}>
        {secs.map((sec) => {
          let boxes = sectionOf(plan, sec).flatMap((c) => c.parts)
          if (sec === 'skills') boxes = boxes.filter((b) => b.side === boxes[0].side)
          const x = Math.min(...boxes.map((b) => b.x))
          const y = Math.min(...boxes.map((b) => b.y))
          const w = Math.max(...boxes.map((b) => b.x + b.w)) - x
          const h = Math.max(...boxes.map((b) => b.y + b.h)) - y
          return (
            <button
              key={sec}
              type="button"
              style={{ left: x * k, top: y * k, width: w * k, height: h * k }}
              onClick={() => {
                engine.section(sec)
                after?.()
              }}
            >
              <span className={sec === 'starter' ? s.hush : undefined}>{NAMES[sec]}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

function Actions({ plan, st, engine, after }) {
  const all = plan.all.every((c) => st.done.has(c.id))
  const go = (fn) => () => {
    fn()
    after?.()
  }
  return (
    <div className={s.actions}>
      {st.closed ? (
        <button type="button" onClick={go(engine.breakUp)}>
          Break it up
        </button>
      ) : (
        <button type="button" onClick={go(engine.finishAll)}>
          {all ? 'Push together' : 'Finish all'}
        </button>
      )}
      <button type="button" onClick={go(st.back ? engine.lean : engine.stand)}>
        {st.back ? 'Lean in' : 'Stand back'}
      </button>
    </div>
  )
}

function Contact({ list }) {
  if (!list.length) return null
  return (
    <section className={s.contact} aria-label="Contact">
      <h2>Contact</h2>
      <ul>
        {list.map((c, i) => (
          <li key={i}>
            <a href={c.url} target={c.url.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
              <span>{c.what}</span>
              <b dir="auto">{c.text}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

// whatever was not cut into pieces is listed here
function rest(m) {
  const out = []
  if (m.moreProjects.length)
    out.push({
      text: `${m.moreProjects.length} more project${m.moreProjects.length > 1 ? 's' : ''}`,
      names: m.moreProjects.map((p) => p.name),
      sheet: { title: 'More projects', items: m.moreProjects.map((p) => ({ name: p.name, sub: [p.when, p.keywords.join(', ')].filter(Boolean).join(' · '), texts: p.texts, said: p.said, url: p.url })) },
    })
  if (m.moreSkills.length)
    out.push({
      text: `${m.moreSkills.length} more skill${m.moreSkills.length > 1 ? 's' : ''}`,
      names: m.moreSkills.map((k) => k.name),
      sheet: { title: 'More skills', items: [{ texts: m.moreSkills.map((k) => k.name) }] },
    })
  if (m.moreSchools.length)
    out.push({
      text: 'Earlier study',
      names: m.moreSchools.map((e) => e.what),
      sheet: { title: 'Earlier study', items: m.moreSchools.map((e) => ({ name: e.what, sub: [e.at, e.when].filter(Boolean).join(', '), url: e.url })) },
    })
  return out
}

function Rest({ m, onSheet }) {
  const list = rest(m)
  if (!list.length) return null
  return (
    <ul className={s.rest}>
      {list.map((r) => (
        <li key={r.text}>
          <button type="button" onClick={() => onSheet(r.sheet)}>
            {r.text}
          </button>
          <span dir="auto">{r.names.join(', ')}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Lid({ m, plan, st, engine, px, dock, onSheet }) {
  const count = plan.pieces.length
  const all = plan.all.every((c) => st.done.has(c.id))
  const tip = st.closed
    ? 'That is the whole picture.'
    : all
      ? 'All there. Push it together.'
      : plan.phone
        ? st.held
          ? 'Now tap its gap.'
          : 'Pick a part below. Tap a piece, then its gap.'
        : plan.mode === 'tablet'
          ? 'Drag a piece up to its neighbour.'
          : 'Drag a piece to its neighbour and it clicks in. Drag the wood to move about.'

  if (plan.phone) {
    const secs = ORDER.filter((x) => plan.all.some((c) => c.sec === x))
    const first = m.contact[0]
    const lid = (close) => (
      <div className={s.inside}>
        <Picture plan={plan} st={st} px={px} engine={engine} width={Math.min(310, window.innerWidth - 76)} height={330} after={close} />
        <p className={s.tip}>{tip}</p>
        <Actions plan={plan} st={st} engine={engine} after={close} />
        <Rest m={m} onSheet={onSheet} />
        <Contact list={m.contact} />
      </div>
    )
    return (
      <aside ref={dock} className={s.dock} aria-label="Box lid" data-ui="">
        <div className={s.edge}>
          {first && (
            <a className={s.printed} href={first.url}>
              <span className={s.unseen}>{first.what}</span>
              <b dir="auto">{first.text}</b>
            </a>
          )}
          <button type="button" className={s.open} onClick={() => onSheet({ title: 'The box lid', lid: lid(() => onSheet(null)) })}>
            {m.contact.length > 1 ? 'Lid and contacts' : 'The box lid'}
          </button>
        </div>
        <p className={s.tip}>{tip}</p>
        <nav className={s.chips} aria-label="Sections" data-scroll="">
          {secs.map((sec) => (
            <button key={sec} type="button" onClick={() => engine.section(sec)}>
              {NAMES[sec]}
            </button>
          ))}
        </nav>
      </aside>
    )
  }

  return (
    <aside ref={dock} className={plan.mode === 'desktop' ? s.lid : s.flat} aria-label="Box lid" data-ui="" data-scroll={plan.mode === 'desktop' ? '' : undefined}>
      <div className={s.top}>
        <Picture plan={plan} st={st} px={px} engine={engine} width={plan.mode === 'desktop' ? 284 : 300} height={plan.mode === 'desktop' ? 230 : 176} />
        <div className={s.notes}>
          <p className={s.count}>{count} pieces</p>
          <p className={s.tip}>{tip}</p>
          <Actions plan={plan} st={st} engine={engine} />
          <Rest m={m} onSheet={onSheet} />
        </div>
      </div>
      {m.contact.length > 0 && (
        <div className={s.side} data-scroll="">
          <Contact list={m.contact} />
        </div>
      )}
    </aside>
  )
}
