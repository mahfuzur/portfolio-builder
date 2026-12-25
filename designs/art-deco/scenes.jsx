import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { ROMAN, script } from './model'
import { Medallion, Rule, Sun } from './Frames'
import s from './deco.module.css'

const useIsoEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const Out = ({ href, children, ...rest }) => (
  <a href={href} {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })} {...rest}>
    {children}
  </a>
)
// A title in capitals where its script has them, and in weight and spacing where it has not.
const Title = ({ as: T = 'h3', text, className = '', href, ...rest }) => (
  <T className={`${s.title} ${className}`} data-script={script(text)} dir="auto" {...rest}>
    {href ? <Out href={href}>{text}</Out> : text}
  </T>
)
// Text sits flush against the side it is read from, in a column that is itself centred.
const Text = ({ lines, points = [], className = '' }) =>
  lines.length + points.length > 0 && (
    <div className={`${s.column} ${className}`}>
      {lines.map((t, i) => (
        <p key={i} dir="auto">{t}</p>
      ))}
      {points.length > 0 && (
        <ul className={s.points}>
          {points.map((p, i) => (
            <li key={i} dir="auto">{p}</li>
          ))}
        </ul>
      )}
    </div>
  )
const head = { tabIndex: -1, 'data-title': '' }

// ---- the name ----

// Where a name may be broken: at spaces, and after a hyphen.
const pieces = (name) => name.trim().split(/\s+/).flatMap((w, i) => (w.match(/[^-]+-?|-+/g) || [w]).map((t, j) => ({ t, gap: i > 0 && j === 0 })))
const join = (list) => list.map((p, i) => (p.gap && i ? ' ' : '') + p.t).join('')

// The most even way to set the pieces on `k` lines.
function lines(list, k, width) {
  if (k === 1) return [join(list)]
  let best = null
  for (let i = 1; i <= list.length - k + 1; i++) {
    const rest = lines(list.slice(i), k - 1, width)
    if (!rest) continue
    const all = [join(list.slice(0, i)), ...rest]
    const w = Math.max(...all.map(width))
    if (!best || w < best.w) best = { w, all }
  }
  return best?.all
}

// A long name first tightens its spacing, then breaks into centred lines.
function Name({ name, L }) {
  const ref = useRef(null)
  const [set, setSet] = useState(null)
  const kind = script(name)
  useIsoEffect(() => {
    if (!L) return
    let on = true
    const fit = () => {
      if (!on || !ref.current) return
      const room = ref.current.clientWidth
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx || !room) return
      const css = getComputedStyle(ref.current)
      ctx.font = `${css.fontWeight} 100px ${css.fontFamily}`
      const list = pieces(name).slice(0, 14)
      const rest = pieces(name).slice(14)
      if (rest.length) list[list.length - 1] = { ...list[list.length - 1], t: join([list[list.length - 1], ...rest]) }
      const [max, good] = L.phone ? [60, 44] : L.tablet ? [76, 42] : [92, 54]
      const low = L.H < 600 ? 0.6 : 1
      let best = null
      for (let k = 1; k <= Math.min(L.phone ? 4 : 3, list.length); k++) {
        for (const space of kind === 'joined' ? [0] : k === 1 ? [0.2, 0.13, 0.08] : [0.16, 0.08]) {
          const width = (t) => ctx.measureText(t.toUpperCase()).width / 100 + [...t].length * space
          const all = lines(list, k, width)
          if (!all) continue
          const size = Math.min(max, (room / Math.max(...all.map(width))) * 0.985) * low
          if (!best || size > best.size * 1.12) best = { all, size, space }
          if (size >= good * low) return setSet({ all, size, space })
        }
      }
      setSet(best)
    }
    fit()
    document.fonts?.ready.then(fit)
    return () => {
      on = false
    }
  }, [name, L, kind])

  const all = set?.all || name.trim().split(/\s+/)
  const longest = Math.max(...all.map((t) => [...t].length))
  return (
    <h1
      ref={ref}
      className={s.name}
      data-script={kind}
      dir="auto"
      style={set ? { fontSize: `${set.size.toFixed(1)}px`, letterSpacing: `${set.space}em`, '--space': `${set.space}em` } : { '--n': longest }}
      {...head}
    >
      {all.map((t, i) => (
        <span key={i}>{t}{i < all.length - 1 && !t.endsWith('-') ? ' ' : ''}</span>
      ))}
    </h1>
  )
}

function Prologue({ scene, L }) {
  const { name, role, where, sentence, account, training } = scene
  return (
    <>
      <div className={s.card}>
        <div className={s.cardText}>
          {role && <p className={s.kicker} dir="auto">{role}</p>}
          <Name name={name} L={L} />
          <Rule />
          {sentence && <p className={s.sentence} dir="auto">{sentence}</p>}
          {where && <p className={s.where} dir="auto">{where}</p>}
        </div>
        <Sun className={s.sun} />
      </div>
      {(account.length > 0 || training.length > 0) && (
        <div className={s.account}>
          <Text lines={account} />
          {training.length > 0 && (
            <div className={s.box}>
              <h2 className={s.boxTitle}>Training</h2>
              <ul className={s.training}>
                {training.map((e, i) => (
                  <li key={i}>
                    <Title as="h3" text={e.course || e.place} className={s.small} href={e.course ? undefined : e.url || undefined} />
                    {e.course && e.place && <p dir="auto">{e.url ? <Out href={e.url} className={s.link}>{e.place}</Out> : e.place}</p>}
                    {e.years && <p className={s.years} dir="ltr">{e.years}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  )
}

const House = ({ job, years }) =>
  (job.house || (years && job.years)) && (
    <p className={s.house} dir="auto">
      {job.house && (job.url ? <Out href={job.url} className={s.link}>{job.house}</Out> : <span>{job.house}</span>)}
      {years && job.years && <span className={s.years} dir="ltr">{job.years}</span>}
    </p>
  )

function Act({ scene, id }) {
  const { jobs, earlier, label, years } = scene
  const one = jobs.length === 1 ? jobs[0] : null
  const before = earlier && (
    <div className={s.earlier}>
      <h3 className={s.boxTitle}>Earlier engagements</h3>
      <ul>
        {earlier.jobs.map((j, i) => (
          <li key={i}>
            <span dir="auto">{[j.title, j.house].filter(Boolean).join(', ')}</span>
            {j.years && <span className={s.years} dir="ltr">{j.years}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
  return (
    <>
      {one ? (
        <>
          <h2 className={s.act} id={id} {...head}>
            <span className={s.kicker}>{label}</span>
            <span className={s.srOnly}>: </span>
            <span className={`${s.title} ${s.big}`} data-script={script(one.title)} dir="auto">{one.title}</span>
          </h2>
          <Rule />
          <House job={one} years />
          <Text lines={one.text} points={one.points} />
        </>
      ) : (
        <>
          <h2 className={`${s.title} ${s.big}`} id={id} {...head}>{label}</h2>
          <Rule />
          {years && <p className={`${s.house} ${s.years}`} dir="ltr">{years}</p>}
          {earlier?.first && before}
          <ol className={s.jobs}>
            {jobs.map((j, i) => (
              <li key={i}>
                <p className={s.kicker}>Scene {ROMAN[i]}</p>
                <Title text={j.title} className={s.mid} />
                <House job={j} years />
                <Text lines={j.text} points={j.points} />
              </li>
            ))}
          </ol>
          {!earlier?.first && before}
        </>
      )}
    </>
  )
}

function Interlude({ scene, id }) {
  const { pieces: all, side, outside } = scene
  const three = all.slice(0, 3)
  const more = all.slice(3)
  return (
    <>
      <div className={s.hush}>
        <h2 className={`${s.title} ${s.big}`} id={id} {...head}>Interlude</h2>
        <Rule />
      </div>
      <ul className={s.medallions} data-count={three.length}>
        {three.map((p, i) => (
          <li key={i}>
            <Medallion name={p.name} index={i} />
            <Title text={p.name} className={s.mid} href={p.url || undefined} />
            {p.years && <p className={s.years} dir="ltr">{p.years}</p>}
            {p.line && <Text lines={[p.line]} className={s.line} />}
          </li>
        ))}
      </ul>
      {(more.length > 0 || side || outside.length > 0) && (
        <div className={s.lower}>
          {more.length > 0 && (
            <div className={s.box}>
              <h3 className={s.boxTitle}>Also on the bill</h3>
              <ul className={s.bill}>
                {more.map((p, i) => (
                  <li key={i}>
                    <Title as="h4" text={p.name} className={s.small} href={p.url || undefined} />
                    {(p.line || p.years) && <p dir="auto">{p.line}{p.line && p.years ? ' ' : ''}{p.years && <span className={s.years} dir="ltr">{p.years}</span>}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {side && (
            <div className={s.box}>
              <h3 className={s.boxTitle}>In the foyer</h3>
              <Title as="h4" text={side.name} className={s.mid} href={side.url || undefined} />
              {side.line && <Text lines={[side.line]} className={s.line} />}
            </div>
          )}
          {outside.length > 0 && (
            <div className={s.box}>
              <h3 className={s.boxTitle}>Offstage</h3>
              <Text lines={outside} />
            </div>
          )}
        </div>
      )}
    </>
  )
}

function Company({ scene, id }) {
  const groups = scene.cast.filter((k) => k.keywords.length)
  const names = scene.cast.filter((k) => !k.keywords.length)
  return (
    <>
      <h2 className={`${s.title} ${s.big}`} id={id} {...head}>The Company</h2>
      <Rule />
      {groups.length > 0 && (
        <dl className={s.cast}>
          {groups.map((k, i) => (
            <div key={i}>
              <dt className={s.title} data-script={script(k.name)} dir="auto">{k.name}</dt>
              {k.keywords.map((n, j) => <dd key={j}><span dir="auto">{n}</span></dd>)}
            </div>
          ))}
        </dl>
      )}
      {names.length > 0 && (
        <ul className={s.pairs}>
          {names.map((k, i) => (
            <li key={i} className={s.title} data-script={script(k.name)}><span dir="auto">{k.name}</span></li>
          ))}
        </ul>
      )}
      {scene.how.length > 0 && (
        <div className={s.direction}>
          <h3 className={s.boxTitle}>Direction</h3>
          <Text lines={scene.how} />
        </div>
      )}
    </>
  )
}

function Finale({ scene, id }) {
  return (
    <>
      <h2 className={`${s.title} ${s.big}`} id={id} {...head}>Finale</h2>
      <Rule />
      <Text lines={scene.next} className={s.next} />
      {scene.links.length > 0 && (
        <ul className={s.links}>
          {scene.links.map((l, i) => (
            <li key={i}>
              <Out href={l.href}>
                <span className={s.kicker}>{l.label}</span>
                <span className={s.address}>{l.text}</span>
              </Out>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export const SCENES = { prologue: Prologue, act: Act, interlude: Interlude, company: Company, finale: Finale }
